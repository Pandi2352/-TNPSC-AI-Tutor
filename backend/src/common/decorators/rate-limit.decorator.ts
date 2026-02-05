import { SetMetadata } from '@nestjs/common';

export const RATE_LIMIT_METADATA_KEY = 'rate_limit_policy';

export interface RateLimitPolicy {
    maxRequests: number;
    windowMs: number;
}

export const RateLimit = (maxRequests: number, windowSeconds: number) =>
    SetMetadata(RATE_LIMIT_METADATA_KEY, {
        maxRequests,
        windowMs: windowSeconds * 1000,
    } satisfies RateLimitPolicy);
