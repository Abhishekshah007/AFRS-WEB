/**
 * Adds the collaboration partner logos in scripts/data/partner-logos to the CMS
 * (Content → Partner logos). Only adds: a partner whose name already exists is skipped,
 * and nothing is changed or deleted, so it is safe to run again.
 *
 *   pnpm import:partner-logos --dry-run
 *   pnpm import:partner-logos
 *
 * It runs outside the website, so the cached home page shows the logos after the next deploy.
 */
import './lib/loadLocalEnvFirst'

import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getPayload } from 'payload'

import config from '../src/payload.config'

const dryRun = process.argv.includes('--dry-run')
const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'partner-logos')

async function run(): Promise<void> {
  const partners = JSON.parse(await readFile(path.join(folder, 'partners.json'), 'utf8')) as {
    file: string
    name: string
  }[]
  console.log(`Database host: ${new URL(process.env.DATABASE_URL ?? '').hostname}`)
  const payload = await getPayload({ config })
  const existing = await payload.find({ collection: 'partnersLogo', limit: 500, depth: 0 })
  const names = new Set(existing.docs.map((doc) => doc.name.trim().toLowerCase()))
  let order = Math.max(0, ...existing.docs.map((doc) => doc.order ?? 0))
  let created = 0

  for (const { file, name } of partners) {
    if (names.has(name.toLowerCase())) {
      console.log(`Skipped (already there): ${name}`)
      continue
    }
    order += 1
    if (dryRun) {
      console.log(`Would add: ${name}`)
      continue
    }
    const data = await readFile(path.join(folder, file))
    const media = await payload.create({
      collection: 'media',
      data: { alt: `${name} logo` },
      file: { data, mimetype: 'image/png', name: file, size: data.length },
    })
    await payload.create({
      collection: 'partnersLogo',
      data: { name, logo: media.id, published: true, order },
    })
    created += 1
    console.log(`Added: ${name}`)
  }
  console.log(`Done. ${created} added, ${existing.docs.length} were already there.`)
}

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
