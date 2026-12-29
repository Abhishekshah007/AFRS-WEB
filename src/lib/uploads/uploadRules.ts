/** Shared by the forms (browser) and the server, so both promise the same thing. */
export const MAX_UPLOAD_MB = 10
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024

/** Listing exact image types (not image/*) makes iPhones convert HEIC photos to JPEG. */
export const DEFAULT_UPLOAD_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf'
export const UPLOAD_HINT = `Photo (JPG, PNG) or PDF, max ${MAX_UPLOAD_MB}MB`

/** The CMS default for file questions; treated as "use the standard rule". */
const CMS_DEFAULT_ACCEPT = 'image/*,.pdf'

export function resolveUploadAccept(accept: string | null | undefined): {
  accept: string
  hint: string
} {
  const custom = accept?.trim()
  if (!custom || custom === CMS_DEFAULT_ACCEPT) {
    return { accept: DEFAULT_UPLOAD_ACCEPT, hint: UPLOAD_HINT }
  }
  return { accept: custom, hint: `Accepted: ${custom}, max ${MAX_UPLOAD_MB}MB` }
}
