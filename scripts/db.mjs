#!/usr/bin/env node
/**
 * Local database helper — keeps development and tests off the live Neon database.
 *
 *   pnpm db:create      Create the local dev + test databases (from .env.local / .env.test.local).
 *   pnpm db:pull        Copy the production database (.env) into the local dev database.
 *   pnpm db:pull <file> Restore an existing dump file instead of contacting production.
 *   pnpm migrate:prod   Run Payload migrations against production (.env), after confirmation.
 *
 * Production = DATABASE_URL in `.env`. Local dev = DATABASE_URL in `.env.local`.
 * Tests = TEST_DATABASE_URL in `.env.test.local`. PostgreSQL tools (psql, pg_dump,
 * pg_restore) come from PG_BIN in `.env.local`, or from PATH.
 */
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import readline from 'node:readline/promises'

import dotenv from 'dotenv'

const root = process.cwd()

function readEnvFile(name) {
  const file = path.join(root, name)
  return fs.existsSync(file) ? dotenv.parse(fs.readFileSync(file)) : {}
}

const prodEnv = readEnvFile('.env')
const localEnv = readEnvFile('.env.local')
const testEnv = readEnvFile('.env.test.local')

class CliError extends Error {}

/** Throws (never exits) so `finally` blocks still run — e.g. deleting a production dump. */
function fail(message) {
  throw new CliError(message)
}

function parseUrl(value, label) {
  if (!value) fail(`${label} is not set.`)
  if (value.includes('YOUR_PASSWORD')) {
    fail(`${label} still contains YOUR_PASSWORD — put your local PostgreSQL password in it.`)
  }
  try {
    return new URL(value)
  } catch {
    fail(`${label} is not a valid postgres:// URL.`)
  }
}

const isLocalHost = (url) => ['localhost', '127.0.0.1', '[::1]', '::1'].includes(url.hostname)

function requireLocal(url, label) {
  if (!isLocalHost(url)) fail(`${label} must point at localhost (got ${url.hostname}). Refusing to touch it.`)
  return url
}

/**
 * Migrations and pg_dump need a direct connection, so use the direct host even when `.env`
 * holds Neon's pooled one ("ep-…-pooler.…neon.tech").
 */
function directUrl(url) {
  const copy = new URL(url.toString())
  if (copy.hostname.endsWith('.neon.tech')) copy.hostname = copy.hostname.replace('-pooler.', '.')
  return copy
}

/**
 * Production carries a per-column option ("pg_attver") that standard PostgreSQL rejects.
 * It is not part of our schema; drop those statements from the table definitions.
 */
function stripUnsupportedColumnOptions(sqlText) {
  return sqlText.replace(/^ALTER TABLE ONLY \S+ ALTER COLUMN \S+ SET \(pg_attver=\d+\);\r?\n/gm, '')
}

