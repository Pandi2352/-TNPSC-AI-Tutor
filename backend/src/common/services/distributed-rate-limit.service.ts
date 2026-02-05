import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

interface ConsumeResult {
    allowed: boolean;
    remaining: number;
    retryAfterSeconds: number;
}

@Injectable()
export class DistributedRateLimitService implements OnModuleDestroy {
    private readonly logger = new Logger(DistributedRateLimitService.name);
    private readonly memoryBuckets = new Map<string, number[]>();
    private readonly redisKeyPrefix = 'rl';
    private readonly redis?: Redis;

    constructor(private configService: ConfigService) {
        const redisUrl = this.configService.get<string>('REDIS_URL');

        if (!redisUrl) return;

        this.redis = new Redis(redisUrl, {
            lazyConnect: true,
            maxRetriesPerRequest: 1,
            enableOfflineQueue: false,
        });

        this.redis.on('error', (error) => {
            this.logger.warn(`Redis unavailable for rate limiting, falling back to memory: ${error.message}`);
        });
    }

    async onModuleDestroy() {
        if (!this.redis) return;
        try {
            await this.redis.quit();
        } catch {
            this.redis.disconnect();
        }
    }

    async consume(key: string, maxRequests: number, windowMs: number): Promise<ConsumeResult> {
        if (this.redis) {
            const redisResult = await this.consumeWithRedis(key, maxRequests, windowMs);
            if (redisResult) return redisResult;
        }

        return this.consumeWithMemory(key, maxRequests, windowMs);
    }

    private async consumeWithRedis(
        key: string,
        maxRequests: number,
        windowMs: number,
    ): Promise<ConsumeResult | null> {
        if (!this.redis) return null;

        try {
            if (this.redis.status === 'wait') {
                await this.redis.connect();
            }

            const redisKey = `${this.redisKeyPrefix}:${key}`;
            const result = await this.redis.eval(
                `
                local current = redis.call("INCR", KEYS[1])
                if current == 1 then
                    redis.call("PEXPIRE", KEYS[1], ARGV[1])
                end
                local ttl = redis.call("PTTL", KEYS[1])
                return {current, ttl}
                `,
                1,
                redisKey,
                windowMs.toString(),
            ) as [number, number];

            const current = Number(result[0] || 0);
            const ttlMs = Math.max(0, Number(result[1] || windowMs));
            const allowed = current <= maxRequests;
            const remaining = Math.max(0, maxRequests - current);
            const retryAfterSeconds = allowed ? 0 : Math.max(1, Math.ceil(ttlMs / 1000));

            return { allowed, remaining, retryAfterSeconds };
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown redis error';
            this.logger.warn(`Rate limit Redis error, using in-memory fallback: ${message}`);
            return null;
        }
    }

    private consumeWithMemory(key: string, maxRequests: number, windowMs: number): ConsumeResult {
        const now = Date.now();
        const windowStart = now - windowMs;

        const previous = this.memoryBuckets.get(key) || [];
        const current = previous.filter((timestamp) => timestamp > windowStart);

        if (current.length >= maxRequests) {
            const retryAfterMs = Math.max(0, windowMs - (now - current[0]));
            return {
                allowed: false,
                remaining: 0,
                retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
            };
        }

        current.push(now);
        this.memoryBuckets.set(key, current);

        return {
            allowed: true,
            remaining: Math.max(0, maxRequests - current.length),
            retryAfterSeconds: 0,
        };
    }
}
