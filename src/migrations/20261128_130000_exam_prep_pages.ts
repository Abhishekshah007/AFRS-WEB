import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

import type { UgcNetPageContent } from '../components/student-hub/ugc-net/types'
import { defaultExamPrep } from '../data/defaults/student-hub/content'
import { defaultCuetPageContent } from '../data/defaults/student-hub/cuet'
import { defaultFactPageContent } from '../data/defaults/student-hub/fact'
import { defaultUgcNetPageContent } from '../data/defaults/student-hub/ugc-net'
import { buildExamPrepPageContent } from '../lib/queries/exam-prep-page'

/**
 * Moves exam-preparation pages out of the single "Student Hub pages" global into the
 * "Exam preparation" collection (one record per exam), then copies today's UGC-NET,
 * FACT and CUET content — page copy, achievers (with photos) and hub-card text — into
 * three published records. The old global fields are only hidden, never deleted.
 */

const T = 'exam_prep_pages'

function arrayTable(name: string, fields: string[]): string {
  const table = `${T}_${name}`
  return `
    CREATE TABLE IF NOT EXISTS "${table}" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      ${fields.join(',\n      ')}
    );
    DO $$ BEGIN
      ALTER TABLE "${table}" ADD CONSTRAINT "${table}_parent_id_fk" FOREIGN KEY ("_parent_id")
        REFERENCES "public"."${T}"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    CREATE INDEX IF NOT EXISTS "${table}_order_idx" ON "${table}" USING btree ("_order");
    CREATE INDEX IF NOT EXISTS "${table}_parent_id_idx" ON "${table}" USING btree ("_parent_id");
  `
}

function relation(table: string, column: string, target: string, indexName: string): string {
  return `
    ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "${column}" integer;
    DO $$ BEGIN
      ALTER TABLE "${table}" ADD CONSTRAINT "${table}_${column}_${target}_id_fk" FOREIGN KEY ("${column}")
        REFERENCES "public"."${target}"("id") ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    CREATE INDEX IF NOT EXISTS "${indexName}" ON "${table}" USING btree ("${column}");
  `
}

