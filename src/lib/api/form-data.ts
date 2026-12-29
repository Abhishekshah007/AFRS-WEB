import type { File as PayloadFile } from 'payload'

import { checkParticipantFile } from '@/lib/uploads/participantUpload'

export function getFormValue(formData: FormData, fieldName: string, defaultValue = ''): string {
  const raw = formData.get(fieldName)
  return typeof raw === 'string' ? raw.trim() : defaultValue
}

/** Reads and checks an uploaded file; throws a 400 when its type or size is not allowed. */
export async function readUploadFile(formData: FormData, fieldName: string): Promise<PayloadFile | undefined> {
  const file = formData.get(fieldName)
  if (!(file instanceof File) || file.size === 0) return undefined

  const buffer = Buffer.from(await file.arrayBuffer())
  return checkParticipantFile({
    name: file.name,
    mimetype: file.type || 'application/octet-stream',
    size: file.size,
    data: buffer,
  })
}
