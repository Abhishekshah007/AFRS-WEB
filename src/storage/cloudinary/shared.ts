import path from 'path'

export const CLOUDINARY_MEDIA_PREFIX = process.env.CLOUDINARY_MEDIA_PREFIX || 'afrs/payload/media'

/**
 * Private files are recognised by name: storage only ever receives the filename, and a name
 * never changes, so a file stays reachable even if staff later untick "Private".
 */
const PRIVATE_FILENAME_PREFIX = 'private-'
const PRIVATE_FILENAME =
  /^private-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\.[a-z0-9]+)?$/i

/** Cloudinary's image API rejects these; they must be stored as "raw" files. */
const RAW_EXTENSIONS = new Set(['.docx'])

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET,
  )
}

export function getCloudinaryCloudName(): string {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME

  if (!cloudName) {
    throw new Error('CLOUDINARY_CLOUD_NAME is required for Cloudinary media storage.')
  }

  return cloudName
}

export function isPrivateFilename(filename: string | null | undefined): boolean {
  return Boolean(filename && PRIVATE_FILENAME.test(filename))
}

/** Unguessable name; the original (often a person's name) is not kept in the address. */
export function createPrivateFilename(originalName: string): string {
  const extension = path.posix.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, '')
  return `${PRIVATE_FILENAME_PREFIX}${crypto.randomUUID()}${extension}`
}

export function buildCloudinaryPublicId(
  filename: string,
  prefix = CLOUDINARY_MEDIA_PREFIX,
): string {
  const parsed = path.posix.parse(filename.replace(/\\/g, '/'))
  const safeName = parsed.name.replace(/[^a-zA-Z0-9/_-]+/g, '-').replace(/-+/g, '-')

  return path.posix.join(prefix, safeName)
}

export type CloudinaryAsset = {
  publicId: string
  /** Without the dot. Empty for raw files, whose extension is part of the public id. */
  format: string
  resourceType: 'image' | 'raw'
  /** "authenticated" files have no working public link. */
  type: 'upload' | 'authenticated'
}

/** Where a file lives in Cloudinary. The single source of truth for upload, delete and download. */
export function resolveCloudinaryAsset(
  filename: string,
  prefix = CLOUDINARY_MEDIA_PREFIX,
): CloudinaryAsset {
  const extension = path.posix.extname(filename).toLowerCase()
  const isRaw = RAW_EXTENSIONS.has(extension)
  const publicId = buildCloudinaryPublicId(filename, prefix)

  return {
    publicId: isRaw ? `${publicId}${extension}` : publicId,
    format: isRaw ? '' : extension.slice(1),
    resourceType: isRaw ? 'raw' : 'image',
    type: isPrivateFilename(filename) ? 'authenticated' : 'upload',
  }
}

export function buildCloudinaryDeliveryUrl(
  filename: string,
  prefix = CLOUDINARY_MEDIA_PREFIX,
): string {
  const { publicId, resourceType } = resolveCloudinaryAsset(filename, prefix)
  const extension = resourceType === 'raw' ? '' : path.posix.extname(filename)

  return `https://res.cloudinary.com/${getCloudinaryCloudName()}/${resourceType}/upload/${publicId}${extension}`
}

export function isCloudinaryUrl(value: string | null | undefined): boolean {
  return Boolean(value?.startsWith('https://res.cloudinary.com/'))
}
