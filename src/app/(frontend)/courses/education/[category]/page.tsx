import { CategoryListingView } from '@/components/programmes/CategoryListingView'
import {
  getEducationCategories,
  getEducationCategory,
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
  const categories = await getEducationCategories()
  return categories.map((c) => ({ category: c.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params
  const cat = await getEducationCategory(category)
  if (!cat) return { title: 'Programme not found', robots: { index: false, follow: false } }
  return buildPageMetadata({
    title: programmeSearchTitle(cat.title),
    description: programmeSearchDescription(cat),
    path: `/courses/education/${cat.slug}`,
  })
}

export default async function EducationCategoryPage({ params }: Props) {
  const { category } = await params
  const cat = await getEducationCategory(category)
  if (!cat) notFound()
  const programmes = await prioritizeActiveScheduledProgrammes(cat.programmes)

  return (
    <CategoryListingView
      breadcrumbs={[
        { label: 'Programmes', href: '/courses' },
        { label: 'AFRS Education', href: '/courses/education' },
        { label: cat.title },
      ]}
      eyebrow="AFRS Education"
      title={cat.title}
      summary={cat.summary}
      icon={cat.icon}
      programmes={programmes}
      categorySlug={cat.slug}
      programmeType="education"
      backHref="/courses#afrs-education"
      intro={cat.intro}
    />
  )
}
