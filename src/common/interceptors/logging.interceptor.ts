import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { tap } from "rxjs/operators";
import { Request, Response } from "express";

/**
 * Logging interceptor for request/response logging
 * Addresses: No logging observability issue
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger("HTTP");

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const { method, url, ip } = request;
    const userAgent = request.headers["user-agent"] || "";
    const requestId = request.headers["x-request-id"] as string;

    const startTime = Date.now();

    // Log incoming request
    this.logger.log(
      `→ ${method} ${url} - IP: ${ip} - RequestId: ${requestId || "N/A"}`,
    );

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startTime;
          const { statusCode } = response;

          this.logger.log(
            `← ${method} ${url} - ${statusCode} - ${duration}ms - RequestId: ${requestId || "N/A"}`,
          );
        },
        error: (error) => {
          const duration = Date.now() - startTime;
          const statusCode = error.status || 500;

          this.logger.error(
            `← ${method} ${url} - ${statusCode} - ${duration}ms - RequestId: ${requestId || "N/A"} - Error: ${error.message}`,
          );
        },
      }),
    );
  }
}
