import { buildPageMetadata } from '@/lib/seo/metadata'
import type { Metadata } from 'next'

import { CoursesPageContent } from './CoursesPageContent'

/**
 * Rebuilt when related content is saved (tags / paths), plus once a day as a safety net
 * for date-based content and the visitor counter. It used to rebuild every few minutes,
 * which drove most of the ISR writes and database wake-ups.
 */
export const revalidate = 86400

export const metadata: Metadata = buildPageMetadata({
  title: 'Online Forensic Science Courses & Internships in India',
  description:
    'Online forensic science courses, internships and workshops for students across India, plus lab-based training at the AFSL laboratory in Indore.',
  path: '/courses',
})

export default function CoursesPage() {
  return <CoursesPageContent />
}
