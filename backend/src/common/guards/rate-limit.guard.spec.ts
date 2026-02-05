import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RATE_LIMIT_METADATA_KEY } from '../decorators/rate-limit.decorator';
import { RateLimitGuard } from './rate-limit.guard';
import { DistributedRateLimitService } from '../services/distributed-rate-limit.service';

class TestController {
    testHandler() {
        return true;
    }
}

describe('RateLimitGuard', () => {
    const createContext = (handler: () => boolean, userId: string) => {
        const request = {
            user: { userId },
            route: { path: '/ai/eli5' },
            originalUrl: '/ai/eli5',
            ip: '127.0.0.1',
        };

        const response = {
            setHeader: jest.fn(),
            statusCode: 200,
        };

        const context = {
            getType: () => 'http',
            getHandler: () => handler,
            getClass: () => TestController,
            switchToHttp: () => ({
                getRequest: () => request,
                getResponse: () => response,
            }),
        } as unknown as ExecutionContext;

        return { context, response };
    };

    it('allows requests when distributed service allows', async () => {
        const reflector = new Reflector();
        const distributedService = {
            consume: jest.fn().mockResolvedValue({
                allowed: true,
                remaining: 8,
                retryAfterSeconds: 0,
            }),
        } as unknown as DistributedRateLimitService;

        const guard = new RateLimitGuard(reflector, distributedService);
        const controller = new TestController();
        const handler = controller.testHandler;
        Reflect.defineMetadata(RATE_LIMIT_METADATA_KEY, { maxRequests: 10, windowMs: 60000 }, handler);

        const first = createContext(handler, 'user-1');
        await expect(guard.canActivate(first.context)).resolves.toBe(true);

        expect(distributedService.consume).toHaveBeenCalledWith(
            'user-1::/ai/eli5',
            10,
            60000,
        );
        expect(first.response.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', '10');
        expect(first.response.setHeader).toHaveBeenCalledWith('X-RateLimit-Remaining', '8');
    });

    it('blocks requests when distributed service denies', async () => {
        const reflector = new Reflector();
        const distributedService = {
            consume: jest.fn().mockResolvedValue({
                allowed: false,
                remaining: 0,
                retryAfterSeconds: 42,
            }),
        } as unknown as DistributedRateLimitService;

        const guard = new RateLimitGuard(reflector, distributedService);
        const controller = new TestController();
        const handler = controller.testHandler;
        Reflect.defineMetadata(RATE_LIMIT_METADATA_KEY, { maxRequests: 2, windowMs: 60000 }, handler);

        const context = createContext(handler, 'user-1');
        await expect(guard.canActivate(context.context)).rejects.toBeInstanceOf(HttpException);

        try {
            await guard.canActivate(context.context);
        } catch (error) {
            expect((error as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
        }

        expect(context.response.setHeader).toHaveBeenCalledWith('Retry-After', '42');
    });
});
