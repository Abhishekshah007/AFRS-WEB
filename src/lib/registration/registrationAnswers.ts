import { COUNTRY_CODE_SUFFIX, countryCodeKey } from '@/data/countryCodes'
import type { DynamicFormSection } from '@/lib/forms/dynamicFormTypes'
import { otherFieldKey } from '@/lib/forms/dynamicFormTypes'
import { isOtherSelectValue } from '@/lib/forms/studyJobStatusOptions'
import { normalizeDynamicSections } from '@/lib/registration/normalizeDynamicSections'

/**
 * Registration forms are built in the CMS, so participants' answers are stored as
 * `customResponses: { <fieldName>: value }`. These helpers turn that raw map into
 * "question → answer" rows (using the form's own labels) for the admin view, Excel/CSV
 * exports and notification emails.
 */

export type RegistrationAnswerFile = { url?: string | null; filename?: string | null }

export type RegistrationAnswer = {
  /** Stored response key (the form field's name). */
  key: string
  /** Question label as shown on the form. */
  label: string
  /** Form section the question belongs to; "Other answers" for questions no longer on the form. */
  section: string
  /** Readable answer ('' when unanswered). Phone numbers include the country code. */
  value: string
  fieldType: string
  /** Uploaded file, for file questions. */
  file?: RegistrationAnswerFile
}

const OTHER_SUFFIX = otherFieldKey('')
const LEFTOVER_SECTION = 'Other answers'

/** "choseYouPreferSlot" / "email-id" → "Chose you prefer slot" / "Email id". */
export function humanizeAnswerKey(key: string): string {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .trim()
    .toLowerCase()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : key
}

export function readResponses(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const responses: Record<string, string> = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (value === null || value === undefined) continue
    responses[key] = typeof value === 'object' ? JSON.stringify(value) : String(value)
  }
  return responses
}

const isHelperKey = (key: string) => key.endsWith(COUNTRY_CODE_SUFFIX) || key.endsWith(OTHER_SUFFIX)

function formatValue(
  key: string,
  fieldType: string,
  responses: Record<string, string>,
): string {
  const value = responses[key]?.trim() ?? ''
  if (!value) return ''

  const dial = responses[countryCodeKey(key)]?.trim()
  if (dial && (fieldType === 'tel' || fieldType === 'unknown') && !value.startsWith('+')) {
    return `${dial} ${value}`
  }

  const other = responses[otherFieldKey(key)]?.trim()
  if (other && isOtherSelectValue(value)) return `${value}: ${other}`

  return value
}

/** Media ids stored by file questions, so callers can load the files in one query. */
export function fileAnswerIds(raw: unknown, sections?: DynamicFormSection[] | null): string[] {
  const responses = readResponses(raw)
  return normalizeDynamicSections(sections)
    .flatMap((section) => section.fields ?? [])
    .filter((field) => field.fieldType === 'file')
    .map((field) => responses[field.name]?.trim())
    .filter((id): id is string => Boolean(id))
}

export function buildRegistrationAnswers({
  responses: raw,
  sections,
  files,
}: {
  responses: unknown
  sections?: DynamicFormSection[] | null
  files?: Map<string, RegistrationAnswerFile>
}): RegistrationAnswer[] {
  const responses = readResponses(raw)
  const answers: RegistrationAnswer[] = []
  const used = new Set<string>()

  for (const section of normalizeDynamicSections(sections)) {
    for (const field of section.fields ?? []) {
      if (used.has(field.name)) continue
      used.add(field.name)

      const fieldType = field.fieldType || 'text'
      const answer: RegistrationAnswer = {
        key: field.name,
        label: field.label,
        section: section.title,
        value: formatValue(field.name, fieldType, responses),
        fieldType,
      }

      if (fieldType === 'file' && answer.value) {
        const file = files?.get(answer.value)
        answer.file = file ?? undefined
        answer.value = file?.filename || `Uploaded file #${answer.value}`
      }

      answers.push(answer)
    }
  }

  // Answers to questions that were removed from the form later (or a form we could not load).
  for (const key of Object.keys(responses)) {
    if (used.has(key) || isHelperKey(key)) continue
    const value = formatValue(key, 'unknown', responses)
    if (!value) continue
    answers.push({
      key,
      label: humanizeAnswerKey(key),
      section: LEFTOVER_SECTION,
      value,
      fieldType: 'unknown',
    })
  }

  return answers
}

/** `{ "Question label": "answer" }` for emails and Word exports (answered questions only). */
export function answersToLabelledMap(answers: RegistrationAnswer[]): Record<string, string> {
  const map: Record<string, string> = {}
  for (const answer of answers) {
    if (!answer.value) continue
    let label = answer.label
    let n = 2
    while (label in map) label = `${answer.label} (${n++})`
    map[label] = answer.file?.url ? `${answer.value} — ${answer.file.url}` : answer.value
  }
  return map
}

export type AnswerColumn = { id: string; label: string }

const columnId = (label: string) => label.trim().toLowerCase().replace(/\s+/g, ' ')

/**
 * One spreadsheet column per question, in form order. Questions with the same label
 * (e.g. the same default form used by several events) share a column.
 */
export function answerColumns(answerSets: RegistrationAnswer[][]): AnswerColumn[] {
  const columns = new Map<string, AnswerColumn>()
  for (const answers of answerSets) {
    for (const answer of answers) {
      const id = columnId(answer.label)
      if (!columns.has(id)) columns.set(id, { id, label: answer.label })
    }
  }
  return [...columns.values()]
}

export function answerForColumn(
  answers: RegistrationAnswer[] | undefined,
  column: AnswerColumn,
): RegistrationAnswer | undefined {
  return answers?.find((answer) => columnId(answer.label) === column.id && answer.value)
}
