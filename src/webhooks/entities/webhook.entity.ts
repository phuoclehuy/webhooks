import {
  Entity,
  Column,
  PrimaryColumn,
  CreateDateColumn,
  Index,
} from "typeorm";

/**
 * Webhook entity for persistent storage
 * Uses UUID for secure, non-predictable IDs
 */
@Entity("webhooks")
export class Webhook {
  @PrimaryColumn("uuid")
  id: string;

  @Column({ length: 255 })
  @Index()
  source: string;

  @Column({ length: 255 })
  @Index()
  event: string;

  @Column("simple-json")
  payload: Record<string, unknown>;

  @CreateDateColumn()
  @Index()
  receivedAt: Date;

  @Column({ nullable: true, length: 64 })
  signature?: string;

  @Column({ nullable: true, length: 45 })
  ipAddress?: string;

  @Column({ nullable: true, length: 36 })
  requestId?: string;
}
