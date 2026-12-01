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

export const CourseRegistrations: CollectionConfig = {
  slug: 'courseRegistrations',
  labels: {
    singular: 'Course Request',
    plural: 'Course Requests',
  },
  access: eventRegistrationAccess,
  endpoints: [registrationCsvExportEndpoint('courseRegistrations')],
  admin: {
    group: ADMIN_GROUPS.EVENTS,
    useAsTitle: 'fullName',
    description:
      'Incoming course and training interest requests. No payment is due until the batch is scheduled.',
    defaultColumns: [
      'fullName',
      'email',
      'programmeTitle',
      'requestOnly',
      'totalAmount',
      'paymentStatus',
      'registrationStatus',
    ],
    components: {
      beforeList: ['/components/admin/CourseRegistrationCsvExport'],
    },
  },
  hooks: {
    afterChange: [
      registrationSubmissionExportHook('courseRegistrations'),
      notifyRegistrationStatusHook('courseRegistrations'),
    ],
  },
  fields: [
    registrationAnswersField,
    {
      name: 'programmeType',
      type: 'select',
      required: true,
      options: [
        { label: 'Education', value: 'education' },
        { label: 'Training', value: 'training' },
        { label: 'Other', value: 'other' },
      ],
    },
    { name: 'categorySlug', type: 'text' },
    { name: 'categoryTitle', type: 'text' },
    { name: 'programmeId', type: 'text' },
    { name: 'programmeTitle', type: 'text', required: true },
    { name: 'programmeDuration', type: 'text' },
    { name: 'programmeMode', type: 'text' },
    {
      name: 'requestOnly',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Interest request only. Contact the requester after the batch is scheduled; do not collect payment before then.',
      },
    },

    ...registrationContactFields(),

    { name: 'qualification', type: 'text' },
    {
      name: 'experienceLevel',
      type: 'select',
      options: [
        { label: 'Student', value: 'student' },
        { label: 'Beginner', value: 'beginner' },
        { label: 'Working Professional', value: 'professional' },
        { label: 'Faculty / Researcher', value: 'faculty' },
      ],
    },
    { name: 'preferredBatch', type: 'text' },
    { name: 'message', type: 'textarea' },

    rawCustomResponsesField('Answers keyed by question id. Use the "Registration form answers" panel above to read them.'),

    ...registrationPaymentProofFields,

    ...registrationPaymentFields,
    ...registrationStatusEmailFields,
    submissionExportField(),
  ],
}
