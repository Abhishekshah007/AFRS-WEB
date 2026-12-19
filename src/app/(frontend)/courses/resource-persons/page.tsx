import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { getSiteResourcePersons, RESOURCE_PERSONS_PATH } from '@/lib/queries/resource-persons'
import { buildPageMetadata } from '@/lib/seo/metadata'

import { CoursesPageContent } from '../CoursesPageContent'

/**
 * Rebuilt when related content is saved (tags / paths), plus once a day as a safety net
 * for date-based content and the visitor counter. It used to rebuild every few minutes,
 * which drove most of the ISR writes and database wake-ups.
 */
export const revalidate = 86400

export const metadata: Metadata = buildPageMetadata({
  title: 'Resource Persons — Forensic Science Faculty & Experts',
  description:
    'Meet the AFRS resource persons: forensic science faculty, scientists and experts who teach our courses, training programmes and workshops.',
  path: RESOURCE_PERSONS_PATH,
})

/** Courses page with the "All resource persons" modal open; links to every profile URL. */
export default async function ResourcePersonsPage() {
  const { fromCms } = await getSiteResourcePersons()
  if (!fromCms) redirect('/courses')
  return <CoursesPageContent initialModal={{ kind: 'all' }} />
}
