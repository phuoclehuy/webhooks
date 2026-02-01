import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Request } from "express";

/**
 * API Key Guard for protecting endpoints
 * Addresses: No authentication security issue
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly logger = new Logger(ApiKeyGuard.name);
  private readonly apiKey: string;

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>("API_KEY", "");

    if (!this.apiKey) {
      this.logger.warn(
        "API_KEY is not set. API endpoints will be unprotected!",
      );
    }
  }

  canActivate(context: ExecutionContext): boolean {
    // Skip authentication if no API key is configured (development mode)
    if (!this.apiKey) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const providedKey = request.headers["x-api-key"] as string;

    if (!providedKey) {
      this.logger.warn(`Missing API key from IP: ${request.ip}`);
      throw new UnauthorizedException("API key is required");
    }

    // Use timing-safe comparison to prevent timing attacks
    if (!this.timingSafeEqual(providedKey, this.apiKey)) {
      this.logger.warn(`Invalid API key attempt from IP: ${request.ip}`);
      throw new UnauthorizedException("Invalid API key");
    }

    return true;
  }

  /**
   * Timing-safe string comparison to prevent timing attacks
   */
  private timingSafeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) {
      // Still do comparison to maintain constant time
      let result = 0;
      for (let i = 0; i < a.length; i++) {
        result |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length);
      }
      return false;
    }

    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return result === 0;
  }
}
