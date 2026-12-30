import type { CollectionConfig, Field } from 'payload'

import { editorManagedPublishedAccess } from '../access'
import { ADMIN_GROUPS } from '../config/adminGroups'
import { hrefField } from '../fields/homeSections'
import { orderField, publishedField } from '../fields/publishing'
import { slugify } from '../lib/utils/slugify'

/**
 * One record per exam-preparation page (UGC-NET, FACT, CUET, …). Each published record
 * gets its own page at /student-hub/<slug>, a card on the Student Hub page and a sitemap
 * entry — adding an exam needs no code change.
 *
 * Field names match the page view (UgcNetPageContent) so the page reads them directly.
 * Empty sections are hidden on the page.
 */

/** Paths under /student-hub that already have their own pages. */
const RESERVED_SLUGS = new Set(['articles', 'career-guidance'])

const textList = (name: string, label: string, description?: string): Field => ({
  name,
  type: 'array',
  label,
  admin: { initCollapsed: true, ...(description ? { description } : {}) },
  fields: [{ name: 'text', type: 'text', required: true }],
})

const pairList = (
  name: string,
  label: string,
  [first, second]: [{ name: string; label: string }, { name: string; label: string; textarea?: boolean }],
): Field => ({
  name,
  type: 'array',
  label,
  admin: { initCollapsed: true },
  fields: [
    { name: first.name, label: first.label, type: 'text', required: true },
    second.textarea
      ? { name: second.name, label: second.label, type: 'textarea', required: true }
      : { name: second.name, label: second.label, type: 'text', required: true },
  ],
})

