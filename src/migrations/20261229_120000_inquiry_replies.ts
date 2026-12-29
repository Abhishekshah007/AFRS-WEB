import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * Answering website inquiries from the admin panel: a table for the replies that were sent,
 * and a "Chatbot request" type so chatbot requests are stored as inquiries. Only adds.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_contact_messages_form_type" ADD VALUE IF NOT EXISTS 'chatbot';

    CREATE TYPE "public"."enum_inquiry_replies_status" AS ENUM('sending', 'sent', 'failed');

    CREATE TABLE "inquiry_replies" (
      "id" serial PRIMARY KEY NOT NULL,
      "inquiry_id" integer NOT NULL,
      "request_id" varchar NOT NULL,
      "to" varchar NOT NULL,
      "message" varchar NOT NULL,
      "status" "enum_inquiry_replies_status" DEFAULT 'sending' NOT NULL,
      "sent_by_id" integer,
      "sent_by_name" varchar,
      "email_id" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "inquiry_replies" ADD CONSTRAINT "inquiry_replies_inquiry_id_contact_messages_id_fk"
      FOREIGN KEY ("inquiry_id") REFERENCES "public"."contact_messages"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "inquiry_replies" ADD CONSTRAINT "inquiry_replies_sent_by_id_users_id_fk"
      FOREIGN KEY ("sent_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
    CREATE INDEX "inquiry_replies_inquiry_idx" ON "inquiry_replies" USING btree ("inquiry_id");
    CREATE UNIQUE INDEX "inquiry_replies_request_id_idx" ON "inquiry_replies" USING btree ("request_id");
    CREATE INDEX "inquiry_replies_sent_by_idx" ON "inquiry_replies" USING btree ("sent_by_id");
    CREATE INDEX "inquiry_replies_updated_at_idx" ON "inquiry_replies" USING btree ("updated_at");
    CREATE INDEX "inquiry_replies_created_at_idx" ON "inquiry_replies" USING btree ("created_at");

    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "inquiry_replies_id" integer;
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_inquiry_replies_fk"
      FOREIGN KEY ("inquiry_replies_id") REFERENCES "public"."inquiry_replies"("id") ON DELETE cascade ON UPDATE no action;
    CREATE INDEX "payload_locked_documents_rels_inquiry_replies_id_idx"
      ON "payload_locked_documents_rels" USING btree ("inquiry_replies_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // The 'chatbot' form type stays: PostgreSQL cannot remove a value from a type in use.
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "inquiry_replies_id";
    DROP TABLE IF EXISTS "inquiry_replies";
    DROP TYPE IF EXISTS "public"."enum_inquiry_replies_status";
  `)
}
