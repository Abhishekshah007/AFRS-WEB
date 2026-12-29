import { getSiteUrl } from '@/lib/seo/site'
import { isPrivateFilename } from '@/storage/cloudinary/shared'

type StoredFile = { id: string | number; url?: string | null; filename?: string | null }

/**
 * Link for emails, Excel, CSV and Word exports. Private files point at their admin page: a
 * signed-out reader gets the login screen, where the file address itself would only say
 * "forbidden" (and Excel would refuse to open it).
 */
export function staffFileLink(file: StoredFile): string | null {
  if (isPrivateFilename(file.filename)) return `${getSiteUrl()}/admin/collections/media/${file.id}`
  return file.url ?? null
}

/** Private files have random names, which mean nothing to a reader. */
export function staffFileLabel(file: StoredFile): string | null {
  if (!file.filename) return null
  if (!isPrivateFilename(file.filename)) return file.filename
  const extension = file.filename.split('.').pop()?.toUpperCase()
  return `Open uploaded file #${file.id}${extension ? ` (${extension})` : ''}`
}
