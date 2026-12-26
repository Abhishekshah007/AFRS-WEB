import { CategoryListingView } from '@/components/programmes/CategoryListingView'
import {
  getTrainingCategories,
  getTrainingCategory,
  prioritizeActiveScheduledProgrammes,
} from '@/components/programmes/catalog'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { programmeSearchDescription, programmeSearchTitle } from '@/lib/seo/searchTitles'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

/**
 * Rebuilt when related content is saved (tags / paths), plus once a day as a safety net
 * for date-based content and the visitor counter. It used to rebuild every few minutes,
 * which drove most of the ISR writes and database wake-ups.
 */
export const revalidate = 86400

type Props = {
  params: Promise<{ category: string }>
}

export async function generateStaticParams() {
  const categories = await getTrainingCategories()
  return categories.map((c) => ({ category: c.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params
  const cat = await getTrainingCategory(category)
  if (!cat) return { title: 'Training not found', robots: { index: false, follow: false } }
  return buildPageMetadata({
    title: programmeSearchTitle(cat.title),
    description: programmeSearchDescription(cat),
    path: `/courses/training/${cat.slug}`,
  })
}

export default async function TrainingCategoryPage({ params }: Props) {
  const { category } = await params
  const cat = await getTrainingCategory(category)
  if (!cat) notFound()
  const programmes = await prioritizeActiveScheduledProgrammes(cat.programmes)

  return (
    <CategoryListingView
      breadcrumbs={[
        { label: 'Programmes', href: '/courses' },
        { label: 'AFSL Training', href: '/courses/training' },
        { label: cat.title },
      ]}
      eyebrow="AFSL Training & Internship"
      title={cat.title}
      summary={cat.summary}
      icon={cat.icon}
      programmes={programmes}
      categorySlug={cat.slug}
      programmeType="training"
      backHref="/courses#afsl-training"
      intro={cat.intro}
      body={cat.body}
      highlightsTitle={cat.highlightsTitle}
      highlightsNote={cat.highlightsNote}
      whoCanApply={cat.whoCanApply}
      outcomesTitle={cat.outcomesTitle}
      outcomes={cat.outcomes}
      vision={cat.vision}
      missionTitle={cat.missionTitle}
      missionItems={cat.missionItems}
      extraSections={cat.extraSections}
      disclaimer={cat.disclaimer}
    />
  )
}
