import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import * as request from "supertest";
import { AppModule } from "../src/app.module";
import { Response } from "supertest";

describe("WebhooksController (e2e)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe("POST /webhooks", () => {
    it("should create a webhook with valid data", () => {
      return request(app.getHttpServer())
        .post("/webhooks")
        .send({
          source: "stripe",
          event: "payment.completed",
          payload: { amount: 100 },
        })
        .expect(201)
        .expect((res: Response) => {
          expect(res.body.id).toBeDefined();
          expect(res.body.message).toBe("Webhook received successfully");
        });
    });

    it("should reject webhook with missing source", () => {
      return request(app.getHttpServer())
        .post("/webhooks")
        .send({
          event: "payment.completed",
          payload: { amount: 100 },
        })
        .expect(400);
    });

    it("should reject webhook with invalid payload type", () => {
      return request(app.getHttpServer())
        .post("/webhooks")
        .send({
          source: "stripe",
          event: "payment.completed",
          payload: "not-an-object",
        })
        .expect(400);
    });

    it("should reject webhook with extra properties", () => {
      return request(app.getHttpServer())
        .post("/webhooks")
        .send({
          source: "stripe",
          event: "payment.completed",
          payload: { amount: 100 },
          extraField: "should-be-rejected",
        })
        .expect(400);
    });
  });

  describe("GET /webhooks", () => {
    it("should require API key", () => {
      return request(app.getHttpServer()).get("/webhooks").expect(401);
    });

    it("should return webhooks with valid API key", () => {
      return request(app.getHttpServer())
        .get("/webhooks")
        .set(
          "x-api-key",
          process.env.API_KEY || "dev-api-key-change-in-production",
        )
        .expect(200)
        .expect((res: Response) => {
          expect(res.body.webhooks).toBeDefined();
          expect(res.body.count).toBeDefined();
          expect(res.body.page).toBeDefined();
        });
    });
  });

  describe("GET /webhooks/:id", () => {
    it("should reject invalid UUID format", () => {
      return request(app.getHttpServer())
        .get("/webhooks/invalid-id")
        .set(
          "x-api-key",
          process.env.API_KEY || "dev-api-key-change-in-production",
        )
        .expect(400);
    });

    it("should return 404 for non-existent webhook", () => {
      return request(app.getHttpServer())
        .get("/webhooks/550e8400-e29b-41d4-a716-446655440000")
        .set(
          "x-api-key",
          process.env.API_KEY || "dev-api-key-change-in-production",
        )
        .expect(404);
    });
  });

  describe("GET /health", () => {
    it("should return health status", () => {
      return request(app.getHttpServer())
        .get("/health")
        .expect(200)
        .expect((res: Response) => {
          expect(res.body.status).toBe("ok");
          expect(res.body.service).toBe("webhook-receiver");
        });
    });
  });
});
