// Any setup scripts you might need go here

import { config } from 'dotenv'
import { vi } from 'vitest'

// Next's data cache only exists inside a Next.js server. In tests, cached CMS queries
// (cachedQuery / withSiteCache) simply call through to the query.
vi.mock('next/cache', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/cache')>()),
  unstable_cache: <T extends (..._args: never[]) => unknown>(fn: T) => fn,
}))

// Load env files; earlier files win. `.env` supplies secrets, but NEVER the database:
// tests only ever use a local throwaway database (see below).
config({ path: ['.env.test.local', '.env.local', '.env'], quiet: true })

/**
 * Database for tests: TEST_DATABASE_URL (from .env.test.local), or DATABASE_URL when it
 * already points at localhost (CI). A remote database (the live Neon DB) is never used —
 * database tests are skipped instead, because running Payload there keeps the production
 * compute awake and, with schema push, can change the live schema.
 */
const candidate =
  process.env.TEST_DATABASE_URL || process.env.LOCAL_TEST_DATABASE_URL || process.env.DATABASE_URL || ''

function isLocalDatabase(url: string): boolean {
  if (url.includes('YOUR_PASSWORD')) return false
  try {
    return ['localhost', '127.0.0.1', '[::1]', '::1'].includes(new URL(url).hostname)
  } catch {
    return false
  }
}

if (isLocalDatabase(candidate)) {
  process.env.DATABASE_URL = candidate
  process.env.TEST_DB_AVAILABLE = 'true'
  // Throwaway database: let Payload create/update the tables.
  process.env.PAYLOAD_DB_PUSH ??= 'true'
} else {
  process.env.DATABASE_URL = 'postgresql://no-test-database.invalid:5432/none'
  process.env.TEST_DB_AVAILABLE = ''
  process.env.PAYLOAD_DB_PUSH = ''
}
