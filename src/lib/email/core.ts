/**
 * The only place that talks to Resend. Every email the site writes itself goes through
 * `sendEmail`, so sender, reply address, timeout and error handling are decided once.
 * (Payload's own emails, such as "forgot password", use the adapter in payload.config.ts.)
 */

const RESEND_URL = 'https://api.resend.com/emails'
const FALLBACK_FROM = 'AFRS Notifications <onboarding@resend.dev>'
const TIMEOUT_MS = 15_000

export type EmailMessage = {
  to: string
  subject: string
  html: string
  /**
   * Where "Reply" goes. Required on purpose: the sender address (noreply@…) has no inbox,
   * so an email without it silently loses the answer. Use `getReplyAddresses` for emails to
   * the public, the visitor's own address for emails to staff, or null if neither exists.
   */
  replyTo: string | null
  /** The same key never sends twice within 24 hours (safe retries). */
  idempotencyKey?: string
}

export type EmailResult =
  | { ok: true; id: string | null }
  | { ok: false; reason: 'notConfigured' | 'rejected' | 'network' }

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Escaped text that keeps its line breaks. */
export function textToHtml(value: string): string {
  return escapeHtml(value.trim()).replace(/\r?\n/g, '<br />')
}

/** Sends one email. Never throws: failures are logged and returned. */
export async function sendEmail({
  to,
  subject,
  html,
  replyTo,
  idempotencyKey,
}: EmailMessage): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey || !to) {
    if (process.env.NODE_ENV === 'development') {
      console.info('[email] Skipped — RESEND_API_KEY or recipient missing')
    }
    return { ok: false, reason: 'notConfigured' }
  }

  try {
    const res = await fetch(RESEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || FALLBACK_FROM,
        to: [to],
        // A line break in a subject would be rejected (titles come from forms and the CMS).
        subject: subject.replace(/\s+/g, ' ').trim(),
        html,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) {
      console.error('[email] Resend error:', (await res.text().catch(() => '')) || res.statusText)
      return { ok: false, reason: 'rejected' }
    }
    const body = (await res.json().catch(() => null)) as { id?: string } | null
    return { ok: true, id: body?.id ?? null }
  } catch (error) {
    console.error('[email] Could not reach Resend:', error)
    return { ok: false, reason: 'network' }
  }
}
