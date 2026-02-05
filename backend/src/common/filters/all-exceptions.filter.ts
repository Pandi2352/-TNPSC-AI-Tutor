import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

type RequestWithContext = Request & { requestId?: string; user?: { userId?: string } };

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    private readonly logger = new Logger('Exceptions');

    catch(exception: unknown, host: ArgumentsHost) {
        const context = host.switchToHttp();
        const request = context.getRequest<RequestWithContext>();
        const response = context.getResponse<Response>();

        const isHttpException = exception instanceof HttpException;
        const statusCode = isHttpException
            ? exception.getStatus()
            : HttpStatus.INTERNAL_SERVER_ERROR;

        const rawResponse = isHttpException
            ? exception.getResponse()
            : { message: 'Internal server error' };

        const message = typeof rawResponse === 'string'
            ? rawResponse
            : Array.isArray((rawResponse as { message?: unknown }).message)
                ? (rawResponse as { message: string[] }).message.join(', ')
                : (rawResponse as { message?: string }).message || 'Internal server error';

        this.logger.error(JSON.stringify({
            timestamp: new Date().toISOString(),
            event: 'http_exception',
            requestId: request.requestId || null,
            method: request.method,
            path: request.originalUrl || request.url,
            statusCode,
            message,
            userId: request.user?.userId || null,
            ip: request.ip || null,
        }));

        if (typeof rawResponse === 'object' && rawResponse !== null) {
            response.status(statusCode).json({
                ...(rawResponse as Record<string, unknown>),
                requestId: request.requestId || null,
                timestamp: new Date().toISOString(),
            });
            return;
        }

        response.status(statusCode).json({
            message,
            requestId: request.requestId || null,
            timestamp: new Date().toISOString(),
        });
    }
}
