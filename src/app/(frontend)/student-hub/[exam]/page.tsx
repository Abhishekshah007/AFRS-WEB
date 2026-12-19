import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ExamPrepPageView } from '@/components/student-hub/ExamPrepPageView'
import { JsonLd } from '@/components/seo/JsonLd'
import {
  examPrepPath,
  getExamPrepPage,
  listExamPrepSlugs,
} from '@/lib/queries/exam-prep-pages'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { breadcrumbList, faqPage, withContext } from '@/lib/seo/schema'

/**
 * No timed rebuild: the page refreshes when an exam page, event or gallery album is saved,
 * and the browser hides batches that finished since (ExamPrepPageView). A daily rebuild is
 * kept only as a safety net for the date-dependent Register link.
 */
export const revalidate = 86400

type Props = { params: Promise<{ exam: string }> }

/**
 * Every exam-preparation page (UGC-NET, FACT, CUET, and any exam added later in the CMS
 * under Student Hub → Exam preparation). Replaces the three hard-coded routes; their
 * URLs (/student-hub/ugc-net, /fact, /cuet) are unchanged.
 */
export async function generateStaticParams() {
  return (await listExamPrepSlugs()).map((exam) => ({ exam }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { exam } = await params
  const page = await getExamPrepPage(exam)
  if (!page) return { title: 'Page not found', robots: { index: false, follow: false } }
  return buildPageMetadata({
    title: page.meta.title,
    description: page.meta.description,
    path: examPrepPath(page.slug),
    image: page.meta.image,
  })
}

export default async function ExamPrepPage({ params }: Props) {
  const { exam } = await params
  const page = await getExamPrepPage(exam)
  if (!page) notFound()

  const path = examPrepPath(page.slug)
  return (
    <div className="student-hub-page min-h-screen hub-surface">
      <JsonLd
        data={withContext([
          breadcrumbList([
            { name: 'Home', path: '/' },
            { name: 'Student Hub', path: '/student-hub' },
            { name: page.title, path },
          ]),
          ...(page.content.faqs.length
            ? [faqPage(page.content.faqs.map((faq) => ({ q: faq.question, a: faq.answer })))]
            : []),
        ])}
      />
      <ExamPrepPageView data={page} />
    </div>
  )
}
