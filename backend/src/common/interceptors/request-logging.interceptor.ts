import {
    CallHandler,
    ExecutionContext,
    Injectable,
    Logger,
    NestInterceptor,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Request } from 'express';
import { Observable, finalize } from 'rxjs';

type RequestWithContext = Request & {
    user?: { userId?: string };
    headers?: Record<string, string | string[] | undefined>;
    requestId?: string;
};

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
    private readonly logger = new Logger('HTTP');

    intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
        if (context.getType<'http'>() !== 'http') {
            return next.handle();
        }

        const httpContext = context.switchToHttp();
        const request = httpContext.getRequest<RequestWithContext>();
        const response = httpContext.getResponse<{ statusCode?: number; setHeader: (name: string, value: string) => void }>();

        const incomingRequestId = request.headers?.['x-request-id'];
        const requestId = typeof incomingRequestId === 'string' && incomingRequestId.trim()
            ? incomingRequestId
            : randomUUID();

        request.requestId = requestId;
        response.setHeader('x-request-id', requestId);

        const startedAt = Date.now();

        return next.handle().pipe(
            finalize(() => {
                const durationMs = Date.now() - startedAt;

                this.logger.log(JSON.stringify({
                    timestamp: new Date().toISOString(),
                    event: 'http_request_completed',
                    requestId,
                    method: request.method,
                    path: request.originalUrl || request.url,
                    statusCode: response.statusCode ?? 200,
                    durationMs,
                    userId: request.user?.userId || null,
                    ip: request.ip || null,
                }));
            }),
        );
    }
}
