import type { CollectionSlug, PayloadRequest } from 'payload'
import { getReplyAddresses } from '@/lib/email/replyAddresses'
import { sendRegistrantConfirmation } from '@/lib/email/sendRegistrantConfirmation'
import {
  flattenDocForEmail,
  sendSubmissionNotification,
} from '@/lib/email/sendSubmissionNotification'
import { loadRegistrationAnswers } from '@/lib/registration/loadRegistrationAnswers'
import { answersToLabelledMap } from '@/lib/registration/registrationAnswers'
import { logCmsError } from '@/lib/resilience/logger'
import { getSiteUrl } from '@/lib/seo/site'
import { buildSubmissionDocx, slugifyExportName } from '@/lib/submissions/generateSubmissionDocx'
import type { SubmissionFormType } from '@/fields/submissionExport'

type ExportLine = { label: string; value?: string | number | boolean | null }

const SKIP_CONTEXT = 'skipSubmissionDocx'

function linesFromRecord(record: Record<string, unknown>, extra: ExportLine[] = []): ExportLine[] {
  const skip = new Set([
    'id',
    'createdAt',
    'updatedAt',
    'exportDocument',
    'description',
    'password',
    'salt',
    'hash',
    'loginAttempts',
    'lockUntil',
  ])

  const lines: ExportLine[] = [...extra]

  for (const [key, value] of Object.entries(record)) {
    if (skip.has(key)) continue
    if (value === null || value === undefined || value === '') continue

    if (key === 'customResponses' && typeof value === 'object' && !Array.isArray(value)) {
      for (const [customKey, customValue] of Object.entries(value as Record<string, unknown>)) {
        if (customValue == null || customValue === '') continue
        lines.push({ label: customKey, value: String(customValue) })
      }
      continue
    }

    if (typeof value === 'object') continue

    const label = key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (c) => c.toUpperCase())
      .trim()

    lines.push({ label, value: value as string | number | boolean })
  }

  return lines
}

const formTypeTitles: Record<SubmissionFormType, string> = {
  contact: 'General Contact Submission',
  labInquiry: 'AFSL Lab Inquiry Submission',
  serviceConsult: 'Service Consultation Request',
  legalConsultancy: 'Legal Consultancy Request',
  chatbot: 'Chatbot Request',
}

const contactEmailKind: Record<
  Exclude<SubmissionFormType, 'chatbot'>,
  Parameters<typeof sendSubmissionNotification>[0]['kind']
> = {
  contact: 'contact',
  labInquiry: 'labInquiry',
  serviceConsult: 'serviceConsult',
  legalConsultancy: 'legalConsultancy',
}

export async function attachSubmissionExport({
  req,
  collection,
  doc,
  title,
  extraLines = [],
  replaceExisting = false,
}: {
  req: PayloadRequest
  collection: CollectionSlug
  doc: Record<string, unknown> & { id: string | number }
  title: string
  extraLines?: ExportLine[]
  replaceExisting?: boolean
}): Promise<void> {
  if (!req?.payload) return
  if (doc.exportDocument && !replaceExisting) return

  const buffer = await buildSubmissionDocx(title, linesFromRecord(doc, extraLines))
  const slug = slugifyExportName(title)
  const fileName = `${slug}-${doc.id}-${Date.now()}.docx`

  // No `req` here: the file is saved on its own, so a failed upload cannot undo the registration.
  const media = await req.payload.create({
    collection: 'media',
    data: {
      alt: `${title} export`,
      // Exports contain personal data; staff-only.
      isPrivate: true,
    },
    file: {
      data: buffer,
      mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      name: fileName,
      size: buffer.length,
    },
    overrideAccess: true,
  })

  // `req` is required here: the registration is still being saved, so another connection could
  // not see a new one, and would wait forever for the lock on an existing one. The database
  // layer is used directly because this must not run the hooks (exports, emails) again.
  await req.payload.db.updateOne({
    collection,
    id: doc.id,
    data: { exportDocument: media.id },
    req,
  })
}

async function notifyByEmail({
  kind,
  title,
  doc,
}: {
  kind: Parameters<typeof sendSubmissionNotification>[0]['kind']
  title: string
  doc: Record<string, unknown>
}) {
  // Admin link in notification emails; never fall back to localhost in production.
  const siteUrl = getSiteUrl()
  await sendSubmissionNotification({
    kind,
    title,
    rows: flattenDocForEmail(doc),
    replyTo: typeof doc.email === 'string' ? doc.email.trim() || null : null,
    adminUrl: `${siteUrl}/admin`,
  })
}

export function contactExportTitle(formType?: string | null, subject?: string | null): string {
  if (formType && formType in formTypeTitles) {
    return formTypeTitles[formType as SubmissionFormType]
  }
  return subject ? `Contact — ${subject}` : 'Contact Submission'
}

export function shouldSkipSubmissionExport(context?: Record<string, unknown>): boolean {
  return Boolean(context?.[SKIP_CONTEXT])
}

