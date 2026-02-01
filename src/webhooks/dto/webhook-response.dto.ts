import { Webhook } from "../entities/webhook.entity";

/**
 * Response DTO for single webhook
 */
export class WebhookResponseDto {
  id: string;
  source: string;
  event: string;
  payload: Record<string, unknown>;
  receivedAt: Date;

  constructor(webhook: Webhook) {
    this.id = webhook.id;
    this.source = webhook.source;
    this.event = webhook.event;
    this.payload = webhook.payload;
    this.receivedAt = webhook.receivedAt;
  }
}

/**
 * Response DTO for webhook creation
 */
export class CreateWebhookResponseDto {
  id: string;
  message: string;
  receivedAt: Date;

  constructor(webhook: Webhook) {
    this.id = webhook.id;
    this.message = "Webhook received successfully";
    this.receivedAt = webhook.receivedAt;
  }
}

/**
 * Response DTO for paginated webhook list
 */
export class WebhookListResponseDto {
  webhooks: WebhookResponseDto[];
  count: number;
  page: number;
  limit: number;
  totalPages: number;

  constructor(webhooks: Webhook[], total: number, page: number, limit: number) {
    this.webhooks = webhooks.map((w) => new WebhookResponseDto(w));
    this.count = total;
    this.page = page;
    this.limit = limit;
    this.totalPages = Math.ceil(total / limit);
  }
}
