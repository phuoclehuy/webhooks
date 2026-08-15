import {
  IsString,
  IsNotEmpty,
  IsObject,
  MaxLength,
  IsOptional,
} from "class-validator";
import { Transform } from "class-transformer";

/**
 * DTO for creating webhooks with validation
 * Addresses: Input validation security issue
 * im testting hahahahhahaa
 */
export class CreateWebhookDto {
  @IsString()
  //trim whitespace and validate length to prevent injection attacks
  @IsNotEmpty({ message: "Source is required" })
  @MaxLength(255, { message: "Source must be at most 255 characters" })
  @Transform(({ value }) => value?.trim())
  source: string;

  @IsString()
  @IsNotEmpty({ message: "Event is required" })
  @MaxLength(255, { message: "Event must be at most 255 characters" })
  @Transform(({ value }) => value?.trim())
  event: string;

  @IsObject({ message: "Payload must be a valid object" })
  @IsNotEmpty({ message: "Payload is required" })
  payload: Record<string, unknown>;

  @IsOptional()
  @IsString()
  @MaxLength(64, { message: "Signature must be at most 64 characters" })
  signature?: string;
}
