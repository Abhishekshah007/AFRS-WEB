import type { Payload } from 'payload'

import type { ChatMessage } from '@/lib/chatbot/provider'
import { logCmsError } from '@/lib/resilience/logger'

const MAX_LENGTH = 20_000

/**
 * Stores a chatbot "talk to a human" request as a website inquiry, so staff can answer it
 * from the admin panel like any other. Returns false (and logs) if it could not be saved.
 */
export async function saveChatInquiry(
  payload: Payload,
  {
    userEmail,
    userName,
    userPhone,
    messages,
    reason,
  }: {
    userEmail: string
    userName?: string
    userPhone?: string
    messages: ChatMessage[]
    reason?: string
  },
): Promise<boolean> {
  const conversation = messages
    .map(({ role, content }) => `${role === 'user' ? 'Visitor' : 'Assistant'}: ${content.trim()}`)
    .join('\n\n')

  try {
    await payload.create({
      collection: 'contactMessages',
      data: {
        formType: 'chatbot',
        fullName: userName || 'Website visitor',
        email: userEmail,
        mobile: userPhone || undefined,
        subject: 'Your chat with AFRS',
        message: [reason && `Reason: ${reason}`, conversation]
          .filter(Boolean)
          .join('\n\n')
          .slice(0, MAX_LENGTH),
        status: 'new',
      },
    })
    return true
  } catch (error) {
    logCmsError('chatInquiry', error)
    return false
  }
}
