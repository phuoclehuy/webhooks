import { NestFactory } from "@nestjs/core";
import { ValidationPipe, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/filters/http-exception.filter";
import { LoggingInterceptor } from "./common/interceptors/logging.interceptor";

async function bootstrap() {
  const logger = new Logger("Bootstrap");

  const app = await NestFactory.create(AppModule, {
    logger: ["error", "warn", "log", "debug", "verbose"],
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>("PORT", 3000);
  const maxPayloadSize = configService.get<string>("MAX_PAYLOAD_SIZE", "1mb");

  // Security middleware
  app.use(helmet());

  // Global validation pipe with strict settings
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip properties not in DTO
      forbidNonWhitelisted: true, // Throw error on extra properties
      transform: true, // Transform payloads to DTO instances
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global exception filter for consistent error responses
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global logging interceptor
  app.useGlobalInterceptors(new LoggingInterceptor());

  // Configure body parser limits
  app.use(require("express").json({ limit: maxPayloadSize }));
  app.use(
    require("express").urlencoded({ extended: true, limit: maxPayloadSize }),
  );

  // Enable CORS with specific options
  app.enableCors({
    origin: configService.get<string>("CORS_ORIGIN", "*"),
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "x-api-key", "x-request-id"],
  });

  await app.listen(port);
  logger.log(`🚀 Webhook service running on port ${port}`);
  logger.log(
    `📝 Environment: ${configService.get<string>("NODE_ENV", "development")}`,
  );
}

bootstrap();
