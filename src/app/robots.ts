import type { MetadataRoute } from 'next'
import { getSiteUrl } from '@/lib/seo/site'

export default function robots(): MetadataRoute.Robots {
  const origin = getSiteUrl()
  return {
    rules: [
      {
        userAgent: '*',
        // Article share images live under /api/; X (Twitter) and LinkedIn honour robots.txt
        // for preview images, so they must stay fetchable. (Longest match wins over /api/.)
        // Resized photos are /_next/image?url=…, which "/*?" below would otherwise hide.
        allow: ['/', '/api/og/', '/_next/image'],
        disallow: [
          '/admin',
          '/admin/',
          '/api/',
          '/search',
          '/courses/register',
          '/courses/register/',
          '/events/*/register',
          // Filter / sort / pagination variants (?type=, ?category=, ?topic=&page=…) all point
          // their canonical URL at the base page and each one is a server render. Every
          // article, event and service is in the sitemap, so nothing becomes undiscoverable.
          '/*?',
        ],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  }
}
