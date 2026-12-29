import { escapeHtml, sendEmail, textToHtml } from '@/lib/email/core'
import { absoluteUrl } from '@/lib/seo/site'

/**
 * Participant-facing outcome of a registration review. Decided from the before/after
 * payment and registration statuses (see registrationStatusUpdate).
 */
export type RegistrationOutcome = 'paymentVerified' | 'confirmed' | 'paymentRejected' | 'cancelled'

type StatusSnapshot = {
  paymentStatus?: unknown
  registrationStatus?: unknown
}

/**
 * Which email (if any) a status change should send. A rejection or cancellation wins
 * over a confirmation when both change in one save, and moves into "pending",
 * "submitted", "contacted" or "not required" send nothing.
 */
export function registrationStatusUpdate(
  previous: StatusSnapshot | null | undefined,
  next: StatusSnapshot,
): RegistrationOutcome | null {
  const paymentChanged = previous?.paymentStatus !== next.paymentStatus
  const registrationChanged = previous?.registrationStatus !== next.registrationStatus

  if (registrationChanged && next.registrationStatus === 'cancelled') return 'cancelled'
  if (paymentChanged && next.paymentStatus === 'failed') return 'paymentRejected'
  if (paymentChanged && next.paymentStatus === 'paid') return 'paymentVerified'
  if (registrationChanged && next.registrationStatus === 'confirmed') return 'confirmed'
  return null
}

const COPY: Record<
  RegistrationOutcome,
  { subject: string; heading: string; body: string; accent: string }
> = {
  paymentVerified: {
    subject: 'Payment verified — your seat is confirmed',
    heading: 'Your payment has been verified',
    body: 'Thank you. We have verified your payment and your registration is confirmed. Joining details will be shared before the programme starts.',
    accent: '#15803d',
  },
  confirmed: {
    subject: 'Registration confirmed',
    heading: 'Your registration is confirmed',
    body: 'Your registration has been confirmed. Joining details will be shared before the programme starts.',
    accent: '#15803d',
  },
  paymentRejected: {
    subject: 'Payment could not be verified',
    heading: 'We could not verify your payment',
    body: 'We were unable to verify the payment details you submitted, so your registration is not confirmed yet. Please check the note below, or reply with the correct transaction details or a clear payment screenshot.',
    accent: '#b91c1c',
  },
  cancelled: {
    subject: 'Registration cancelled',
    heading: 'Your registration has been cancelled',
    body: 'Your registration has been cancelled. If you think this is a mistake, please reply to this email and quote your registration ID.',
    accent: '#b91c1c',
  },
}

/** Sends the status email through Resend. Never throws (logs instead). */
export async function sendRegistrationStatusUpdate({
  outcome,
  to,
  fullName,
  programmeOrEventTitle,
  registrationId,
  note,
  kind,
  replyTo,
}: {
  outcome: RegistrationOutcome
  to: string
  fullName: string
  programmeOrEventTitle: string
  registrationId: string | number
  /** Optional message from the AFRS team (e.g. reason for rejection). */
  note?: string | null
  kind: 'courseRegistration' | 'eventRegistration'
  /** Inbox that receives the participant's reply. */
  replyTo: string
}): Promise<boolean> {
  const copy = COPY[outcome]
  const noteHtml = note?.trim()
    ? `<div style="margin:16px 0;padding:12px 14px;border-left:4px solid ${copy.accent};background:#f8fafc;color:#334155;">
        <strong>Note from the AFRS team:</strong><br />${textToHtml(note)}
      </div>`
    : ''

  const html = `
    <div style="font-family:Arial,sans-serif;color:#0f172a;max-width:560px;">
      <h2 style="margin:0 0 12px;color:${copy.accent};">${escapeHtml(copy.heading)}</h2>
      <p style="margin:0 0 12px;color:#475569;">Dear ${escapeHtml(fullName)},</p>
      <p style="margin:0 0 16px;color:#475569;">
        This is an update on your ${kind === 'courseRegistration' ? 'programme' : 'event'} registration for
        <strong>${escapeHtml(programmeOrEventTitle)}</strong>.
      </p>
      <p style="margin:0 0 16px;color:#475569;">${escapeHtml(copy.body)}</p>
      ${noteHtml}
      <table style="border-collapse:collapse;width:100%;margin:16px 0;">
        <tr>
          <td style="padding:8px 12px;border:1px solid #e2e8f0;font-weight:600;">Registration ID</td>
          <td style="padding:8px 12px;border:1px solid #e2e8f0;">${escapeHtml(String(registrationId))}</td>
        </tr>
      </table>
      <p style="margin:16px 0 0;font-size:13px;color:#64748b;">
        Questions? Reply to this email, or use <a href="${absoluteUrl('/contact')}">${escapeHtml(absoluteUrl('/contact'))}</a>.
      </p>
      <p style="margin:12px 0 0;font-size:12px;color:#94a3b8;">Applied Forensic Research Sciences</p>
      <div style="margin-top:20px;">
        <img src="${absoluteUrl('/assets/mailAttachment.jpg')}" alt="Applied Forensic Research Sciences — contact details" width="560"
          style="display:block;width:100%;max-width:560px;height:auto;border:0;" />
      </div>
    </div>
  `

  const result = await sendEmail({
    to,
    subject: `[AFRS] ${copy.subject} — ${programmeOrEventTitle}`,
    html,
    replyTo,
  })
  return result.ok
}
