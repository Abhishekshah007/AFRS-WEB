import { revalidatePath, revalidateTag } from 'next/cache'

import type { RevalidatePlan } from '@/lib/cache/revalidateMap'
import { SITE_CACHE_TAGS } from '@/lib/cache/siteCacheTags'
import { logCmsError } from '@/lib/resilience/logger'

function unique<T>(values: T[]): T[] {
  return [...new Set(values)]
}

/** Route group that holds every public page (src/app/(frontend)). */
const FRONTEND_ROUTE_GROUP = '/(frontend)'

/** '/events/[slug]' → '/(frontend)/events/[slug]' (patterns already naming a group are kept). */
export function routePattern(path: string): string {
  return path.startsWith('/(') ? path : `${FRONTEND_ROUTE_GROUP}${path}`
}

/** Apply a revalidation plan after CMS writes. Safe to call from Payload hooks. */
export function applyRevalidatePlan(plan: RevalidatePlan, context?: { scope: string }): void {
  try {
    const tags = unique(plan.layout ? [...plan.tags, SITE_CACHE_TAGS.layout, SITE_CACHE_TAGS.all] : plan.tags)

    for (const tag of tags) {
      // Expire now: with 'max' the first visit after a CMS save still got the old page.
      revalidateTag(tag, { expire: 0 })
    }

    const paths = unique(plan.paths)
    for (const path of paths) {
      // Route patterns such as /x/[slug] refresh every page of that dynamic route. Next tags
      // pages by their file path, which includes the route group, so the group is required:
      // '/student-hub/[exam]' alone never matched '/(frontend)/student-hub/[exam]/page'.
      if (path.includes('[')) revalidatePath(routePattern(path), 'page')
      else revalidatePath(path)
    }

    if (plan.layout) {
      revalidatePath('/', 'layout')
    }
  } catch (error) {
    logCmsError(context?.scope || 'revalidateSite', error, {
      paths: plan.paths,
      tags: plan.tags,
      layout: plan.layout,
    })
  }
}
