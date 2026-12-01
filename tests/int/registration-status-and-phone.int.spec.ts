import { describe, expect, it } from 'vitest'

import { COUNTRY_DIAL_CODES, countryCodeKey, isValidDialCode } from '@/data/countryCodes'
import { registrationStatusUpdate } from '@/lib/email/sendRegistrationStatusUpdate'
import { validateCustomResponses } from '@/lib/forms/dynamicFormTypes'
import type { DynamicFormSection } from '@/lib/forms/dynamicFormTypes'
import { extractContactFields } from '@/lib/registration/extractContactFields'

describe('registration status emails', () => {
  const pending = { paymentStatus: 'pending', registrationStatus: 'initiated' }

  it('emails when a payment is verified or rejected', () => {
    expect(registrationStatusUpdate(pending, { ...pending, paymentStatus: 'paid' })).toBe(
      'paymentVerified',
    )
    expect(registrationStatusUpdate(pending, { ...pending, paymentStatus: 'failed' })).toBe(
      'paymentRejected',
    )
  })

  it('emails when a registration is confirmed or cancelled', () => {
    expect(registrationStatusUpdate(pending, { ...pending, registrationStatus: 'confirmed' })).toBe(
      'confirmed',
    )
    expect(registrationStatusUpdate(pending, { ...pending, registrationStatus: 'cancelled' })).toBe(
      'cancelled',
    )
  })

  it('sends one email when both change (verified + confirmed)', () => {
    expect(
      registrationStatusUpdate(pending, { paymentStatus: 'paid', registrationStatus: 'confirmed' }),
    ).toBe('paymentVerified')
  })

  it('does not email when nothing relevant changed', () => {
    expect(registrationStatusUpdate(pending, pending)).toBeNull()
    expect(registrationStatusUpdate(pending, { ...pending, registrationStatus: 'contacted' })).toBeNull()
    const paid = { paymentStatus: 'paid', registrationStatus: 'confirmed' }
    expect(registrationStatusUpdate(paid, paid)).toBeNull() // re-saving sends nothing
  })
})

describe('international phone numbers', () => {
  const sections: DynamicFormSection[] = [
    {
      title: 'Contact',
      fields: [
        { name: 'fullName', label: 'Full name', fieldType: 'text', required: true },
        { name: 'email', label: 'Email', fieldType: 'email', required: true },
        { name: 'whatsappNumber', label: 'WhatsApp number', fieldType: 'tel', required: true },
      ],
    },
  ] as DynamicFormSection[]

  it('stores the chosen country code instead of always +91', () => {
    const responses = {
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      whatsappNumber: '7911 123456',
      [countryCodeKey('whatsappNumber')]: '+44',
    }
    expect(validateCustomResponses(sections, responses)).toBeNull()
    const contact = extractContactFields(sections, responses)
    expect(contact.countryCode).toBe('+44')
    expect(contact.mobileNumber).toBe('7911 123456') // not mistaken for the code
  })

  it('defaults to +91 when no code was picked, and rejects a bad code', () => {
    const responses = { fullName: 'A', email: 'a@example.com', whatsappNumber: '9876543210' }
    expect(extractContactFields(sections, responses).countryCode).toBe('+91')
    expect(
      validateCustomResponses(sections, { ...responses, [countryCodeKey('whatsappNumber')]: '91x' }),
    ).toMatch(/country code/)
  })

  it('has a complete, valid country list', () => {
    expect(COUNTRY_DIAL_CODES.length).toBeGreaterThan(200)
    expect(new Set(COUNTRY_DIAL_CODES.map((c) => c.iso)).size).toBe(COUNTRY_DIAL_CODES.length)
    expect(COUNTRY_DIAL_CODES.every((c) => isValidDialCode(c.dial))).toBe(true)
  })
})
