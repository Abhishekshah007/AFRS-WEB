import type { PayloadRequest } from 'payload'

import { logCmsError } from '@/lib/resilience/logger'

import { getCloudinaryClient } from './client'
import { isPrivateFilename, resolveCloudinaryAsset } from './shared'

const LINK_LIFETIME_SECONDS = 60

/** Types a browser may show directly. Everything else (SVG included) is only downloaded. */
const INLINE_TYPES: Record<string, string> = {
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  pdf: 'application/pdf',
  png: 'image/png',
  webp: 'image/webp',
}

/**
 * Serves private files at /api/media/file/:filename. Payload has already applied the media
 * read access before this runs, so only signed-in staff get here for a private document.
 * The Cloudinary link is short-lived and never leaves the server.
 */
export function servePrivateMedia(
  _req: PayloadRequest,
  { params: { filename } }: { params: { filename: string } },
): Promise<Response> | void {
  if (isPrivateFilename(filename)) return streamPrivateFile(filename)
}

async function streamPrivateFile(filename: string): Promise<Response> {
  const asset = resolveCloudinaryAsset(filename)
  const link = getCloudinaryClient().utils.private_download_url(asset.publicId, asset.format, {
    expires_at: Math.floor(Date.now() / 1000) + LINK_LIFETIME_SECONDS,
    resource_type: asset.resourceType,
    type: asset.type,
  })

  const file = await fetch(link, { cache: 'no-store' })
  if (!file.ok || !file.body) {
    logCmsError('servePrivateMedia', new Error(`Cloudinary answered ${file.status}`), { filename })
    return Response.json({ error: 'This file could not be opened.' }, { status: 502 })
  }

  const inlineType = INLINE_TYPES[asset.format]

  return new Response(file.body, {
    headers: {
      'Cache-Control': 'private, no-store',
      'Content-Disposition': `${inlineType ? 'inline' : 'attachment'}; filename="${filename}"`,
      'Content-Type': inlineType ?? 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
    },
  })
}
