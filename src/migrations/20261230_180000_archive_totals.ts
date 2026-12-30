import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/** Archive totals on the Courses page, filled with the numbers AFRS supplied on 30 Dec 2026. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "programmes_catalog"
      ADD COLUMN IF NOT EXISTS "archive_totals_workshops" numeric,
      ADD COLUMN IF NOT EXISTS "archive_totals_training" numeric,
      ADD COLUMN IF NOT EXISTS "archive_totals_internships" numeric,
      ADD COLUMN IF NOT EXISTS "archive_totals_international_events" numeric,
      ADD COLUMN IF NOT EXISTS "archive_totals_conferences" numeric;

    UPDATE "programmes_catalog" SET
      "archive_totals_workshops" = COALESCE("archive_totals_workshops", 200),
      "archive_totals_training" = COALESCE("archive_totals_training", 117),
      "archive_totals_internships" = COALESCE("archive_totals_internships", 99),
      "archive_totals_international_events" = COALESCE("archive_totals_international_events", 18),
      "archive_totals_conferences" = COALESCE("archive_totals_conferences", 5);
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "programmes_catalog"
      DROP COLUMN IF EXISTS "archive_totals_conferences",
      DROP COLUMN IF EXISTS "archive_totals_international_events",
      DROP COLUMN IF EXISTS "archive_totals_internships",
      DROP COLUMN IF EXISTS "archive_totals_training",
      DROP COLUMN IF EXISTS "archive_totals_workshops";
  `)
}
