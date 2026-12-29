import { APIError, createLocalReq, ValidationError } from 'payload'
import type { Payload, File as PayloadFile } from 'payload'

import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from './uploadRules'

type KnownType = { extension: string; mimetype: string }

const DOCX: KnownType = {
  extension: 'docx',
  mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

/** Decides by the file's first bytes; the name and type sent by the browser can be faked. */
function detectType(data: Buffer, name: string): KnownType | null {
  const ascii = (start: number, end: number) => data.toString('latin1', start, end)

  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
    return { extension: 'jpg', mimetype: 'image/jpeg' }
  }
  if (ascii(0, 8) === '\x89PNG\r\n\x1a\n') return { extension: 'png', mimetype: 'image/png' }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') {
    return { extension: 'webp', mimetype: 'image/webp' }
  }
  if (ascii(0, 5) === '%PDF-') return { extension: 'pdf', mimetype: 'application/pdf' }
  // Only reachable when staff allow Word files on a form question.
  if (ascii(0, 4) === 'PK\x03\x04' && /\.docx$/i.test(name)) return DOCX
  return null
}

/** Checks a file sent through a public form. Throws a 400 with a message the visitor can act on. */
export function checkParticipantFile(file: PayloadFile): PayloadFile {
  if (file.data.length > MAX_UPLOAD_BYTES) {
    throw new APIError(`This file is too large. Please upload one under ${MAX_UPLOAD_MB}MB.`, 400)
  }

  const type = detectType(file.data, file.name)
  if (!type) {
    throw new APIError('This file type is not accepted. Please upload a JPG, PNG or PDF.', 400)
  }

  const baseName = file.name.replace(/\.[^.]*$/, '') || 'upload'
  return { ...file, name: `${baseName}.${type.extension}`, mimetype: type.mimetype }
}

/** Stores a participant's file (payment proof, ID document) where only staff can open it. */
export async function createParticipantMedia(payload: Payload, file: PayloadFile, alt: string) {
  const req = await createLocalReq({}, payload)
  req.file = file
  try {
    return await payload.create({
      collection: 'media',
      data: { alt, isPrivate: true },
      file,
      req,
      overrideAccess: true,
    })
  } catch (error) {
    // Payload looks deeper into the file than checkParticipantFile (for example a cut-off PDF).
    if (error instanceof ValidationError) {
      throw new APIError(
        'This file seems to be damaged and could not be opened. Please upload a new copy.',
        400,
      )
    }
    throw error
  }
}
