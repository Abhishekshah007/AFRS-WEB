import { ABOUT_IMAGES } from '@/components/about/tokens'
import type { AboutPageViewProps } from '@/components/about/AboutPageView'
import type {
  AboutSectionText,
  CertificationItem,
  LeaderProfile,
  ListItem,
  MembershipPlan,
} from '@/components/about/types'
import type { AchievementDisplayItem } from '@/components/shared/OurAchievementsSection'
import { defaultImpactStats, MAX_IMPACT_STATS } from '@/components/home/sections/constants'
import {
  defaultActivities,
  defaultCertifications,
  defaultSectionText,
  defaultUnique,
  fallbackCommittee,
  fallbackLeaders,
} from '@/data/defaults/about'
import { resolveMediaUrl, resolveMediaUrlOptional, isSafeHref } from '@/lib/cms'
import { getPayloadClient } from '@/lib/payload'
import { getGalleryForPage, mapGalleryDocs } from '@/lib/queries/gallery'
import { SITE_CACHE_TAGS } from '@/lib/cache/siteCacheTags'
import { withSiteCache } from '@/lib/cache/withSiteCache'
import { safeQuery } from '@/lib/resilience/safeQuery'
import { membershipWhatsAppHref } from '@/lib/queries/site'
import type {
  AboutCertification,
  AboutPage,
  Founder,
  ImpactStat,
  Media,
  SiteSetting,
} from '@/payload-types'

type CmsTextRow = { text?: string | null }
type CmsListRow = CmsTextRow & { description?: string | null }
type CmsCertificationRow = {
  icon?: string | null
  title?: string | null
  description?: string | null
}
type CmsMembershipPlanRow = {
  title?: string | null
  description?: string | null
  href?: string | null
  badge?: string | null
  dark?: boolean | null
}

type CmsAboutSectionText = Omit<
  AboutSectionText,
  | 'expertiseItems'
  | 'whyChooseItems'
  | 'qualityEthicsItems'
  | 'researchItems'
  | 'partnershipItems'
  | 'futureRoadmapItems'
  | 'membershipReasons'
  | 'pillarProofLabels'
  | 'certifications'
  | 'uniqueItems'
  | 'activityItems'
  | 'membershipPlans'
> & {
  expertiseItems?: (string | CmsTextRow)[] | null
  whyChooseItems?: (string | CmsTextRow)[] | null
  qualityEthicsItems?: (string | CmsTextRow)[] | null
  researchItems?: (string | CmsTextRow)[] | null
  partnershipItems?: (string | CmsTextRow)[] | null
  futureRoadmapItems?: (string | CmsTextRow)[] | null
  membershipReasons?: (string | CmsTextRow)[] | null
  pillarProofLabels?: (string | CmsTextRow)[] | null
  certifications?: CmsCertificationRow[] | null
  uniqueItems?: CmsListRow[] | null
  activityItems?: CmsListRow[] | null
  membershipPlans?: CmsMembershipPlanRow[] | null
}

function toTextArray(items: unknown): string[] | undefined {
  if (!Array.isArray(items)) return undefined
  const normalized = items
    .map((item) =>
      typeof item === 'string' ? item : (item as CmsTextRow | null | undefined)?.text,
    )
    .filter((item): item is string => Boolean(item?.trim()))
  return normalized.length > 0 ? normalized : undefined
}

function toListItems(items: CmsListRow[] | null | undefined): ListItem[] | undefined {
  if (!Array.isArray(items)) return undefined
  const normalized = items
    .map((item) => ({
      text: item.text?.trim() ?? '',
      description: item.description?.trim() || undefined,
    }))
    .filter((item) => item.text)
  return normalized.length > 0 ? normalized : undefined
}

function toCertifications(
  items: CmsCertificationRow[] | null | undefined,
): CertificationItem[] | undefined {
  if (!Array.isArray(items)) return undefined
  const normalized = items
    .map((item) => ({
      icon: item.icon?.trim() || '✓',
      title: item.title?.trim() ?? '',
      description: item.description?.trim() || undefined,
    }))
    .filter((item) => item.title)
  return normalized.length > 0 ? normalized : undefined
}

function toCertificationItem(cert: AboutCertification): CertificationItem {
  const icon = resolveMediaUrlOptional(cert.logo as number | Media | null | undefined)

  return {
    title: cert.title,
    icon: icon || undefined,
    description: cert.description || undefined,
    issuer: cert.issuer || undefined,
    href: cert.certificateUrl || undefined,
  }
}

