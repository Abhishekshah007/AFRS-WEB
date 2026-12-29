import ExcelJS from 'exceljs'

import {
  answerColumns,
  answerForColumn,
  buildRegistrationAnswers,
  type RegistrationAnswer,
} from '@/lib/registration/registrationAnswers'
import { staffFileLabel, staffFileLink } from '@/lib/uploads/staffFileLink'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function labelForField(field: string): string {
  if (field === 'id') return 'Registration ID'
  if (field === 'createdAt') return 'Registered At'
  return field
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, (character) => character.toUpperCase())
}

function cellValue(value: unknown): ExcelJS.CellValue {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value
  }
  if (value instanceof Date) return value
  return JSON.stringify(value)
}

function paymentProofValue(value: unknown): ExcelJS.CellValue {
  if (!isRecord(value)) return typeof value === 'number' ? `Media ID ${value}` : ''

  const file = {
    id: String(value.id ?? ''),
    url: typeof value.url === 'string' ? value.url : null,
    filename: typeof value.filename === 'string' ? value.filename : null,
  }
  const url = staffFileLink(file)
  const label = staffFileLabel(file)
  if (!url || !/^https?:\/\//i.test(url)) return label ?? ''

  return {
    text: label ?? 'Open payment proof',
    hyperlink: url,
    tooltip: 'Open the uploaded payment proof',
  }
}

function answerCellValue(answer: RegistrationAnswer | undefined): ExcelJS.CellValue {
  if (!answer) return ''
  const url = answer.file?.url
  if (url && /^https?:\/\//i.test(url)) {
    return { text: answer.value, hyperlink: url, tooltip: 'Open the uploaded file' }
  }
  return answer.value
}

/** Participant details shown before the form questions. */
const HEAD_FIELDS = [
  'id',
  'createdAt',
  'fullName',
  'email',
  'countryCode',
  'mobileNumber',
  'organization',
  'designation',
  'eventTitle',
  'eventSlug',
]

/** Fee and payment details shown after the form questions. */
const TAIL_FIELDS = [
  'registrationCategoryName',
  'registrationCategoryPrice',
  'currency',
  'participantRegion',
  'areaOfInterest',
  'includeKit',
  'kitPrice',
  'totalAmount',
  'paymentMode',
  'paymentMethod',
  'paymentStatus',
  'registrationStatus',
  'transactionId',
  'transactionDate',
  'transactionTime',
  'paymentReference',
  'agreedToTerms',
  'idProofFileName',
  'idProofFileSize',
]

const HIDDEN_FIELDS = new Set([
  'event',
  'transactionProof',
  'updatedAt',
  'createdAt',
  // Shown as one labelled column per question instead of a raw JSON blob.
  'customResponses',
  'exportDocument',
  'notifyParticipant',
  'statusNote',
])

const ANSWER_PREFIX = '__answer_'

/**
 * @param answersById Question → answer rows per registration (from `loadRegistrationAnswers`),
 *   so each form question gets its own column headed by its label. Without it the stored
 *   answer keys are turned into headings.
 */
export async function buildRegistrationsXlsx(
  docs: unknown[],
  answersById?: Map<string, RegistrationAnswer[]>,
): Promise<Uint8Array> {
  const records = docs.map((doc) => {
    if (!isRecord(doc)) throw new TypeError('Registration export received an invalid document.')
    return doc
  })

  const docAnswers = records.map(
    (doc) =>
      answersById?.get(String(doc.id)) ?? buildRegistrationAnswers({ responses: doc.customResponses }),
  )
  const questions = answerColumns(docAnswers)

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'AFRS'
  workbook.created = new Date()

  const worksheet = workbook.addWorksheet('Registrations', {
    views: [{ state: 'frozen', ySplit: 1 }],
  })

  const known = new Set([...HEAD_FIELDS, ...TAIL_FIELDS])
  const discoveredFields = [...new Set(records.flatMap((doc) => Object.keys(doc)))]
  const fields = [
    ...HEAD_FIELDS,
    ...questions.map((_, index) => `${ANSWER_PREFIX}${index}`),
    ...TAIL_FIELDS,
    ...discoveredFields.filter((field) => !known.has(field) && !HIDDEN_FIELDS.has(field)),
    'transactionProof',
  ]
  const questionFor = (field: string) =>
    field.startsWith(ANSWER_PREFIX) ? questions[Number(field.slice(ANSWER_PREFIX.length))] : undefined

  worksheet.columns = fields.map((field) => {
    const question = questionFor(field)
    return {
      header: question
        ? question.label
        : field === 'transactionProof'
          ? 'Payment Proof'
          : labelForField(field),
      key: field,
      width: question
        ? Math.min(Math.max(question.label.length + 4, 22), 40)
        : field === 'transactionProof'
          ? 30
          : 20,
    }
  })

  records.forEach((doc, docIndex) => {
    worksheet.addRow(
      fields.map((field) => {
        const question = questionFor(field)
        if (question) return answerCellValue(answerForColumn(docAnswers[docIndex], question))
        return field === 'transactionProof' ? paymentProofValue(doc[field]) : cellValue(doc[field])
      }),
    )
  })

  const header = worksheet.getRow(1)
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B010B' } }
  header.alignment = { vertical: 'middle', wrapText: true }
  worksheet.views = [{ state: 'frozen', ySplit: 1 }]

  return new Uint8Array(await workbook.xlsx.writeBuffer())
}
