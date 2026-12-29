import type { Adapter } from '@payloadcms/plugin-cloud-storage/types'
import type { UploadApiResponse } from 'cloudinary'
import { Readable } from 'stream'

import { getSiteUrl } from '@/lib/seo/site'

import { getCloudinaryClient } from './client'
import {
  buildCloudinaryDeliveryUrl,
  isPrivateFilename,
  resolveCloudinaryAsset,
  type CloudinaryAsset,
} from './shared'

/** Cloudinary rejects with plain objects; turn them into real errors so they can be logged. */
function toError(error: unknown): Error {
  if (error instanceof Error) return error
  const message = (error as { message?: unknown } | null)?.message
  return new Error(`Cloudinary: ${typeof message === 'string' ? message : 'request failed'}`)
}

function uploadBuffer(buffer: Buffer, asset: CloudinaryAsset): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const uploadStream = getCloudinaryClient().uploader.upload_stream(
      {
        invalidate: true,
        overwrite: false,
        public_id: asset.publicId,
        resource_type: asset.resourceType,
        type: asset.type,
        unique_filename: false,
      },
      (error, result) => {
        if (error) {
          reject(toError(error))
          return
        }

        if (!result) {
          reject(new Error(`Cloudinary upload did not return a result for ${asset.publicId}.`))
          return
        }

        resolve(result)
      },
    )

    Readable.from(buffer).pipe(uploadStream)
  })
}

export const cloudinaryStorageAdapter: Adapter = ({ prefix }) => ({
  name: 'cloudinary',
  generateURL: ({ filename }) =>
    isPrivateFilename(filename)
      ? // Goes through the access check in Payload, then `servePrivateMedia`.
        `${getSiteUrl()}/api/media/file/${encodeURIComponent(filename)}`
      : buildCloudinaryDeliveryUrl(filename, prefix),
  handleDelete: async ({ filename }) => {
    const asset = resolveCloudinaryAsset(filename, prefix)

    await getCloudinaryClient().uploader.destroy(asset.publicId, {
      invalidate: true,
      resource_type: asset.resourceType,
      type: asset.type,
    })
  },
  handleUpload: async ({ file }) => {
    await uploadBuffer(file.buffer, resolveCloudinaryAsset(file.filename, prefix))
  },
  staticHandler: async (_req, { params }) => {
    return Response.redirect(buildCloudinaryDeliveryUrl(params.filename, params.prefix), 302)
  },
})
