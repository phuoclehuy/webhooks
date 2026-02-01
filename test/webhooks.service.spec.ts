import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { WebhooksService } from "../src/webhooks/webhooks.service";
import { Webhook } from "../src/webhooks/entities/webhook.entity";
import { CreateWebhookDto } from "../src/webhooks/dto";
import { NotFoundException } from "@nestjs/common";

describe("WebhooksService", () => {
  let service: WebhooksService;
  let repository: Repository<Webhook>;

  const mockWebhook: Webhook = {
    id: "550e8400-e29b-41d4-a716-446655440000",
    source: "stripe",
    event: "payment.completed",
    payload: { amount: 100, currency: "USD" },
    receivedAt: new Date("2026-01-30T10:00:00Z"),
    signature: undefined,
    ipAddress: "127.0.0.1",
    requestId: "req-123",
  };

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    findAndCount: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhooksService,
        {
          provide: getRepositoryToken(Webhook),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<WebhooksService>(WebhooksService);
    repository = module.get<Repository<Webhook>>(getRepositoryToken(Webhook));

    // Reset mocks
    jest.clearAllMocks();
  });

  describe("create", () => {
    it("should create a webhook successfully", async () => {
      const createDto: CreateWebhookDto = {
        source: "stripe",
        event: "payment.completed",
        payload: { amount: 100, currency: "USD" },
      };

      mockRepository.create.mockReturnValue(mockWebhook);
      mockRepository.save.mockResolvedValue(mockWebhook);

      const result = await service.create(createDto, {
        ipAddress: "127.0.0.1",
        requestId: "req-123",
      });

      expect(result).toBeDefined();
      expect(result.id).toBe(mockWebhook.id);
      expect(result.message).toBe("Webhook received successfully");
      expect(mockRepository.create).toHaveBeenCalled();
      expect(mockRepository.save).toHaveBeenCalled();
    });

    it("should generate UUID for webhook ID", async () => {
      const createDto: CreateWebhookDto = {
        source: "github",
        event: "push",
        payload: { ref: "main" },
      };

      mockRepository.create.mockImplementation((data) => ({
        ...data,
        receivedAt: new Date(),
      }));
      mockRepository.save.mockImplementation((data) => Promise.resolve(data));

      await service.create(createDto);

      expect(mockRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: expect.stringMatching(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
          ),
        }),
      );
    });
  });

  describe("findOne", () => {
    it("should return a webhook by ID", async () => {
      mockRepository.findOne.mockResolvedValue(mockWebhook);

      const result = await service.findOne(mockWebhook.id);

      expect(result).toBeDefined();
      expect(result.id).toBe(mockWebhook.id);
      expect(result.source).toBe(mockWebhook.source);
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockWebhook.id },
      });
    });

    it("should throw NotFoundException when webhook not found", async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne("non-existent-id")).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe("findAll", () => {
    it("should return paginated webhooks", async () => {
      const webhooks = [mockWebhook];
      mockRepository.findAndCount.mockResolvedValue([webhooks, 1]);

      const result = await service.findAll({ page: 1, limit: 20 });

      expect(result.webhooks).toHaveLength(1);
      expect(result.count).toBe(1);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
      expect(result.totalPages).toBe(1);
    });

    it("should apply source filter", async () => {
      mockRepository.findAndCount.mockResolvedValue([[], 0]);

      await service.findAll({ page: 1, limit: 20, source: "stripe" });

      expect(mockRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            source: expect.anything(),
          }),
        }),
      );
    });

    it("should apply event filter", async () => {
      mockRepository.findAndCount.mockResolvedValue([[], 0]);

      await service.findAll({ page: 1, limit: 20, event: "payment" });

      expect(mockRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            event: expect.anything(),
          }),
        }),
      );
    });

    it("should calculate correct pagination", async () => {
      mockRepository.findAndCount.mockResolvedValue([[], 100]);

      const result = await service.findAll({ page: 2, limit: 10 });

      expect(result.totalPages).toBe(10);
      expect(mockRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 10,
          take: 10,
        }),
      );
    });
  });

  describe("getStats", () => {
    it("should return webhook statistics", async () => {
      mockRepository.count.mockResolvedValue(10);

      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn(),
      };

      mockQueryBuilder.getRawMany
        .mockResolvedValueOnce([{ source: "stripe", count: "5" }])
        .mockResolvedValueOnce([{ event: "payment.completed", count: "5" }]);

      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.getStats();

      expect(result.total).toBe(10);
      expect(result.bySource).toEqual({ stripe: 5 });
      expect(result.byEvent).toEqual({ "payment.completed": 5 });
    });
  });
});
