import { escapeHtml, sendEmail } from '@/lib/email/core'

type SubmissionEmailKind =
  | 'contact'
  | 'labInquiry'
  | 'serviceConsult'
  | 'legalConsultancy'
  | 'courseRegistration'
  | 'courseRequest'
  | 'eventRegistration'

const kindLabels: Record<SubmissionEmailKind, string> = {
  contact: 'General contact',
  labInquiry: 'AFSL lab inquiry',
  serviceConsult: 'Service consultation',
  legalConsultancy: 'Legal consultancy request',
  courseRegistration: 'Course / training registration',
  courseRequest: 'Course / training interest request',
  eventRegistration: 'Event registration',
}

function rowsToHtml(rows: Array<{ label: string; value?: string | null }>): string {
  return rows
    .filter((row) => row.value)
    .map(
      (row) =>
        `<tr><td style="padding:6px 12px;border:1px solid #e2e8f0;font-weight:600;">${escapeHtml(row.label)}</td><td style="padding:6px 12px;border:1px solid #e2e8f0;">${escapeHtml(String(row.value))}</td></tr>`,
    )
    .join('')
}

export async function sendSubmissionNotification({
  kind,
  title,
  rows,
  adminUrl,
  replyTo,
}: {
  kind: SubmissionEmailKind
  title: string
  rows: Array<{ label: string; value?: string | null }>
  adminUrl?: string
  /** The person who submitted the form, so staff can answer with "Reply". */
  replyTo: string | null
}): Promise<void> {
  // Staff who work from the admin panel can turn these alerts off. Emails to students and
  // chatbot requests (which exist only as email) are sent elsewhere and are not affected.
  if (process.env.SUBMISSION_EMAIL_ALERTS?.trim().toLowerCase() === 'off') return

  const to = process.env.SUBMISSION_NOTIFY_EMAIL || process.env.SITE_NOTIFY_EMAIL
  if (!to) return

  const subject = `[AFRS] New ${kindLabels[kind]} — ${title}`
  const html = `
    <div style="font-family:Arial,sans-serif;color:#0f172a;">
      <h2 style="margin:0 0 12px;">New submission received</h2>
      <p style="margin:0 0 16px;color:#475569;">Type: <strong>${escapeHtml(kindLabels[kind])}</strong></p>
      <table style="border-collapse:collapse;width:100%;max-width:640px;">${rowsToHtml(rows)}</table>
      ${adminUrl ? `<p style="margin-top:20px;"><a href="${escapeHtml(adminUrl)}">Open in admin panel</a></p>` : ''}
      <p style="margin-top:24px;font-size:12px;color:#94a3b8;">A DOCX export is attached to this record in Payload CMS when applicable.</p>
    </div>
  `

  await sendEmail({ to, subject, html, replyTo })
}

export function flattenDocForEmail(
  doc: Record<string, unknown>,
  extra?: Array<{ label: string; value?: string | null }>,
): Array<{ label: string; value?: string | null }> {
  const skip = new Set(['id', 'password', 'salt', 'hash', 'exportDocument', 'event', 'description'])
  const rows: Array<{ label: string; value?: string | null }> = [...(extra || [])]

  for (const [key, value] of Object.entries(doc)) {
    if (skip.has(key)) continue
    if (value === null || value === undefined || value === '') continue

    if (key === 'customResponses' && typeof value === 'object' && !Array.isArray(value)) {
      for (const [customKey, customValue] of Object.entries(value as Record<string, unknown>)) {
        if (customValue == null || customValue === '') continue
        rows.push({ label: customKey, value: String(customValue) })
      }
      continue
    }

    if (typeof value === 'object') continue

    const label = key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (c) => c.toUpperCase())
      .trim()
    rows.push({ label, value: String(value) })
  }

  return rows
}
