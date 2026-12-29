import { sendChatEscalationEmails } from '@/lib/email/chatEscalation'
import type { ChatMessage } from '@/lib/chatbot/provider'
import { getReplyAddresses } from '@/lib/email/replyAddresses'
import { saveChatInquiry } from '@/lib/inquiries/saveChatInquiry'
import { getPayloadClient } from '@/lib/payload'
import { isValidEmail, normalizeEmail } from '@/lib/email'
import { enforcePublicApiGuards } from '@/lib/security/publicApiGuards'
import { PUBLIC_RATE_LIMITS } from '@/lib/security/rateLimit'

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      userEmail?: string
      userName?: string
      userPhone?: string
      reason?: string
      messages?: ChatMessage[]
      turnstileToken?: string
    }

    const blocked = await enforcePublicApiGuards(req, {
      rateLimit: PUBLIC_RATE_LIMITS.chatEscalate,
      turnstileToken: body.turnstileToken,
    })
    if (blocked) return blocked

    const userEmail = normalizeEmail(body.userEmail)
    if (!isValidEmail(userEmail)) {
      return Response.json({ error: 'A valid email address is required.' }, { status: 400 })
    }

    const messages = (body.messages || []).filter(
      (m) =>
        m &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim(),
    )

    if (messages.length === 0) {
      return Response.json({ error: 'Chat history is required.' }, { status: 400 })
    }

    const payload = await getPayloadClient()
    const request = {
      userEmail,
      userName: body.userName?.trim(),
      userPhone: body.userPhone?.trim(),
      messages: messages.slice(-30),
      reason: body.reason?.trim(),
    }
    const [saved, { adminSent, userSent }] = await Promise.all([
      saveChatInquiry(payload, request),
      getReplyAddresses(payload).then(({ general }) =>
        sendChatEscalationEmails({ ...request, replyTo: general }),
      ),
    ])

    // Staff see it in the admin panel or by email; the visitor's own copy does not count.
    if (!saved && !adminSent) {
      return Response.json(
        {
          error:
            'We could not send your request. Please use the contact page or call +91-9926692487.',
        },
        { status: 503 },
      )
    }

    return Response.json({
      ok: true,
      message: `Thank you! ${userSent ? 'We sent a confirmation to your email. ' : ''}Our team will respond within one business day.`,
      adminNotified: adminSent,
      confirmationSent: userSent,
    })
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Unable to send your request.' },
      { status: 500 },
    )
  }
}
