import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const root = path.resolve('src/app/(frontend)')

describe('missing pages answer 404', () => {
  it('has no loading screen above a page that can be "not found"', () => {
    const pages = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(
      (file) =>
        path.basename(file) === 'page.tsx' &&
        readFileSync(path.join(root, file), 'utf8').includes('notFound()'),
    )
    expect(pages.length).toBeGreaterThan(5)

    const wrong = pages.filter((file) => {
      for (let dir = path.dirname(file); ; dir = path.dirname(dir)) {
        if (existsSync(path.join(root, dir, 'loading.tsx'))) return true
        if (dir === '.') return false
      }
    })
    expect(wrong).toEqual([])
  })
})
