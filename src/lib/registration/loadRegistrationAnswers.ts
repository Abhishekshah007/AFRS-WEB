import { staffFileLabel, staffFileLink } from '@/lib/uploads/staffFileLink'
import type { Payload } from 'payload'

import { DEFAULT_REGISTRATION_SECTIONS } from '@/fields/dynamicFormSections'
import type { DynamicFormSection } from '@/lib/forms/dynamicFormTypes'
import {
  buildRegistrationAnswers,
  fileAnswerIds,
  type RegistrationAnswer,
  type RegistrationAnswerFile,
} from '@/lib/registration/registrationAnswers'

export type RegistrationCollection = 'courseRegistrations' | 'eventRegistrations'

type RegistrationLike = {
  id: number | string
  customResponses?: unknown
  event?: unknown
}

const sectionsOrDefault = (sections: unknown): DynamicFormSection[] =>
  Array.isArray(sections) && sections.length
    ? (sections as DynamicFormSection[])
    : DEFAULT_REGISTRATION_SECTIONS

function relationId(value: unknown): string | null {
  if (typeof value === 'number' || typeof value === 'string') return String(value)
  if (value && typeof value === 'object' && 'id' in value) return String((value as { id: unknown }).id)
  return null
}

/**
 * The form each registration was submitted through: the event's own form for event
 * registrations, the shared "Course registration form" for courses. Mirrors what the
 * registration pages render (default form when none is configured).
 */
async function loadForms(
  payload: Payload,
  collection: RegistrationCollection,
  docs: RegistrationLike[],
): Promise<(_registration: RegistrationLike) => DynamicFormSection[]> {
  if (collection === 'courseRegistrations') {
    const form = await payload
      .findGlobal({ slug: 'registrationForm', depth: 0 })
      .catch(() => null)
    const sections = sectionsOrDefault(form?.sections)
    return () => sections
  }

  const byEvent = new Map<string, DynamicFormSection[]>()
  const missing = new Set<string>()
  for (const doc of docs) {
    const id = relationId(doc.event)
    if (!id || byEvent.has(id)) continue
    const populated = doc.event as { registrationSections?: unknown } | null
    if (populated && typeof populated === 'object' && 'registrationSections' in populated) {
      byEvent.set(id, sectionsOrDefault(populated.registrationSections))
    } else {
      missing.add(id)
    }
  }

  if (missing.size) {
    const { docs: events } = await payload
      .find({
        collection: 'events',
        where: { id: { in: [...missing] } },
        depth: 0,
        limit: missing.size,
        pagination: false,
        select: { registrationSections: true },
      })
      .catch(() => ({ docs: [] as Array<{ id: number; registrationSections?: unknown }> }))
    for (const event of events) {
      byEvent.set(String(event.id), sectionsOrDefault(event.registrationSections))
    }
  }

  return (doc) => byEvent.get(relationId(doc.event) ?? '') ?? []
}

async function loadFiles(payload: Payload, ids: string[]): Promise<Map<string, RegistrationAnswerFile>> {
  const files = new Map<string, RegistrationAnswerFile>()
  const numericIds = [...new Set(ids)].filter((id) => /^\d+$/.test(id))
  if (!numericIds.length) return files

  const { docs } = await payload
    .find({
      collection: 'media',
      where: { id: { in: numericIds } },
      depth: 0,
      limit: numericIds.length,
      pagination: false,
      select: { url: true, filename: true },
    })
    .catch(() => ({ docs: [] as Array<{ id: number; url?: string | null; filename?: string | null }> }))

  for (const media of docs) {
    files.set(String(media.id), { url: staffFileLink(media), filename: staffFileLabel(media) })
  }
  return files
}

/** Question → answer rows for each registration, keyed by registration id. */
export async function loadRegistrationAnswers(
  payload: Payload,
  collection: RegistrationCollection,
  docs: RegistrationLike[],
): Promise<Map<string, RegistrationAnswer[]>> {
  const formFor = await loadForms(payload, collection, docs)
  const files = await loadFiles(
    payload,
    docs.flatMap((doc) => fileAnswerIds(doc.customResponses, formFor(doc))),
  )

  return new Map(
    docs.map((doc) => [
      String(doc.id),
      buildRegistrationAnswers({ responses: doc.customResponses, sections: formFor(doc), files }),
    ]),
  )
}
