import type { Payload } from 'payload'

import { DEFAULT_AFRS_EMAIL, DEFAULT_LAB_EMAIL } from '@/data/defaults/siteContact'
import { isValidEmail } from '@/lib/email'
import { logCmsError } from '@/lib/resilience/logger'

export type ReplyAddresses = {
  /** Courses, events, payments and general questions. */
  general: string
  /** AFSL laboratory and case enquiries. */
  lab: string
}

/**
 * Inboxes that receive people's replies: the two addresses in Site-wide settings, which
 * editors already maintain for the footer. Built-in addresses are used if they are empty.
 */
export async function getReplyAddresses(payload: Payload): Promise<ReplyAddresses> {
  const pick = (value: string | null | undefined, fallback: string) => {
    const address = value?.trim()
    return address && isValidEmail(address) ? address : fallback
  }
  try {
    const site = await payload.findGlobal({ slug: 'siteSettings', depth: 0 })
    return {
      general: pick(site?.email, DEFAULT_AFRS_EMAIL),
      lab: pick(site?.labEmail, DEFAULT_LAB_EMAIL),
    }
  } catch (error) {
    logCmsError('replyAddresses', error)
    return { general: DEFAULT_AFRS_EMAIL, lab: DEFAULT_LAB_EMAIL }
  }
}