const databaseName = (url) => decodeURIComponent(url.pathname.replace(/^\//, ''))

/** Same server and login, different database (e.g. the maintenance "postgres" DB). */
function withDatabase(url, name) {
  const copy = new URL(url.toString())
  copy.pathname = `/${name}`
  return copy
}

function tool(name) {
  const bin = localEnv.PG_BIN || process.env.PG_BIN
  const exe = process.platform === 'win32' ? `${name}.exe` : name
  if (bin) {
    const full = path.join(bin, exe)
    if (!fs.existsSync(full)) fail(`${exe} not found in PG_BIN (${bin}).`)
    return full
  }
  return name
}

function run(name, args, { quiet = false } = {}) {
  const result = spawnSync(tool(name), args, { stdio: quiet ? 'pipe' : 'inherit', encoding: 'utf8' })
  if (result.error) fail(`Could not run ${name}: ${result.error.message}. Set PG_BIN in .env.local.`)
  return result
}

function psql(url, sqlText, { quiet = true } = {}) {
  const result = run('psql', ['--no-psqlrc', '-v', 'ON_ERROR_STOP=1', '-tA', '-d', url.toString(), '-c', sqlText], { quiet })
  if (result.status !== 0) fail(`psql failed:\n${result.stderr || ''}`)
  return (result.stdout || '').trim()
}

const quoteIdent = (name) => `"${name.replace(/"/g, '""')}"`

function ensureDatabase(url) {
  const name = databaseName(url)
  const admin = withDatabase(url, 'postgres')
  const exists = psql(admin, `SELECT 1 FROM pg_database WHERE datname = '${name.replace(/'/g, "''")}'`)
  if (exists === '1') {
    console.log(`✓ ${name} already exists`)
  } else {
    psql(admin, `CREATE DATABASE ${quoteIdent(name)}`)
    console.log(`✓ created ${name}`)
  }
}

async function confirm(question, expected) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  const answer = (await rl.question(question)).trim()
  rl.close()
  return answer === expected
}

async function create() {
  const dev = requireLocal(parseUrl(localEnv.DATABASE_URL, 'DATABASE_URL in .env.local'), '.env.local DATABASE_URL')
  ensureDatabase(dev)
  const testValue = testEnv.TEST_DATABASE_URL
  if (testValue) ensureDatabase(requireLocal(parseUrl(testValue, 'TEST_DATABASE_URL in .env.test.local'), 'TEST_DATABASE_URL'))
  console.log('\nNext: `pnpm db:pull` to copy production data in (recommended), or start empty with')
  console.log('`PAYLOAD_DB_PUSH=true pnpm dev` once so Payload creates the tables.')
}

/**
 * Restore into a new database and swap it in only when everything succeeded, so a failed
 * restore never leaves the local database empty.
 */
function restore(dump, dev) {
  const name = databaseName(dev)
  const admin = withDatabase(dev, 'postgres')
  const incoming = withDatabase(dev, `${name}_incoming`)
  const incomingName = databaseName(incoming)
  const schemaFile = `${dump}.schema.sql`

  psql(admin, `DROP DATABASE IF EXISTS ${quoteIdent(incomingName)} WITH (FORCE)`)
  psql(admin, `CREATE DATABASE ${quoteIdent(incomingName)} ENCODING 'UTF8' TEMPLATE template0`)
  try {
    // Table definitions as SQL (so they can be cleaned), then data and indexes as they are.
    const common = ['--no-owner', '--no-acl']
    const schema = run('pg_restore', [...common, '--section=pre-data', '--file', schemaFile, dump])
    if (schema.status !== 0) fail('pg_restore could not read the dump (see above).')
    const cleaned = stripUnsupportedColumnOptions(fs.readFileSync(schemaFile, 'utf8'))
    // template0 already has the "public" schema.
    fs.writeFileSync(schemaFile, cleaned.replace(/^CREATE SCHEMA public;$/m, ''))

    const tables = run(
      'psql',
      ['--no-psqlrc', '-q', '-v', 'ON_ERROR_STOP=1', '-d', incoming.toString(), '-f', schemaFile],
      { quiet: true },
    )
    if (tables.status !== 0) fail(`Creating the tables failed:\n${tables.stderr || ''}`)

    for (const section of ['data', 'post-data']) {
      const result = run('pg_restore', [
        ...common, '--exit-on-error', `--section=${section}`, '--dbname', incoming.toString(), dump,
      ])
      if (result.status !== 0) fail(`pg_restore failed on ${section} (see above).`)
    }

    psql(admin, `DROP DATABASE IF EXISTS ${quoteIdent(name)} WITH (FORCE)`)
    psql(admin, `ALTER DATABASE ${quoteIdent(incomingName)} RENAME TO ${quoteIdent(name)}`)
  } finally {
    fs.rmSync(schemaFile, { force: true })
    spawnSync(tool('psql'), ['--no-psqlrc', '-q', '-d', admin.toString(), '-c',
      `DROP DATABASE IF EXISTS ${quoteIdent(incomingName)} WITH (FORCE)`], { stdio: 'ignore' })
  }
  const count = psql(dev, "SELECT count(*) FROM pg_tables WHERE schemaname = 'public'")
  console.log(`\n✓ Local ${name} now matches the dump (${count} tables). Run \`pnpm dev\`.`)
}

async function pull() {
  const dev = requireLocal(parseUrl(localEnv.DATABASE_URL, 'DATABASE_URL in .env.local'), '.env.local DATABASE_URL')

  // `pnpm db:pull <file.dump>` restores an existing dump without contacting production.
  const existing = process.argv[3]
  if (existing) {
    if (!fs.existsSync(existing)) fail(`${existing} does not exist.`)
    console.log(`Restore ${existing}\n  → local ${databaseName(dev)}  (its current contents will be REPLACED)`)
    if (!(await confirm('Type "copy" to continue: ', 'copy'))) fail('Cancelled.')
    return restore(existing, dev)
  }

  const prod = directUrl(parseUrl(prodEnv.DATABASE_URL, 'DATABASE_URL in .env'))
  if (isLocalHost(prod)) fail('.env DATABASE_URL is local — expected the production database.')

  console.log(`Copy production (${prod.hostname}/${databaseName(prod)})`)
  console.log(`  → local ${databaseName(dev)}  (its current contents will be REPLACED)`)
  console.log('The copy includes registrations and other personal data — keep it on this machine.')
  if (!(await confirm('Type "copy" to continue: ', 'copy'))) fail('Cancelled.')

  const dump = path.join(os.tmpdir(), `afrs-prod-${Date.now()}.dump`)
  try {
    console.log('\nDumping production… (wakes the Neon compute for a few minutes)')
    const dumped = run('pg_dump', ['--format=custom', '--no-owner', '--no-acl', '--file', dump, prod.toString()])
    if (dumped.status !== 0) fail('pg_dump failed (see above). If the server is newer than your tools, update PostgreSQL.')
    console.log('Restoring into the local database…')
    restore(dump, dev)
  } finally {
    // Contains personal data; never leave it behind.
    fs.rmSync(dump, { force: true })
  }
}

async function migrateProd() {
  const prod = directUrl(parseUrl(prodEnv.DATABASE_URL, 'DATABASE_URL in .env'))
  if (isLocalHost(prod)) fail('.env DATABASE_URL is local — expected the production database.')
  console.log(`Run Payload migrations on PRODUCTION: ${prod.hostname}/${databaseName(prod)}`)
  if (!(await confirm('Type "migrate" to continue: ', 'migrate'))) fail('Cancelled.')

  // Already-set variables win over .env.local (Next/Payload env loading never overrides them).
  const env = { ...process.env, DATABASE_URL: prod.toString(), NODE_ENV: 'production' }
  delete env.PAYLOAD_DB_PUSH
  const child = spawn('pnpm', ['payload', 'migrate'], { stdio: 'inherit', env, shell: process.platform === 'win32' })
  child.on('exit', (code) => process.exit(code ?? 1))
}

const commands = { create, pull, 'migrate-prod': migrateProd }
const command =
  commands[process.argv[2]] ??
  (() => fail(`Usage: node scripts/db.mjs <${Object.keys(commands).join('|')}>`))
try {
  await command()
} catch (error) {
  console.error(`\n✖ ${error instanceof CliError ? error.message : error.stack}\n`)
  process.exitCode = 1
}