const TEXT_COLUMNS = [
  'card_badge',
  'card_subtitle',
  'card_description',
  'card_cta_label',
  'card_watermark',
  'hero_eyebrow',
  'hero_title_prefix',
  'hero_title_highlight',
  'hero_description',
  'hero_cta_label',
  'hero_metric_eyebrow',
  'hero_metric_value',
  'registration_url',
  'batch_title',
  'batch_cta_label',
  'registration_title',
  'bottom_cta_title',
  'bottom_cta_description',
  'bottom_cta_tagline',
  'bottom_cta_primary_label',
  'bottom_cta_secondary_label',
  'bottom_cta_contact_label',
  'overview_title',
  'overview_subtitle',
  'overview_description',
  'overview_body',
  'why_choose_title',
  'programme_title',
  'paper_one_title',
  'paper_one_description',
  'paper_two_title',
  'paper_two_description',
  'benefits_title',
  'learning_title',
  'learning_flow',
  'audience_title',
  'audience_note',
  'features_title',
  'faculty_title',
  'faculty_description',
  'resources_title',
  'support_title',
  'support_description',
  'achievers_eyebrow',
  'achievers_title',
  'stats_value',
  'stats_description',
  'faq_title',
  'meta_title',
  'meta_description',
]

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(
    sql.raw(`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_exam_prep_pages_registration_link_type" AS ENUM('section', 'event', 'programme', 'url');
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    CREATE TABLE IF NOT EXISTS "${T}" (
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "slug" varchar NOT NULL,
      "published" boolean DEFAULT false,
      "order" numeric DEFAULT 0,
      ${TEXT_COLUMNS.map((column) => `"${column}" varchar`).join(',\n      ')},
      "registration_link_type" "enum_exam_prep_pages_registration_link_type" DEFAULT 'section',
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS "${T}_slug_idx" ON "${T}" USING btree ("slug");
    CREATE INDEX IF NOT EXISTS "${T}_updated_at_idx" ON "${T}" USING btree ("updated_at");
    CREATE INDEX IF NOT EXISTS "${T}_created_at_idx" ON "${T}" USING btree ("created_at");

    ${relation(T, 'hero_image_id', 'media', `${T}_hero_image_idx`)}
    ${relation(T, 'registration_event_id', 'events', `${T}_registration_event_idx`)}
    ${relation(T, 'registration_programme_id', 'programmes', `${T}_registration_programme_idx`)}

    ${arrayTable('batch_details', ['"label" varchar NOT NULL', '"value" varchar NOT NULL'])}
    ${arrayTable('registration_steps', ['"text" varchar NOT NULL'])}
    ${arrayTable('why_choose_items', ['"text" varchar NOT NULL'])}
    ${arrayTable('benefits', ['"title" varchar NOT NULL', '"desc" varchar NOT NULL'])}
    ${arrayTable('learning_steps', ['"label" varchar NOT NULL', '"desc" varchar NOT NULL'])}
    ${arrayTable('audience_items', ['"text" varchar NOT NULL'])}
    ${arrayTable('features', ['"feature" varchar NOT NULL', '"details" varchar NOT NULL'])}
    ${arrayTable('resource_items', ['"text" varchar NOT NULL'])}
    ${arrayTable('achievers', ['"name" varchar NOT NULL', '"title" varchar'])}
    ${relation(`${T}_achievers`, 'photo_id', 'media', `${T}_achievers_photo_idx`)}
    ${arrayTable('faqs', ['"question" varchar NOT NULL', '"answer" varchar NOT NULL'])}
    ${arrayTable('quick_nav', ['"label" varchar NOT NULL', '"href" varchar NOT NULL'])}

    -- hasMany relationships (batches -> events, galleryItems -> gallery_items)
    CREATE TABLE IF NOT EXISTS "${T}_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "events_id" integer,
      "gallery_items_id" integer
    );
    DO $$ BEGIN
      ALTER TABLE "${T}_rels" ADD CONSTRAINT "${T}_rels_parent_fk" FOREIGN KEY ("parent_id")
        REFERENCES "public"."${T}"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    DO $$ BEGIN
      ALTER TABLE "${T}_rels" ADD CONSTRAINT "${T}_rels_events_fk" FOREIGN KEY ("events_id")
        REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    DO $$ BEGIN
      ALTER TABLE "${T}_rels" ADD CONSTRAINT "${T}_rels_gallery_items_fk" FOREIGN KEY ("gallery_items_id")
        REFERENCES "public"."gallery_items"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    CREATE INDEX IF NOT EXISTS "${T}_rels_order_idx" ON "${T}_rels" USING btree ("order");
    CREATE INDEX IF NOT EXISTS "${T}_rels_parent_idx" ON "${T}_rels" USING btree ("parent_id");
    CREATE INDEX IF NOT EXISTS "${T}_rels_path_idx" ON "${T}_rels" USING btree ("path");
    CREATE INDEX IF NOT EXISTS "${T}_rels_events_id_idx" ON "${T}_rels" USING btree ("events_id");
    CREATE INDEX IF NOT EXISTS "${T}_rels_gallery_items_id_idx" ON "${T}_rels" USING btree ("gallery_items_id");

    -- Document locking for the new collection
    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "exam_prep_pages_id" integer;
    DO $$ BEGIN
      ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_exam_prep_pages_fk"
        FOREIGN KEY ("exam_prep_pages_id") REFERENCES "public"."${T}"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_exam_prep_pages_id_idx"
      ON "payload_locked_documents_rels" USING btree ("exam_prep_pages_id");
  `),
  )

  await db.execute(sql`
    ALTER TYPE "public"."enum_admin_access_role_menus_hidden_collections_slug" ADD VALUE IF NOT EXISTS 'examPrepPages';
  `)

  // ---------- Copy today's three exam pages ----------
  const existing = await payload.count({ collection: 'examPrepPages', req, overrideAccess: true })
  if (existing.totalDocs > 0) return

  type Achiever = {
    name?: string | null
    title?: string | null
    photo?: number | { id: number } | null
  }
  const global = (await payload.findGlobal({
    slug: 'studentHubContent',
    depth: 0,
    req,
    overrideAccess: true,
  })) as unknown as Record<string, unknown> & {
    examPrep?: {
      id?: string
      badge?: string
      subtitle?: string
      description?: string
      ctaLabel?: string
      watermark?: string
      title?: string
    }[]
  }

  const exams: {
    slug: string
    cardId: string
    pageField: string
    achieversField: string
    defaults: UgcNetPageContent
  }[] = [
    {
      slug: 'ugc-net',
      cardId: 'ugc-net',
      pageField: 'ugcNetPage',
      achieversField: 'ugcNetAchievers',
      defaults: defaultUgcNetPageContent,
    },
    {
      slug: 'fact',
      cardId: 'set-exam',
      pageField: 'factPage',
      achieversField: 'factAchievers',
      defaults: defaultFactPageContent,
    },
    {
      slug: 'cuet',
      cardId: 'cuet',
      pageField: 'cuetPage',
      achieversField: 'cuetAchievers',
      defaults: defaultCuetPageContent,
    },
  ]

  for (const [index, exam] of exams.entries()) {
    const content = buildExamPrepPageContent(
      exam.defaults,
      (global[exam.pageField] ?? null) as Partial<UgcNetPageContent> | null,
    )
    const card =
      global.examPrep?.find((item) => item.id === exam.cardId) ??
      defaultExamPrep.find((item) => item.id === exam.cardId)
    const achievers = ((global[exam.achieversField] ?? []) as Achiever[])
      .filter((achiever) => achiever.name?.trim())
      .map((achiever) => ({
        name: achiever.name!.trim(),
        title: achiever.title ?? undefined,
        photo:
          typeof achiever.photo === 'number'
            ? achiever.photo
            : achiever.photo && typeof achiever.photo === 'object'
              ? achiever.photo.id
              : undefined,
      }))
    const text = (items: string[]) => items.map((value) => ({ text: value }))

    await payload.create({
      collection: 'examPrepPages',
      req,
      overrideAccess: true,
      data: {
        title: card?.title ?? exam.slug,
        slug: exam.slug,
        published: true,
        order: (index + 1) * 10,
        cardBadge: card?.badge,
        cardSubtitle: card?.subtitle,
        cardDescription: card?.description,
        cardCtaLabel: card?.ctaLabel,
        cardWatermark: card?.watermark,
        ...content,
        // Behaviour unchanged: hero/batch buttons scroll to the registration section.
        registrationLinkType: 'section',
        whyChooseItems: text(content.whyChooseItems),
        audienceItems: text(content.audienceItems),
        registrationSteps: text(content.registrationSteps),
        resourceItems: text(content.resourceItems),
        // "Gallery" is added automatically on the page; don't store it twice.
        quickNav: content.quickNav.filter((item) => item.href !== '#gallery'),
        achievers,
      },
    })
    payload.logger.info(`Exam preparation page created: /student-hub/${exam.slug}`)
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(
    sql.raw(`
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_exam_prep_pages_fk";
    DROP INDEX IF EXISTS "payload_locked_documents_rels_exam_prep_pages_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "exam_prep_pages_id";
    DROP TABLE IF EXISTS "${T}_rels" CASCADE;
    ${[
      'batch_details',
      'registration_steps',
      'why_choose_items',
      'benefits',
      'learning_steps',
      'audience_items',
      'features',
      'resource_items',
      'achievers',
      'faqs',
      'quick_nav',
    ]
      .map((name) => `DROP TABLE IF EXISTS "${T}_${name}" CASCADE;`)
      .join('\n    ')}
    DROP TABLE IF EXISTS "${T}" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_exam_prep_pages_registration_link_type";
  `),
  )
  // The old Student Hub global still holds the original content, so nothing is lost.
}
