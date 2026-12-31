import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/** Black-and-white version of each service banner. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "banner_bw_id" integer;
    DO $$ BEGIN
      ALTER TABLE "services" ADD CONSTRAINT "services_banner_bw_id_media_id_fk"
        FOREIGN KEY ("banner_bw_id") REFERENCES "public"."media"("id")
        ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
    CREATE INDEX IF NOT EXISTS "services_banner_bw_idx" ON "services" USING btree ("banner_bw_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE "services" DROP COLUMN IF EXISTS "banner_bw_id";`)
}
