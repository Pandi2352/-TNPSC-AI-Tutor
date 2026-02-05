import {
    CanActivate,
    ExecutionContext,
    HttpException,
    HttpStatus,
    Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request, Response } from 'express';
import { RATE_LIMIT_METADATA_KEY, RateLimitPolicy } from '../decorators/rate-limit.decorator';
import { DistributedRateLimitService } from '../services/distributed-rate-limit.service';

type RequestWithUser = Request & {
    user?: { userId?: string };
    route?: { path?: string };
};

@Injectable()
export class RateLimitGuard implements CanActivate {
    constructor(
        private reflector: Reflector,
        private distributedRateLimitService: DistributedRateLimitService,
    ) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        if (context.getType<'http'>() !== 'http') return true;

        const policy = this.reflector.getAllAndOverride<RateLimitPolicy>(RATE_LIMIT_METADATA_KEY, [
            context.getHandler(),
            context.getClass(),
        ]) || { maxRequests: 30, windowMs: 60000 };

        const httpContext = context.switchToHttp();
        const request = httpContext.getRequest<RequestWithUser>();
        const response = httpContext.getResponse<Response>();

        const identity = request.user?.userId || request.ip || 'anonymous';
        const routeKey = request.route?.path || request.originalUrl || 'unknown-route';
        const key = `${identity}::${routeKey}`;
        const result = await this.distributedRateLimitService.consume(
            key,
            policy.maxRequests,
            policy.windowMs,
        );

        response.setHeader('X-RateLimit-Limit', policy.maxRequests.toString());
        response.setHeader('X-RateLimit-Remaining', result.remaining.toString());

        if (!result.allowed) {
            response.setHeader('Retry-After', result.retryAfterSeconds.toString());

            throw new HttpException({
                message: 'Too many requests. Please retry later.',
                retryAfterSeconds: result.retryAfterSeconds,
            }, HttpStatus.TOO_MANY_REQUESTS);
        }

        return true;
    }
}
