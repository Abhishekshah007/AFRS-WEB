import { StudentHubView } from '@/components/student-hub/StudentHubView'
import { getStudentHubContent } from '@/components/student-hub/content'
import { getExamPrepCards } from '@/lib/queries/exam-prep-pages'
import { getSiteVisitorTotal } from '@/lib/site/visitorTotal'
import { getPayloadClient } from '@/lib/payload'
import { getGalleryForPage } from '@/lib/queries/gallery'
import type { SiteSetting } from '@/payload-types'
import { buildPageMetadata } from '@/lib/seo/metadata'
import type { Metadata } from 'next'

/**
 * Rebuilt when related content is saved (tags / paths), plus once a day as a safety net
 * for date-based content and the visitor counter. It used to rebuild every few minutes,
 * which drove most of the ISR writes and database wake-ups.
 */
export const revalidate = 86400

export const metadata: Metadata = buildPageMetadata({
  title: 'Forensic Science Student Resources',
  description:
    'Study resources for forensic science students: articles, exam preparation for UGC NET, FACT and CUET, quizzes and career guidance.',
  path: '/student-hub',
})

export default async function StudentHubPage() {
  const payload = await getPayloadClient()
  const [site, content, galleryItems, examCards] = await Promise.all([
    payload.findGlobal({ slug: 'siteSettings', depth: 0 }) as Promise<SiteSetting>,
    getStudentHubContent(),
    getGalleryForPage('studentHub'),
    getExamPrepCards(),
  ])

  return (
    <StudentHubView
      resources={content.resources}
      exams={examCards}
      totalVisitors={await getSiteVisitorTotal(site)}
      galleryItems={galleryItems}
    />
  )
}