export const ExamPrepPages: CollectionConfig = {
  slug: 'examPrepPages',
  labels: { singular: 'Exam preparation page', plural: 'Exam preparation' },
  defaultSort: 'order',
  access: editorManagedPublishedAccess,
  admin: {
    group: ADMIN_GROUPS.STUDENT_HUB,
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'published', 'order'],
    listSearchableFields: ['title', 'slug'],
    description:
      'One page per exam (UGC-NET, FACT, CUET, …). Add a new exam with "Create new": it gets its own page, a card on the Student Hub page, and appears in the sitemap automatically. Empty sections are hidden on the page.',
  },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        if (!data) return data
        const slug = String(data.slug ?? originalDoc?.slug ?? '').trim()
        if (!slug && data.title) data.slug = slugify(String(data.title))
        return data
      },
    ],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      admin: { description: 'Exam name shown in the admin and on the Student Hub card, e.g. "UGC NET-JRF Coaching".' },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description:
          'Page address: /student-hub/<slug>. Generated from the title when empty. Do not change it after sharing the link.',
      },
      validate: (value: unknown) => {
        const slug = typeof value === 'string' ? value.trim() : ''
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return 'Use lowercase letters, numbers and hyphens only.'
        if (RESERVED_SLUGS.has(slug)) return `"${slug}" is already used by another Student Hub page.`
        return true
      },
    },
    publishedField({ defaultValue: false, description: 'Unpublished exams have no public page or hub card.' }),
    orderField({ description: 'Lower numbers appear first on the Student Hub page.' }),
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Hub card',
          description: 'The card for this exam on the Student Hub page.',
          fields: [
            { name: 'cardBadge', type: 'text', label: 'Badge', admin: { placeholder: 'Comprehensive Preparation Guidance' } },
            { name: 'cardSubtitle', type: 'text', label: 'Subtitle' },
            { name: 'cardDescription', type: 'textarea', label: 'Description' },
            { name: 'cardCtaLabel', type: 'text', label: 'Button label', admin: { placeholder: 'View Preparation Resources' } },
            { name: 'cardWatermark', type: 'text', label: 'Watermark (emoji)', admin: { placeholder: '🎓' } },
          ],
        },
        {
          label: 'Hero',
          fields: [
            { name: 'heroEyebrow', type: 'text', label: 'Eyebrow' },
            { name: 'heroTitlePrefix', type: 'text', label: 'Title' },
            { name: 'heroTitleHighlight', type: 'text', label: 'Title highlight (coloured part)' },
            { name: 'heroDescription', type: 'textarea', label: 'Description' },
            { name: 'heroCtaLabel', type: 'text', label: 'Button label', admin: { description: 'Uses the registration link from the "Registration & batches" tab.' } },
            {
              name: 'heroImage',
              type: 'upload',
              relationTo: 'media',
              label: 'Hero image',
              admin: { description: 'Shown on the right of the hero. Leave empty for the decorative panel.' },
            },
            { name: 'heroMetricEyebrow', type: 'text', label: 'Highlight label', admin: { description: 'Small card over the hero panel, e.g. "Success rate".' } },
            { name: 'heroMetricValue', type: 'text', label: 'Highlight value' },
          ],
        },
        {
          label: 'Registration & batches',
          fields: [
            {
              name: 'registrationLinkType',
              type: 'select',
              label: 'Where do "Register" buttons go?',
              defaultValue: 'section',
              options: [
                { label: 'Registration section on this page', value: 'section' },
                { label: 'An event registration form', value: 'event' },
                { label: 'A programme registration form', value: 'programme' },
                { label: 'Another link (e.g. Google Form)', value: 'url' },
              ],
              admin: {
                description: 'Used by the hero, batch and bottom "Register" buttons.',
              },
            },
            {
              name: 'registrationEvent',
              type: 'relationship',
              relationTo: 'events',
              label: 'Event',
              admin: {
                condition: (_, siblingData) => siblingData?.registrationLinkType === 'event',
                description: 'Opens this event’s registration form.',
              },
            },
            {
              name: 'registrationProgramme',
              type: 'relationship',
              relationTo: 'programmes',
              label: 'Programme',
              admin: {
                condition: (_, siblingData) => siblingData?.registrationLinkType === 'programme',
                description: 'Opens the registration form for this programme.',
              },
            },
            {
              ...hrefField('registrationUrl', 'Link'),
              admin: {
                condition: (_, siblingData) => siblingData?.registrationLinkType === 'url',
                description: 'Full https:// link or a site path. External links open in a new tab.',
              },
            } as Field,
            {
              name: 'batches',
              type: 'relationship',
              relationTo: 'events',
              hasMany: true,
              label: 'Upcoming & ongoing batches',
              admin: {
                description:
                  'Events for this exam (batches, crash courses, mock tests). Upcoming and ongoing ones are shown as cards with their own Register buttons; finished ones hide automatically.',
              },
            },
            { name: 'batchTitle', type: 'text', label: 'Batch information title' },
            pairList('batchDetails', 'Batch details', [
              { name: 'label', label: 'Label' },
              { name: 'value', label: 'Value' },
            ]),
            { name: 'batchCtaLabel', type: 'text', label: 'Batch button label' },
            { name: 'registrationTitle', type: 'text', label: 'Registration steps title' },
            textList('registrationSteps', 'Registration steps'),
            { name: 'bottomCtaTitle', type: 'text', label: 'Call-to-action title' },
            { name: 'bottomCtaDescription', type: 'textarea', label: 'Call-to-action text' },
            { name: 'bottomCtaTagline', type: 'text', label: 'Call-to-action tagline' },
            { name: 'bottomCtaPrimaryLabel', type: 'text', label: 'Register button label' },
            { name: 'bottomCtaSecondaryLabel', type: 'text', label: '"Batch details" button label' },
            { name: 'bottomCtaContactLabel', type: 'text', label: 'Contact button label' },
          ],
        },
        {
          label: 'Course content',
          fields: [
            { name: 'overviewTitle', type: 'text' },
            { name: 'overviewSubtitle', type: 'text' },
            { name: 'overviewDescription', type: 'textarea' },
            { name: 'overviewBody', type: 'textarea' },
            { name: 'whyChooseTitle', type: 'text' },
            textList('whyChooseItems', 'Why choose — points'),
            { name: 'programmeTitle', type: 'text', label: 'Programme structure title' },
            { name: 'paperOneTitle', type: 'text' },
            { name: 'paperOneDescription', type: 'textarea' },
            { name: 'paperTwoTitle', type: 'text' },
            { name: 'paperTwoDescription', type: 'textarea' },
            { name: 'benefitsTitle', type: 'text' },
            pairList('benefits', 'Benefits', [
              { name: 'title', label: 'Title' },
              { name: 'desc', label: 'Description', textarea: true },
            ]),
            { name: 'learningTitle', type: 'text', label: 'Learning approach title' },
            { name: 'learningFlow', type: 'text', label: 'Learning flow (one line)' },
            pairList('learningSteps', 'Learning steps', [
              { name: 'label', label: 'Step' },
              { name: 'desc', label: 'Description', textarea: true },
            ]),
            { name: 'audienceTitle', type: 'text', label: 'Who can join — title' },
            textList('audienceItems', 'Who can join'),
            { name: 'audienceNote', type: 'textarea' },
            { name: 'featuresTitle', type: 'text' },
            pairList('features', 'Feature table', [
              { name: 'feature', label: 'Feature' },
              { name: 'details', label: 'Details' },
            ]),
            { name: 'facultyTitle', type: 'text' },
            { name: 'facultyDescription', type: 'textarea' },
            { name: 'resourcesTitle', type: 'text' },
            textList('resourceItems', 'Resources'),
            { name: 'supportTitle', type: 'text' },
            { name: 'supportDescription', type: 'textarea' },
          ],
        },
        {
          label: 'Learners & FAQs',
          fields: [
            { name: 'achieversEyebrow', type: 'text', label: 'Learners — small heading' },
            { name: 'achieversTitle', type: 'text', label: 'Learners — heading' },
            {
              name: 'achievers',
              type: 'array',
              label: 'Learners',
              labels: { singular: 'Learner', plural: 'Learners' },
              admin: {
                initCollapsed: true,
                description: 'Current and past students. Upright photos (4:5) fit the cards best.',
              },
              fields: [
                { name: 'name', type: 'text', required: true },
                { name: 'title', type: 'text' },
                { name: 'photo', type: 'upload', relationTo: 'media' },
              ],
            },
            { name: 'statsValue', type: 'text', label: 'Stat value', admin: { placeholder: '120+' } },
            { name: 'statsDescription', type: 'text', label: 'Stat description' },
            { name: 'faqTitle', type: 'text' },
            pairList('faqs', 'FAQs', [
              { name: 'question', label: 'Question' },
              { name: 'answer', label: 'Answer', textarea: true },
            ]),
          ],
        },
        {
          label: 'Gallery, menu & SEO',
          fields: [
            {
              name: 'galleryItems',
              type: 'relationship',
              relationTo: 'galleryItems',
              hasMany: true,
              label: 'Gallery photos',
              admin: { description: 'Photos for this exam. Leave empty to show the general Student Hub gallery.' },
            },
            pairList('quickNav', 'Section menu', [
              { name: 'label', label: 'Label' },
              { name: 'href', label: 'Section link (e.g. #faqs)' },
            ]),
            { name: 'metaTitle', type: 'text', label: 'Search title', admin: { description: 'Defaults to the exam title.' } },
            { name: 'metaDescription', type: 'textarea', label: 'Search description', admin: { description: 'About 150 characters. Defaults to the hero description.' } },
          ],
        },
      ],
    },
  ],
}
