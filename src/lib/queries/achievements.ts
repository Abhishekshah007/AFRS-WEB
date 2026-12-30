import { SITE_CACHE_TAGS } from '@/lib/cache/siteCacheTags'
import { cachedQuery } from '@/lib/cache/withSiteCache'
import { getPayloadClient } from '@/lib/payload'
import { safeQuery } from '@/lib/resilience/safeQuery'

export type AchievementStat = {
  value: string
  label: string
  tone?: string | null
}

/** Shown while Content → Impact numbers is empty; anything published there replaces them all. */
export const DEFAULT_ACHIEVEMENT_STATS: AchievementStat[] = [
  { value: '15,098+', label: 'Students Trained', tone: 'blue' },
  { value: '250+', label: 'Case Consultations', tone: 'red' },
  { value: '06+', label: 'Books Published', tone: 'orange' },
  { value: '150+', label: 'Research Papers', tone: 'emerald' },
  { value: '486+', label: 'Expert Sessions', tone: 'orange' },
]

const queryAchievementStats = cachedQuery(
  'achievement-stats',
  [SITE_CACHE_TAGS.home, SITE_CACHE_TAGS.about],
  async (): Promise<AchievementStat[]> => {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'impactStats',
      where: { published: { equals: true } },
      sort: 'order',
      limit: 10,
      depth: 0,
      overrideAccess: false,
    })
    return docs.map(({ value, label, tone }) => ({ value, label, tone }))
  },
)

/** The one source of the "Our Achievements" numbers (home and About pages). */
export async function getAchievementStats(): Promise<AchievementStat[]> {
  const stats = await safeQuery('getAchievementStats', () => queryAchievementStats(), [])
  return stats.length > 0 ? stats : DEFAULT_ACHIEVEMENT_STATS
}