export function contactSubmissionExportHook() {
  return async ({
    doc,
    req,
    operation,
    context,
  }: {
    doc: Record<string, unknown> & { id: string | number }
    req: PayloadRequest
    operation: 'create' | 'update'
    context?: Record<string, unknown>
  }) => {
    if (shouldSkipSubmissionExport(context)) return
    if (operation !== 'create') return

    const formType = (
      typeof doc.formType === 'string' ? doc.formType : 'contact'
    ) as SubmissionFormType
    const subject = typeof doc.subject === 'string' ? doc.subject : undefined
    const title = contactExportTitle(formType, subject)

    try {
      await attachSubmissionExport({
        req,
        collection: 'contactMessages',
        doc,
        title,
        extraLines: [{ label: 'Form Type', value: formType }],
      })
    } catch (error) {
      logCmsError('contactSubmissionExport', error, { collection: 'contactMessages', id: doc.id })
    }

    // Chatbot requests have their own staff email, with the conversation (chatEscalation.ts).
    if (formType === 'chatbot') return

    try {
      await notifyByEmail({
        kind: contactEmailKind[formType] || 'contact',
        title: typeof doc.fullName === 'string' ? doc.fullName : title,
        doc,
      })
    } catch (error) {
      logCmsError('contactSubmissionNotify', error, { collection: 'contactMessages', id: doc.id })
    }
  }
}

/** Copy of a registration whose customResponses use the form's question labels as keys. */
async function withLabelledAnswers(
  req: PayloadRequest,
  collection: 'courseRegistrations' | 'eventRegistrations',
  doc: Record<string, unknown> & { id: string | number },
): Promise<Record<string, unknown> & { id: string | number }> {
  try {
    const answers = await loadRegistrationAnswers(req.payload, collection, [
      { id: doc.id, customResponses: doc.customResponses, event: doc.event },
    ])
    return { ...doc, customResponses: answersToLabelledMap(answers.get(String(doc.id)) ?? []) }
  } catch (error) {
    logCmsError('registrationAnswerLabels', error, { collection, id: doc.id })
    return doc
  }
}

export function registrationSubmissionExportHook(
  collection: 'courseRegistrations' | 'eventRegistrations',
) {
  return async ({
    doc,
    req,
    operation,
    previousDoc,
    context,
  }: {
    doc: Record<string, unknown> & { id: string | number }
    req: PayloadRequest
    operation: 'create' | 'update'
    previousDoc?: Record<string, unknown>
    context?: Record<string, unknown>
  }) => {
    if (shouldSkipSubmissionExport(context)) return

    const created = operation === 'create'
    const statusChanged =
      operation === 'update' && doc.registrationStatus !== previousDoc?.registrationStatus
    const proofAdded =
      operation === 'update' && Boolean(doc.transactionProof) && !previousDoc?.transactionProof

    if (!created && !statusChanged && !proofAdded) return

    // Show form answers under their question labels (not internal keys) in the Word export and email.
    const labelledDoc = await withLabelledAnswers(req, collection, doc)

    const title =
      collection === 'courseRegistrations'
        ? `Course Registration — ${String(doc.programmeTitle || 'Programme')}`
        : `Event Registration — ${String(doc.eventTitle || 'Event')}`

    try {
      await attachSubmissionExport({
        req,
        collection,
        doc: labelledDoc,
        title,
        extraLines: [{ label: 'Export Version', value: created ? 'Initial' : 'Updated' }],
        replaceExisting: !created,
      })
    } catch (error) {
      logCmsError('registrationExport', error, { collection, id: doc.id })
    }

    if (created || proofAdded) {
      try {
        await notifyByEmail({
          kind:
            collection === 'courseRegistrations'
              ? doc.requestOnly === true
                ? 'courseRequest'
                : 'courseRegistration'
              : 'eventRegistration',
          title:
            collection === 'courseRegistrations'
              ? String(doc.programmeTitle || doc.fullName || 'Course')
              : String(doc.eventTitle || doc.fullName || 'Event'),
          doc: labelledDoc,
        })
      } catch (error) {
        logCmsError('registrationNotify', error, { collection, id: doc.id })
      }
    }

    if (created && typeof doc.email === 'string' && doc.email.trim()) {
      const totalAmount = Number(doc.totalAmount ?? 0)
      const paymentStatus = typeof doc.paymentStatus === 'string' ? doc.paymentStatus : 'pending'
      const isFree = totalAmount <= 0 || paymentStatus === 'notRequired'
      const programmeOrEventTitle =
        collection === 'courseRegistrations'
          ? String(doc.programmeTitle || 'Programme')
          : String(doc.eventTitle || 'Event')

      try {
        await sendRegistrantConfirmation({
          kind: collection === 'courseRegistrations' ? 'courseRegistration' : 'eventRegistration',
          to: doc.email.trim(),
          fullName: typeof doc.fullName === 'string' ? doc.fullName : 'Participant',
          programmeOrEventTitle,
          registrationId: doc.id,
          totalAmount,
          currency: doc.feeTierCurrency === 'USD' ? 'USD' : 'INR',
          isFree,
          paymentPending: !isFree && paymentStatus === 'pending',
          requestOnly: collection === 'courseRegistrations' && doc.requestOnly === true,
          replyTo: (await getReplyAddresses(req.payload)).general,
        })
      } catch (error) {
        logCmsError('registrantConfirmation', error, { collection, id: doc.id })
      }
    }
  }
}
