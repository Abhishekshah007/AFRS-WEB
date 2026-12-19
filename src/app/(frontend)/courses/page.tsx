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
  title: 'Forensic Science Courses, Training & Internships',
  description:
    'Explore AFRS forensic science courses, AFSL laboratory training and internships, and upcoming workshops for students and professionals.',
  path: '/courses',
})

export default function CoursesPage() {
  return <CoursesPageContent />
}
