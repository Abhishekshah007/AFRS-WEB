import type { Field } from 'payload'

import {
  PAYMENT_PROVIDER_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
  REGISTRATION_STATUS_OPTIONS,
} from './options'

type RegistrationContactOptions = {
  organizationRequired?: boolean
  designationRequired?: boolean
}

/** Shared contact fields for event and course registrations. */
export const registrationContactFields = ({
  organizationRequired = false,
  designationRequired = false,
}: RegistrationContactOptions = {}): Field[] => [
  { name: 'fullName', type: 'text', required: true },
  { name: 'email', type: 'email', required: true },
  { name: 'countryCode', type: 'text', defaultValue: '+91' },
  { name: 'mobileNumber', type: 'text', required: true },
  { name: 'address', type: 'text' },
  { name: 'organization', type: 'text', required: organizationRequired },
  { name: 'designation', type: 'text', required: designationRequired },
]

/** Shared payment proof fields for manual UPI / bank transfer registrations. */
export const registrationPaymentProofFields: Field[] = [
  { name: 'feeTierLabel', type: 'text', admin: { description: 'Selected fee category label.' } },
  {
    name: 'feeTierCurrency',
    type: 'select',
    options: [
      { label: 'INR', value: 'INR' },
      { label: 'USD', value: 'USD' },
    ],
  },
  {
    name: 'participantRegion',
    type: 'select',
    options: [
      { label: 'Indian', value: 'indian' },
      { label: 'International', value: 'international' },
    ],
  },
  {
    name: 'paymentMode',
    type: 'select',
    options: [
      { label: 'UPI', value: 'upi' },
      { label: 'Bank Transfer', value: 'bank' },
      { label: 'PayPal', value: 'paypal' },
      { label: 'Other', value: 'other' },
    ],
  },
  { name: 'agreedToTerms', type: 'checkbox', defaultValue: false },
  {
    name: 'transactionId',
    type: 'text',
    admin: { description: 'UPI / bank transaction reference.' },
  },
  { name: 'transactionDate', type: 'date' },
  { name: 'transactionTime', type: 'text', admin: { description: 'e.g. 14:30' } },
  { name: 'transactionProof', type: 'upload', relationTo: 'media' },
]

/** Shared payment tracking fields for registrations. */
export const registrationPaymentFields: Field[] = [
  {
    name: 'paymentMethod',
    type: 'text',
    label: 'Payment method used',
    admin: {
      description: 'Payment app or channel selected by the participant.',
      readOnly: true,
    },
  },
  { name: 'totalAmount', type: 'number', defaultValue: 0 },
  {
    name: 'paymentProvider',
    type: 'select',
    defaultValue: 'manual',
    options: [...PAYMENT_PROVIDER_OPTIONS],
  },
  {
    name: 'paymentStatus',
    type: 'select',
    defaultValue: 'pending',
    required: true,
    options: [...PAYMENT_STATUS_OPTIONS],
  },
  {
    name: 'registrationStatus',
    type: 'select',
    defaultValue: 'initiated',
    required: true,
    options: [...REGISTRATION_STATUS_OPTIONS],
  },
  { name: 'paymentReference', type: 'text' },
  {
    name: 'stripeCheckoutSessionId',
    type: 'text',
    admin: { condition: (_, siblingData) => siblingData?.paymentProvider === 'stripe' },
  },
  {
    name: 'stripePaymentIntentId',
    type: 'text',
    admin: { condition: (_, siblingData) => siblingData?.paymentProvider === 'stripe' },
  },
  { name: 'paymentConfirmedAt', type: 'date' },
]

/** Sidebar controls for the participant status email (see notifyRegistrationStatusHook). */
export const registrationStatusEmailFields: Field[] = [
  {
    name: 'notifyParticipant',
    type: 'checkbox',
    defaultValue: true,
    label: 'Email participant about status changes',
    admin: {
      position: 'sidebar',
      description:
        'When ticked, saving a change to Payment status (Verified / Failed) or Registration status (Confirmed / Cancelled) emails the participant.',
    },
  },
  {
    name: 'statusNote',
    type: 'textarea',
    label: 'Message to participant',
    admin: {
      position: 'sidebar',
      description:
        'Optional. Included in the status email, e.g. the reason a payment was rejected or joining instructions.',
    },
  },
]

/**
 * Readable "question → answer" panel for CMS-built registration forms, shown at the top of
 * a registration. Uses the form's own question labels (see RegistrationAnswers).
 */
export const registrationAnswersField: Field = {
  name: 'formAnswers',
  type: 'ui',
  admin: {
    components: { Field: '/components/admin/RegistrationAnswers#RegistrationAnswers' },
  },
}

/** Raw stored answers, kept for editing/debugging but collapsed — the panel above is the readable view. */
export function rawCustomResponsesField(description: string): Field {
  return {
    type: 'collapsible',
    label: 'Raw form answers (technical)',
    admin: { initCollapsed: true },
    fields: [
      {
        name: 'customResponses',
        type: 'json',
        admin: { description },
      },
    ],
  }
}
