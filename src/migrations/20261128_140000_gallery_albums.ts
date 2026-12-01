import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * Gallery entries become albums: many photos per entry (bulk upload), with a date and
 * place. Existing single-photo entries stay valid — their photo becomes the cover and
 * their creation date becomes the album date. Media alt text becomes optional (it is
 * filled from the file name), so bulk uploads do not need alt text per file.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(
    sql.raw(`
    ALTER TABLE "gallery_items" ADD COLUMN IF NOT EXISTS "event_date" timestamp(3) with time zone;
    ALTER TABLE "gallery_items" ADD COLUMN IF NOT EXISTS "location" varchar;
    ALTER TABLE "gallery_items" ALTER COLUMN "image_id" DROP NOT NULL;
    ALTER TABLE "gallery_items" ALTER COLUMN "label" DROP NOT NULL;
    ALTER TABLE "gallery_items" ALTER COLUMN "category" SET DEFAULT 'events';
    UPDATE "gallery_items" SET "event_date" = "created_at" WHERE "event_date" IS NULL;
    CREATE INDEX IF NOT EXISTS "gallery_items_event_date_idx" ON "gallery_items" USING btree ("event_date");

    CREATE TABLE IF NOT EXISTS "gallery_items_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "media_id" integer
    );
    DO $$ BEGIN
      ALTER TABLE "gallery_items_rels" ADD CONSTRAINT "gallery_items_rels_parent_fk" FOREIGN KEY ("parent_id")
        REFERENCES "public"."gallery_items"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    DO $$ BEGIN
      ALTER TABLE "gallery_items_rels" ADD CONSTRAINT "gallery_items_rels_media_fk" FOREIGN KEY ("media_id")
        REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    CREATE INDEX IF NOT EXISTS "gallery_items_rels_order_idx" ON "gallery_items_rels" USING btree ("order");
    CREATE INDEX IF NOT EXISTS "gallery_items_rels_parent_idx" ON "gallery_items_rels" USING btree ("parent_id");
    CREATE INDEX IF NOT EXISTS "gallery_items_rels_path_idx" ON "gallery_items_rels" USING btree ("path");
    CREATE INDEX IF NOT EXISTS "gallery_items_rels_media_id_idx" ON "gallery_items_rels" USING btree ("media_id");

    ALTER TABLE "media" ALTER COLUMN "alt" DROP NOT NULL;
  `),
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(
    sql.raw(`
    DROP TABLE IF EXISTS "gallery_items_rels" CASCADE;
    DROP INDEX IF EXISTS "gallery_items_event_date_idx";
    ALTER TABLE "gallery_items" DROP COLUMN IF EXISTS "event_date";
    ALTER TABLE "gallery_items" DROP COLUMN IF EXISTS "location";
    ALTER TABLE "gallery_items" ALTER COLUMN "category" SET DEFAULT 'other';
    UPDATE "media" SET "alt" = COALESCE(NULLIF("alt", ''), "filename", 'Image') WHERE "alt" IS NULL;
    ALTER TABLE "media" ALTER COLUMN "alt" SET NOT NULL;
  `),
  )
}
