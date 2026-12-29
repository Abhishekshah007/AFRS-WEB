import { describe, expect, it, vi } from 'vitest'

import { Media } from '@/collections/Media'
import { checkParticipantFile } from '@/lib/uploads/participantUpload'
import { staffFileLabel, staffFileLink } from '@/lib/uploads/staffFileLink'
import { resolveUploadAccept } from '@/lib/uploads/uploadRules'
import { servePrivateMedia } from '@/storage/cloudinary/servePrivateMedia'
import {
  createPrivateFilename,
  isPrivateFilename,
  resolveCloudinaryAsset,
} from '@/storage/cloudinary/shared'

const file = (name: string, bytes: Buffer, mimetype = 'application/octet-stream') => ({
  name,
  data: bytes,
  mimetype,
  size: bytes.length,
})
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0])
const PDF = Buffer.from('%PDF-1.7\n')

describe('files sent through public forms', () => {
  it('accepts photos and PDFs by their content, not their name', () => {
    expect(checkParticipantFile(file('proof.exe', JPG))).toMatchObject({
      name: 'proof.jpg',
      mimetype: 'image/jpeg',
    })
    expect(checkParticipantFile(file('receipt.pdf', PDF)).mimetype).toBe('application/pdf')
  })

  it('rejects scripts and SVG disguised as images', () => {
    for (const text of ['<svg onload="x()"/>', '<html>', 'PK\x03\x04']) {
      expect(() => checkParticipantFile(file('photo.png', Buffer.from(text), 'image/png'))).toThrow(
        /not accepted/,
      )
    }
  })

  it('rejects files over 10MB', () => {
    const big = Buffer.concat([JPG, Buffer.alloc(10 * 1024 * 1024)])
    expect(() => checkParticipantFile(file('big.jpg', big))).toThrow(/too large/)
  })

  it('replaces the old CMS default, but keeps a custom rule', () => {
    expect(resolveUploadAccept('image/*,.pdf').accept).toContain('application/pdf')
    expect(resolveUploadAccept('.docx').accept).toBe('.docx')
  })
})

describe('private file storage', () => {
  it('uses random names and login-only storage', () => {
    const name = createPrivateFilename('Student Name Aadhaar.JPG')
    expect(isPrivateFilename(name)).toBe(true)
    expect(name).not.toMatch(/student|aadhaar/i)
    expect(resolveCloudinaryAsset(name)).toMatchObject({ type: 'authenticated', format: 'jpg' })
    expect(resolveCloudinaryAsset('banner.jpg').type).toBe('upload')
    expect(resolveCloudinaryAsset('private-lab.jpg').type).toBe('upload')
  })

  it('stores Word files as raw files (Cloudinary refuses them as images)', () => {
    expect(resolveCloudinaryAsset(createPrivateFilename('export.docx'))).toMatchObject({
      resourceType: 'raw',
      publicId: expect.stringMatching(/\.docx$/),
    })
  })

  it('leaves public files to the normal handling', () => {
    expect(servePrivateMedia({} as never, { params: { filename: 'banner.jpg' } })).toBeUndefined()
  })

  it('links staff to the admin page instead of the file address', () => {
    const filename = createPrivateFilename('a.pdf')
    expect(staffFileLink({ id: 7, filename, url: 'x' })).toMatch(/\/admin\/collections\/media\/7$/)
    expect(staffFileLabel({ id: 7, filename })).toBe('Open uploaded file #7 (PDF)')
    expect(staffFileLink({ id: 8, filename: 'old.jpg', url: 'https://x/old.jpg' })).toBe(
      'https://x/old.jpg',
    )
  })
})

describe('media library upload', () => {
  const hook = Media.hooks!.beforeOperation![0]
  const run = async (data: Record<string, unknown>, upload: ReturnType<typeof file>) => {
    const req = { file: upload, payload: { findByID: vi.fn() } }
    await hook({ args: { data }, operation: 'create', req } as never)
    return { data, name: req.file.name }
  }

  it('renames private files only', async () => {
    const hidden = await run({ isPrivate: true }, file('Ravi ID.jpg', JPG, 'image/jpeg'))
    expect(isPrivateFilename(hidden.name)).toBe(true)
    expect(hidden.data.alt).toBe('Ravi ID')
    expect((await run({}, file('banner.jpg', JPG, 'image/jpeg'))).name).toBe('banner.jpg')
  })

  it('explains that a public PDF is not possible', async () => {
    await expect(run({}, file('a.pdf', PDF, 'application/pdf'))).rejects.toThrow(/private/)
  })
})
