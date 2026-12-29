import { APIError, type CollectionConfig } from 'payload'

import { isAdmin, isAdminOrEditor, mediaRead } from '../access'
import { ADMIN_GROUPS } from '../config/adminGroups'
import { servePrivateMedia } from '../storage/cloudinary/servePrivateMedia'
import { createPrivateFilename, isPrivateFilename } from '../storage/cloudinary/shared'

/** "winter-internship_02.JPG" → "Winter internship 02". */
export function altFromFilename(filename: string): string {
  const words = filename
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[-_.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Image'
}

export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: 'File',
    plural: 'Media library',
  },
  admin: {
    group: ADMIN_GROUPS.SYSTEM,
    description: 'Photos, logos, and documents used on the website. Upload here, then pick the file in other screens.',
  },
  access: {
    read: mediaRead,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdmin,
  },
  upload: {
    // Single Cloudinary upload per file. imageSizes were removed because they generated
    // 3 extra derivatives per image (thumbnail/card/hero), slowing uploads and cluttering
    // the library when combined with remote storage. The site uses media.url only.
    adminThumbnail: ({ doc }) =>
      typeof doc.url === 'string' && String(doc.mimeType ?? '').startsWith('image/') ? doc.url : '',
    handlers: [servePrivateMedia],
    mimeTypes: [
      'image/*',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
  },
  hooks: {
    beforeOperation: [
      // The name decides where the file is stored (see storage/cloudinary/shared.ts), so
      // private files must be renamed before the upload starts.
      async ({ args, operation, req }) => {
        const file = req.file
        if (!file || (operation !== 'create' && operation !== 'update')) return args

        const data = args.data as { alt?: string | null; isPrivate?: boolean | null } | undefined
        let isPrivate = data?.isPrivate
        if (isPrivate === undefined && 'id' in args && args.id) {
          const existing = await req.payload.findByID({
            collection: 'media',
            id: args.id as number,
            depth: 0,
            select: { isPrivate: true },
            req,
          })
          isPrivate = existing.isPrivate
        }

        if (!isPrivate) {
          if (file.mimetype === 'application/pdf') {
            throw new APIError(
              'PDF files can only be stored as private. Tick "Private (staff only)" first.',
              400,
            )
          }
          return args
        }

        if (!isPrivateFilename(file.name)) {
          if (data && !data.alt?.trim()) data.alt = altFromFilename(file.name)
          req.file = { ...file, name: createPrivateFilename(file.name) }
        }
        return args
      },
    ],
    beforeChange: [
      ({ data, originalDoc }) => {
        if (!data || String(data.alt ?? '').trim()) return data
        const fromDoc = String(originalDoc?.alt ?? '').trim()
        data.alt = fromDoc || altFromFilename(String(data.filename ?? originalDoc?.filename ?? ''))
        return data
      },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      admin: {
        description:
          'Describes the image for screen readers and Google. Filled from the file name when left empty (handy for bulk uploads).',
      },
    },
    { name: 'caption', type: 'text' },
    {
      name: 'isPrivate',
      type: 'checkbox',
      label: 'Private (staff only)',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description:
          'Set automatically for participant uploads (payment proofs, ID documents) and registration exports. Private files open only for signed-in staff. Tick this before uploading; ticking it later does not move a file that is already stored.',
      },
    },
  ],
}
