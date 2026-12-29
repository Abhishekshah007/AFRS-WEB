import 'dotenv/config'

import { getPayload } from 'payload'

import { getCloudinaryClient } from '../src/storage/cloudinary/client'
import {
  createPrivateFilename,
  isPrivateFilename,
  resolveCloudinaryAsset,
} from '../src/storage/cloudinary/shared'

/**
 * Moves older private files to the current private storage. Without flags it only counts them.
 *
 * Run it on the live server only. A copy of the live database on a PC points at the SAME
 * Cloudinary files, so moving them from there would break the live site's records.
 *
 *   pnpm secure:private-files                          count only
 *   pnpm secure:private-files --live-server --limit=1  move one file, then check it in admin
 *   pnpm secure:private-files --live-server            move the rest (safe to repeat)
 */
const apply = process.argv.includes('--live-server')
const limit = Number(process.argv.find((arg) => arg.startsWith('--limit='))?.split('=')[1]) || Infinity

async function main() {
  const { default: config } = await import('../src/payload.config')
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'media',
    where: { isPrivate: { equals: true } },
    depth: 0,
    pagination: false,
    select: { filename: true },
  })
  const waiting = docs.filter((doc) => doc.filename && !isPrivateFilename(doc.filename))
  console.log(`${waiting.length} of ${docs.length} private files still need moving.`)
  if (!apply) return console.log('Nothing was changed.')

  const { uploader } = getCloudinaryClient()
  let moved = 0
  let failed = 0
  for (const doc of waiting.slice(0, limit)) {
    const filename = createPrivateFilename(doc.filename!)
    const from = resolveCloudinaryAsset(doc.filename!)
    const to = resolveCloudinaryAsset(filename)
    try {
      await uploader.rename(from.publicId, to.publicId, {
        invalidate: true,
        overwrite: false,
        resource_type: from.resourceType,
        to_type: to.type,
        type: from.type,
      })
      try {
        // Straight to the database: a normal update would run the file-replacement hooks.
        await payload.db.updateOne({ collection: 'media', id: doc.id, data: { filename } })
      } catch (error) {
        // Never leave a record pointing at a file that is no longer there.
        await uploader.rename(to.publicId, from.publicId, {
          resource_type: from.resourceType,
          to_type: from.type,
          type: to.type,
        })
        throw error
      }
      moved += 1
    } catch (error) {
      failed += 1
      const message = (error as { message?: string })?.message ?? 'unknown error'
      console.error(`Media ${doc.id}: not moved (${message})`)
    }
  }
  console.log(`Moved ${moved}, failed ${failed}.`)
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error)
    process.exit(1)
  },
)
