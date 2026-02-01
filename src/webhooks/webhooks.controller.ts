import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from "@nestjs/common";
import { Request } from "express";
import { Throttle } from "@nestjs/throttler";
import { WebhooksService } from "./webhooks.service";
import {
  CreateWebhookDto,
  QueryWebhookDto,
  WebhookResponseDto,
  CreateWebhookResponseDto,
  WebhookListResponseDto,
} from "./dto";
import { ApiKeyGuard } from "./guards/api-key.guard";

/**
 * Controller for webhook endpoints
 * Implements REST API best practices
 */
@Controller("webhooks")
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  /**
   * POST /webhooks - Receive and store a webhook
   * Rate limited to 50 requests per minute for webhook ingestion
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 50, ttl: 60000 } }) // Stricter limit for POST
  async create(
    @Body() createWebhookDto: CreateWebhookDto,
    @Req() request: Request,
  ): Promise<CreateWebhookResponseDto> {
    // Extract metadata from request
    const ipAddress =
      (request.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
      request.ip ||
      request.socket.remoteAddress;
    const requestId = request.headers["x-request-id"] as string;

    return this.webhooksService.create(createWebhookDto, {
      ipAddress,
      requestId,
    });
  }

  /**
   * GET /webhooks - Retrieve webhooks with pagination
   * Protected by API key for read access
   */
  @Get()
  @UseGuards(ApiKeyGuard)
  async findAll(
    @Query() query: QueryWebhookDto,
  ): Promise<WebhookListResponseDto> {
    return this.webhooksService.findAll(query);
  }

  /**
   * GET /webhooks/stats - Get webhook statistics
   * Protected by API key
   */
  @Get("stats")
  @UseGuards(ApiKeyGuard)
  async getStats(): Promise<{
    total: number;
    bySource: Record<string, number>;
    byEvent: Record<string, number>;
  }> {
    return this.webhooksService.getStats();
  }

  /**
   * GET /webhooks/:id - Retrieve a specific webhook by ID
   * Protected by API key, validates UUID format
   */
  @Get(":id")
  @UseGuards(ApiKeyGuard)
  async findOne(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
  ): Promise<WebhookResponseDto> {
    return this.webhooksService.findOne(id);
  }
}
