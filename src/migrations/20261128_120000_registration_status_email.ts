import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

/**
 * Registration status emails: "Email participant about status changes" (default on)
 * and an optional "Message to participant" on event and course registrations.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "event_registrations" ADD COLUMN IF NOT EXISTS "notify_participant" boolean DEFAULT true;
    ALTER TABLE "event_registrations" ADD COLUMN IF NOT EXISTS "status_note" varchar;
    ALTER TABLE "course_registrations" ADD COLUMN IF NOT EXISTS "notify_participant" boolean DEFAULT true;
    ALTER TABLE "course_registrations" ADD COLUMN IF NOT EXISTS "status_note" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "event_registrations" DROP COLUMN IF EXISTS "notify_participant";
    ALTER TABLE "event_registrations" DROP COLUMN IF EXISTS "status_note";
    ALTER TABLE "course_registrations" DROP COLUMN IF EXISTS "notify_participant";
    ALTER TABLE "course_registrations" DROP COLUMN IF EXISTS "status_note";
  `)
}
