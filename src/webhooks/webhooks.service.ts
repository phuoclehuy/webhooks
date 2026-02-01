import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, FindOptionsWhere, Like } from "typeorm";
import { v4 as uuidv4 } from "uuid";
import { Webhook } from "./entities/webhook.entity";
import {
  CreateWebhookDto,
  QueryWebhookDto,
  WebhookResponseDto,
  CreateWebhookResponseDto,
  WebhookListResponseDto,
} from "./dto";

/**
 * Service for managing webhooks
 * Implements Repository pattern for data access
 */
@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    @InjectRepository(Webhook)
    private readonly webhookRepository: Repository<Webhook>,
  ) {}

  /**
   * Create and store a new webhook
   * Uses UUID v4 for secure, non-predictable IDs
   */
  async create(
    createWebhookDto: CreateWebhookDto,
    metadata?: { ipAddress?: string; requestId?: string },
  ): Promise<CreateWebhookResponseDto> {
    const webhook = this.webhookRepository.create({
      id: uuidv4(), // Secure UUID instead of Math.random()
      source: createWebhookDto.source,
      event: createWebhookDto.event,
      payload: createWebhookDto.payload,
      signature: createWebhookDto.signature,
      ipAddress: metadata?.ipAddress,
      requestId: metadata?.requestId,
      receivedAt: new Date(),
    });

    const saved = await this.webhookRepository.save(webhook);

    this.logger.log(
      `Webhook received: id=${saved.id}, source=${saved.source}, event=${saved.event}`,
    );

    return new CreateWebhookResponseDto(saved);
  }

  /**
   * Find all webhooks with pagination and filtering
   */
  async findAll(query: QueryWebhookDto): Promise<WebhookListResponseDto> {
    const { page = 1, limit = 20, source, event } = query;
    const skip = (page - 1) * limit;

    // Build filter conditions
    const where: FindOptionsWhere<Webhook> = {};
    if (source) {
      where.source = Like(`%${source}%`);
    }
    if (event) {
      where.event = Like(`%${event}%`);
    }

    const [webhooks, total] = await this.webhookRepository.findAndCount({
      where,
      order: { receivedAt: "DESC" },
      skip,
      take: limit,
    });

    return new WebhookListResponseDto(webhooks, total, page, limit);
  }

  /**
   * Find a webhook by ID
   */
  async findOne(id: string): Promise<WebhookResponseDto> {
    const webhook = await this.webhookRepository.findOne({ where: { id } });

    if (!webhook) {
      throw new NotFoundException(`Webhook with ID "${id}" not found`);
    }

    return new WebhookResponseDto(webhook);
  }

  /**
   * Get webhook statistics
   */
  async getStats(): Promise<{
    total: number;
    bySource: Record<string, number>;
    byEvent: Record<string, number>;
  }> {
    const total = await this.webhookRepository.count();

    // Get counts by source
    const sourceStats = await this.webhookRepository
      .createQueryBuilder("webhook")
      .select("webhook.source", "source")
      .addSelect("COUNT(*)", "count")
      .groupBy("webhook.source")
      .getRawMany();

    // Get counts by event
    const eventStats = await this.webhookRepository
      .createQueryBuilder("webhook")
      .select("webhook.event", "event")
      .addSelect("COUNT(*)", "count")
      .groupBy("webhook.event")
      .getRawMany();

    const bySource: Record<string, number> = {};
    sourceStats.forEach((s) => {
      bySource[s.source] = parseInt(s.count, 10);
    });

    const byEvent: Record<string, number> = {};
    eventStats.forEach((e) => {
      byEvent[e.event] = parseInt(e.count, 10);
    });

    return { total, bySource, byEvent };
  }

  /**
   * Delete old webhooks (cleanup utility)
   * Useful for preventing unbounded storage growth
   */
  async deleteOlderThan(days: number): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const result = await this.webhookRepository
      .createQueryBuilder()
      .delete()
      .where("receivedAt < :cutoffDate", { cutoffDate })
      .execute();

    const deletedCount = result.affected || 0;
    this.logger.log(`Deleted ${deletedCount} webhooks older than ${days} days`);

    return deletedCount;
  }
}
