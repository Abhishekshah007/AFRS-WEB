import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/** Home hero slideshow, and colour + black-and-white photo pairs on the home and About pages. */
const PHOTO_COLUMNS = [
  ['home_page', 'about_photo_image'],
  ['home_page', 'about_photo_image_bw'],
  ['home_page', 'internship_image_bw'],
  ['about_page', 'hero_hero_image_bw'],
  ['about_page', 'purpose_photo_image'],
  ['about_page', 'purpose_photo_image_bw'],
] as const

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const [table, field] of PHOTO_COLUMNS) {
    await db.execute(
      sql.raw(`
        ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "${field}_id" integer;
        DO $$ BEGIN
          ALTER TABLE "${table}" ADD CONSTRAINT "${table}_${field}_id_media_id_fk"
            FOREIGN KEY ("${field}_id") REFERENCES "public"."media"("id")
            ON DELETE set null ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN null; END $$;
        CREATE INDEX IF NOT EXISTS "${table}_${field}_idx" ON "${table}" USING btree ("${field}_id");
      `),
    )
  }

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "home_page_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "media_id" integer
    );
    DO $$ BEGIN
      ALTER TABLE "home_page_rels" ADD CONSTRAINT "home_page_rels_parent_fk"
        FOREIGN KEY ("parent_id") REFERENCES "public"."home_page"("id")
        ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
    DO $$ BEGIN
      ALTER TABLE "home_page_rels" ADD CONSTRAINT "home_page_rels_media_fk"
        FOREIGN KEY ("media_id") REFERENCES "public"."media"("id")
        ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
    CREATE INDEX IF NOT EXISTS "home_page_rels_order_idx" ON "home_page_rels" USING btree ("order");
    CREATE INDEX IF NOT EXISTS "home_page_rels_parent_idx" ON "home_page_rels" USING btree ("parent_id");
    CREATE INDEX IF NOT EXISTS "home_page_rels_path_idx" ON "home_page_rels" USING btree ("path");
    CREATE INDEX IF NOT EXISTS "home_page_rels_media_id_idx" ON "home_page_rels" USING btree ("media_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS "home_page_rels";`)
  for (const [table, field] of PHOTO_COLUMNS) {
    await db.execute(sql.raw(`ALTER TABLE "${table}" DROP COLUMN IF EXISTS "${field}_id";`))
  }
}
