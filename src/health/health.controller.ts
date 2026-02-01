import { Controller, Get } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";

/**
 * Health check controller for monitoring
 * Addresses: No health check endpoint reliability issue
 */
@Controller("health")
@SkipThrottle() // Health checks should not be rate limited
export class HealthController {
  private readonly startTime: Date;

  constructor() {
    this.startTime = new Date();
  }

  /**
   * GET /health - Basic health check
   */
  @Get()
  check() {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: this.getUptime(),
      service: "webhook-receiver",
      version: process.env.npm_package_version || "1.0.0",
    };
  }

  /**
   * GET /health/ready - Readiness probe
   */
  @Get("ready")
  ready() {
    return {
      status: "ready",
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /health/live - Liveness probe
   */
  @Get("live")
  live() {
    return {
      status: "alive",
      timestamp: new Date().toISOString(),
      memory: this.getMemoryUsage(),
    };
  }

  private getUptime(): string {
    const uptimeMs = Date.now() - this.startTime.getTime();
    const seconds = Math.floor(uptimeMs / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }

  private getMemoryUsage() {
    const used = process.memoryUsage();
    return {
      heapUsed: `${Math.round(used.heapUsed / 1024 / 1024)}MB`,
      heapTotal: `${Math.round(used.heapTotal / 1024 / 1024)}MB`,
      rss: `${Math.round(used.rss / 1024 / 1024)}MB`,
    };
  }
}