function toMembershipPlans(
  items: CmsMembershipPlanRow[] | null | undefined,
  whatsappPhone?: string | null,
): MembershipPlan[] | undefined {
  if (!Array.isArray(items)) return undefined
  const normalized = items
    .map((item) => ({
      title: item.title?.trim() ?? '',
      description: item.description?.trim() ?? '',
      href:
        item.href?.trim() ||
        membershipWhatsAppHref(whatsappPhone, item.title?.trim() || 'membership'),
      badge: item.badge?.trim() || 'Popular',
      dark: Boolean(item.dark),
    }))
    .filter((item) => item.title && item.description)
  return normalized.length > 0 ? normalized : undefined
}

function buildAboutSectionText(
  cmsSectionText?: AboutPage['sectionText'],
  whatsappPhone?: string | null,
): AboutSectionText {
  const cms = (cmsSectionText ?? {}) as CmsAboutSectionText

  return {
    ...defaultSectionText,
    ...cms,
    expertiseItems: toTextArray(cms.expertiseItems) ?? defaultSectionText.expertiseItems,
    whyChooseItems: toTextArray(cms.whyChooseItems) ?? defaultSectionText.whyChooseItems,
    qualityEthicsItems:
      toTextArray(cms.qualityEthicsItems) ?? defaultSectionText.qualityEthicsItems,
    researchItems: toTextArray(cms.researchItems) ?? defaultSectionText.researchItems,
    partnershipItems: toTextArray(cms.partnershipItems) ?? defaultSectionText.partnershipItems,
    futureRoadmapItems:
      toTextArray(cms.futureRoadmapItems) ?? defaultSectionText.futureRoadmapItems,
    membershipReasons: toTextArray(cms.membershipReasons) ?? defaultSectionText.membershipReasons,
    pillarProofLabels: toTextArray(cms.pillarProofLabels) ?? defaultSectionText.pillarProofLabels,
    certifications: toCertifications(cms.certifications) ?? defaultSectionText.certifications,
    uniqueItems: toListItems(cms.uniqueItems) ?? defaultSectionText.uniqueItems,
    activityItems: toListItems(cms.activityItems) ?? defaultSectionText.activityItems,
    membershipPlans:
      toMembershipPlans(cms.membershipPlans, whatsappPhone) ?? defaultSectionText.membershipPlans,
  }
}

function socialUrl(value: string | null | undefined): string | undefined {
  const href = value?.trim()
  return href && isSafeHref(href) ? href : undefined
}

function initialsFromName(name: string): string {
  const withoutTitle = name.replace(/^(mr|mrs|ms|dr)\.?\s+/i, '').trim()
  const parts = withoutTitle.split(/\s+/).filter(Boolean)
  const letters = parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '')
  return letters.join('') || name.slice(0, 2).toUpperCase()
}

/**
 * CMS record -> card. Every field comes from the CMS; the hard-coded profiles are only
 * used as a whole list when the CMS has no published records (see getAboutPageData).
 * Their photos/bios were copied into the CMS by 20261121_140000_leader_profiles_to_cms.
 */
export function toFounderProfile(doc: Founder): LeaderProfile {
  return {
    id: String(doc.id),
    name: doc.name,
    designation: doc.designation,
    initials: initialsFromName(doc.name),
    photoUrl: resolveMediaUrlOptional(doc.photo as number | Media | null | undefined),
    message: doc.message?.trim() || null,
    bio: doc.bio?.trim() || null,
    fullBio: doc.fullBio?.trim() || null,
    socials: {
      linkedin: socialUrl(doc.linkedin),
      instagram: socialUrl(doc.instagram),
      facebook: socialUrl(doc.facebook),
    },
  }
}

function withFallbackMessages(
  leaders: LeaderProfile[],
  sectionText: AboutSectionText,
): LeaderProfile[] {
  return leaders.map((leader) => {
    if (leader.id === 'rakesh' && sectionText.rakeshMessage) {
      return { ...leader, message: sectionText.rakeshMessage }
    }
    if (leader.id === 'vijay' && sectionText.vijayMessage) {
      return { ...leader, message: sectionText.vijayMessage }
    }
    return leader
  })
}

function resolveWhatsappPhone(
  siteSettings: SiteSetting | null | undefined,
): string | null | undefined {
  return siteSettings?.socialLinks?.whatsapp || siteSettings?.phone
}

function applyMembershipWhatsAppLinks(
  plans: MembershipPlan[] | null | undefined,
  whatsappPhone?: string | null,
): MembershipPlan[] {
  return (plans ?? defaultSectionText.membershipPlans ?? []).map((plan) => ({
    ...plan,
    href:
      plan.href && plan.href !== '/contact'
        ? plan.href
        : membershipWhatsAppHref(whatsappPhone, plan.title),
  }))
}

