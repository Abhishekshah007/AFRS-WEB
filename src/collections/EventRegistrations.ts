import type { CollectionConfig } from 'payload'

import { eventRegistrationAccess } from '../access'
import { ADMIN_GROUPS } from '../config/adminGroups'
import { registrationCsvExportEndpoint } from '../endpoints/registrationCsvExport'
import {
  registrationContactFields,
  registrationPaymentFields,
  registrationPaymentProofFields,
  rawCustomResponsesField,
  registrationAnswersField,
  registrationStatusEmailFields,
} from '../fields'
import { submissionExportField } from '../fields/submissionExport'
import { registrationSubmissionExportHook } from '../lib/submissions/attachSubmissionExport'
import { notifyRegistrationStatusHook } from '../hooks/notifyRegistrationStatus'

export const EventRegistrations: CollectionConfig = {
  slug: 'eventRegistrations',
  labels: {
    singular: 'Event Registration',
    plural: 'Event Registrations',
  },
  access: eventRegistrationAccess,
  endpoints: [registrationCsvExportEndpoint('eventRegistrations')],
  admin: {
    group: ADMIN_GROUPS.EVENTS,
    useAsTitle: 'fullName',
    description: 'People who registered for events. This is the list used for attendance and certificates.',
    defaultColumns: [
      'fullName',
      'email',
      'eventSlug',
      'totalAmount',
      'paymentMode',
      'paymentMethod',
      'paymentStatus',
      'registrationStatus',
      'transactionProof',
    ],
    components: {
      // Event filter + Excel export. (The separate "Bulk CSV export" panel was removed as
      // it duplicated this; the list's own Filters cover payment/registration status.)
      beforeList: ['/components/admin/EventRegistrationTools'],
    },
  },
  hooks: {
    afterChange: [
      registrationSubmissionExportHook('eventRegistrations'),
      notifyRegistrationStatusHook('eventRegistrations'),
    ],
  },
  fields: [
    registrationAnswersField,
    { name: 'event', type: 'relationship', relationTo: 'events', required: true },
    { name: 'eventSlug', type: 'text', required: true, index: true },
    { name: 'eventTitle', type: 'text', required: true },

    ...registrationContactFields({ organizationRequired: true, designationRequired: true }),

    { name: 'areaOfInterest', type: 'text', required: true },
    { name: 'idProofFileName', type: 'text' },
    { name: 'idProofFileSize', type: 'number' },

    { name: 'registrationCategoryId', type: 'text', required: true },
    { name: 'registrationCategoryName', type: 'text', required: true },
    { name: 'registrationCategoryPrice', type: 'number', required: true },
    { name: 'includeKit', type: 'checkbox', defaultValue: false },
    { name: 'kitPrice', type: 'number', defaultValue: 0 },

    rawCustomResponsesField('Answers keyed by question id. Use the "Registration form answers" panel above to read them.'),

    ...registrationPaymentProofFields,

    ...registrationPaymentFields.map((field) =>
      'name' in field && field.name === 'totalAmount'
        ? { ...field, required: true, defaultValue: undefined }
        : field,
    ),
    ...registrationStatusEmailFields,
    submissionExportField(),
  ],
}
