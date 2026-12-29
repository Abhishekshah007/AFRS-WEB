import type { CollectionConfig } from 'payload'

import { isAdmin, isAdminOrEditor } from '../access'
import { ADMIN_GROUPS } from '../config/adminGroups'

/**
 * Every answer staff sent to a website inquiry. Kept as its own collection (not a list
 * inside the inquiry) so two people answering at once cannot overwrite each other, and so
 * incoming answers can be stored here too if the site ever receives email.
 *
 * Written only by lib/inquiries/sendInquiryReply; shown inside the inquiry, not in the menu.
 */
export const InquiryReplies: CollectionConfig = {
  slug: 'inquiryReplies',
  labels: { singular: 'Inquiry reply', plural: 'Inquiry replies' },
  admin: { group: ADMIN_GROUPS.INBOX, hidden: true },
  access: {
    create: () => false,
    read: isAdminOrEditor,
    update: () => false,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'inquiry',
      type: 'relationship',
      relationTo: 'contactMessages',
      required: true,
      index: true,
    },
    // One per press of "Send": repeating a request never emails the person twice.
    { name: 'requestId', type: 'text', required: true, unique: true },
    { name: 'to', type: 'email', required: true },
    { name: 'message', type: 'textarea', required: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'sending',
      options: [
        { label: 'Sending', value: 'sending' },
        { label: 'Sent', value: 'sent' },
        { label: 'Failed', value: 'failed' },
      ],
    },
    { name: 'sentBy', type: 'relationship', relationTo: 'users' },
    // Kept as text so the history stays readable after a staff account is removed.
    { name: 'sentByName', type: 'text' },
    { name: 'emailId', type: 'text' },
  ],
  timestamps: true,
}
