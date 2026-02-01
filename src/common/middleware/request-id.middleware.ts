import { Injectable, NestMiddleware } from "@nestjs/common";
import { Request, Response, NextFunction } from "express";
import { v4 as uuidv4 } from "uuid";

/**
 * Middleware to add request ID for request tracing
 * Addresses: No request ID tracking observability issue
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Use existing request ID from header or generate new one
    const requestId = (req.headers["x-request-id"] as string) || uuidv4();

    // Set on request for internal use
    req.headers["x-request-id"] = requestId;

    // Set on response for client tracking
    res.setHeader("x-request-id", requestId);

    next();
  }
}
