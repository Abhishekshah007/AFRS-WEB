import type { CollectionAfterChangeHook } from 'payload'

import { getReplyAddresses } from '@/lib/email/replyAddresses'
import {
  registrationStatusUpdate,
  sendRegistrationStatusUpdate,
} from '@/lib/email/sendRegistrationStatusUpdate'
import { logCmsError } from '@/lib/resilience/logger'

/**
 * Emails the participant when staff verify or reject a payment, or confirm or cancel a
 * registration. Only on edits (the "registration received" email covers new ones), only
 * when the status actually changed, and only if "Email participant" is ticked.
 */
export function notifyRegistrationStatusHook(
  collection: 'eventRegistrations' | 'courseRegistrations',
): CollectionAfterChangeHook {
  return async ({ doc, previousDoc, operation, req }) => {
    if (operation !== 'update') return doc
    if (doc.notifyParticipant === false) return doc

    const outcome = registrationStatusUpdate(previousDoc, doc)
    const to = typeof doc.email === 'string' ? doc.email.trim() : ''
    if (!outcome || !to) return doc

    try {
      await sendRegistrationStatusUpdate({
        outcome,
        to,
        fullName: typeof doc.fullName === 'string' && doc.fullName ? doc.fullName : 'Participant',
        programmeOrEventTitle:
          collection === 'courseRegistrations'
            ? String(doc.programmeTitle || 'Programme')
            : String(doc.eventTitle || 'Event'),
        registrationId: doc.id,
        note: typeof doc.statusNote === 'string' ? doc.statusNote : null,
        kind: collection === 'courseRegistrations' ? 'courseRegistration' : 'eventRegistration',
        replyTo: (await getReplyAddresses(req.payload)).general,
      })
    } catch (error) {
      // Never block the admin's save because an email failed.
      logCmsError('registrationStatusEmail', error, { collection, id: doc.id })
    }
    return doc
  }
}