export function getDefaultAboutPageData(): AboutPageViewProps {
  const sectionText = buildAboutSectionText()
  const membershipPlans = applyMembershipWhatsAppLinks(sectionText.membershipPlans, null)

  return {
    sectionText: { ...sectionText, membershipPlans },
    featuredLeaders: fallbackLeaders,
    committee: fallbackCommittee,
    achievementStats: defaultImpactStats.map((stat) => ({
      value: stat.value,
      label: stat.label,
      tone: stat.tone,
    })),
    certifications: sectionText.certifications ?? defaultCertifications,
    uniqueItems: sectionText.uniqueItems ?? defaultUnique,
    activityItems: sectionText.activityItems ?? defaultActivities,
    expertiseItems: sectionText.expertiseItems ?? [],
    whyChooseItems: sectionText.whyChooseItems ?? [],
    qualityEthicsItems: sectionText.qualityEthicsItems ?? [],
    researchItems: sectionText.researchItems ?? [],
    partnershipItems: sectionText.partnershipItems ?? [],
    futureRoadmapItems: sectionText.futureRoadmapItems ?? [],
    membershipReasons: sectionText.membershipReasons ?? [],
    heroImage: ABOUT_IMAGES.hero,
    galleryItems: mapGalleryDocs([]),
  }
}

async function loadAboutPageData(): Promise<AboutPageViewProps> {
  const payload = await getPayloadClient()

  const [aboutPage, siteSettings, impactStats, certificationsResult, galleryItems, foundersResult] =
    await Promise.all([
      payload.findGlobal({ slug: 'aboutPage', depth: 1, overrideAccess: false }),
      payload.findGlobal({ slug: 'siteSettings', depth: 0, overrideAccess: false }),
      payload.find({
        collection: 'impactStats',
        where: { published: { equals: true } },
        sort: 'order',
        limit: MAX_IMPACT_STATS,
        depth: 0,
        overrideAccess: false,
      }),
      payload.find({
        collection: 'aboutCertifications',
        where: { published: { equals: true } },
        sort: 'order',
        limit: 50,
        depth: 1,
        overrideAccess: false,
      }),
      getGalleryForPage('about'),
      payload.find({
        collection: 'founders',
        where: { published: { equals: true } },
        sort: 'order',
        limit: 20,
        depth: 1,
        overrideAccess: false,
      }),
    ])

  const about = aboutPage as AboutPage
  const site = siteSettings as SiteSetting
  const whatsappPhone = resolveWhatsappPhone(site)
  const sectionText = buildAboutSectionText(about?.sectionText, whatsappPhone)
  const membershipPlans = applyMembershipWhatsAppLinks(sectionText.membershipPlans, whatsappPhone)

  const heroImage = resolveMediaUrl(
    (about?.hero as { heroImage?: number | Media | null })?.heroImage,
    ABOUT_IMAGES.hero,
  )

  const cmsMembers = foundersResult.docs as Founder[]
  const cmsLeaders = cmsMembers.filter((member) => !member.isCommitteeMember).map(toFounderProfile)
  const cmsCommittee = cmsMembers.filter((member) => member.isCommitteeMember).map(toFounderProfile)
  const featuredLeaders = withFallbackMessages(
    cmsLeaders.length > 0 ? cmsLeaders : fallbackLeaders,
    sectionText,
  )
  const committee = cmsCommittee.length > 0 ? cmsCommittee : fallbackCommittee

  const achievementStats: AchievementDisplayItem[] =
    impactStats.docs.length > 0
      ? (impactStats.docs as ImpactStat[]).map((stat) => ({
          value: stat.value ?? '',
          label: stat.label ?? 'Stat',
          tone: stat.tone,
        }))
      : defaultImpactStats.map((stat) => ({
          value: stat.value,
          label: stat.label,
          tone: stat.tone,
        }))

  const cmsCertifications =
    certificationsResult.docs.length > 0
      ? (certificationsResult.docs as AboutCertification[]).map(toCertificationItem)
      : undefined

  return {
    sectionText: { ...sectionText, membershipPlans },
    featuredLeaders,
    committee,
    achievementStats,
    certifications: cmsCertifications ?? sectionText.certifications ?? defaultCertifications,
    uniqueItems: sectionText.uniqueItems ?? defaultUnique,
    activityItems: sectionText.activityItems ?? defaultActivities,
    expertiseItems: sectionText.expertiseItems ?? [],
    whyChooseItems: sectionText.whyChooseItems ?? [],
    qualityEthicsItems: sectionText.qualityEthicsItems ?? [],
    researchItems: sectionText.researchItems ?? [],
    partnershipItems: sectionText.partnershipItems ?? [],
    futureRoadmapItems: sectionText.futureRoadmapItems ?? [],
    membershipReasons: sectionText.membershipReasons ?? [],
    heroImage,
    galleryItems,
  }
}

const loadAboutPageDataCached = withSiteCache(
  'about-page-data-founders',
  [SITE_CACHE_TAGS.about],
  loadAboutPageData,
)

export async function getAboutPageData(): Promise<AboutPageViewProps> {
  return safeQuery('getAboutPageData', () => loadAboutPageDataCached(), getDefaultAboutPageData())
}
