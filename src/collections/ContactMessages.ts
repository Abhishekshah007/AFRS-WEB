import type { CollectionConfig } from 'payload'



import { isAdmin, isAdminOrEditor } from '../access'

import { ADMIN_GROUPS } from '../config/adminGroups'

import { SUBMISSION_FORM_TYPES, submissionExportField } from '../fields/submissionExport'

import { inquiryReplyEndpoint } from '../endpoints/inquiryReply'

import { contactSubmissionExportHook } from '../lib/submissions/attachSubmissionExport'



export const ContactMessages: CollectionConfig = {

  slug: 'contactMessages',

  labels: {

    singular: 'Website inquiry',

    plural: 'Website inquiries',

  },

  admin: {

    group: ADMIN_GROUPS.INBOX,

    useAsTitle: 'fullName',

    defaultColumns: ['fullName', 'formType', 'email', 'status', 'createdAt'],

    description: 'Messages from contact, consult, and other public forms. Start with items marked New.',

  },

  access: {

    // Public submissions go through /api/contact-messages/submit (Turnstile + rate limit).
    create: isAdminOrEditor,

    read: isAdminOrEditor,

    update: isAdminOrEditor,

    delete: isAdmin,

  },

  endpoints: [inquiryReplyEndpoint],

  hooks: {

    // The history belongs to the inquiry, so it is removed together with it.
    beforeDelete: [
      async ({ req, id }) => {
        await req.payload.delete({
          collection: 'inquiryReplies',
          where: { inquiry: { equals: id } },
          req,
        })
      },
    ],

    afterChange: [contactSubmissionExportHook()],

  },

  fields: [

    {

      name: 'formType',

      type: 'select',

      required: true,

      defaultValue: 'contact',

      options: [...SUBMISSION_FORM_TYPES],

      admin: {

        position: 'sidebar',

        description: 'Which form submitted this message.',

      },

    },

    { name: 'fullName', type: 'text', required: true },

    { name: 'mobile', type: 'text' },

    { name: 'email', type: 'email', required: true },

    { name: 'subject', type: 'text' },

    { name: 'caseType', type: 'text', admin: { description: 'Service or legal case type selected in the form.' } },

    { name: 'serviceSlug', type: 'text', index: true },

    { name: 'message', type: 'textarea', required: true },

    {

      name: 'replies',

      type: 'ui',

      admin: {

        components: { Field: '/components/admin/inquiries/InquiryReplies' },

        disableListColumn: true,

      },

    },

    {

      name: 'status',

      type: 'select',

      defaultValue: 'new',

      options: [

        { label: 'New', value: 'new' },

        { label: 'In progress', value: 'inProgress' },

        { label: 'Resolved', value: 'resolved' },

      ],

    },

    submissionExportField(),

  ],

  timestamps: true,

}

