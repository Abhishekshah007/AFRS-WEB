'use client'

import { DEFAULT_UPLOAD_ACCEPT, UPLOAD_HINT } from '@/lib/uploads/uploadRules'
import { useMemo, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { DynamicFormFields } from '@/components/forms/DynamicFormFields'
import { CountryCodeSelect } from '@/components/forms/CountryCodeSelect'
import { PaymentInstructionsPanel } from '@/components/forms/PaymentInstructionsPanel'
import { TurnstileField } from '@/components/security/TurnstileField'
import type {
  FeeTier,
  ParticipantRegion,
  PaymentMode,
  ResolvedRegistrationConfig,
} from '@/domain/registration/types'
import {
  REGISTRATION_PAYMENT_METHODS,
  isRegistrationPaymentMethod,
  paymentModeForMethod,
  type RegistrationPaymentMethod,
} from '@/lib/registration/paymentMethods'
import type { DynamicFormSection } from '@/lib/forms/dynamicFormTypes'
import { validateCustomResponses } from '@/lib/forms/dynamicFormTypes'
import {
  feeTiersForRegion,
  filterPaymentMethodsByRegion,
  formatFeeAmount,
} from '@/lib/registration/resolveConfig'
import type { DeliveryMode } from '@/lib/registration/deliveryMode'
import { parseDeliveryMode, shouldOfferPayPal } from '@/lib/registration/deliveryMode'
import { isTurnstileConfiguredClient } from '@/lib/security/turnstileClient'
import { isValidEmail } from '@/lib/email'
import { normalizeEmail } from '@/lib/email'
import {
  isValidCalendarDate,
  isValidPhoneNumber,
  localDateInputValue,
} from '@/lib/forms/fieldValidation'

type ContactFormState = {
  fullName: string
  email: string
  countryCode: string
  mobileNumber: string
  organization: string
  designation: string
  qualification: string
  preferredBatch: string
  message: string
}

type Props = {
  variant: 'event' | 'course'
  requestOnly?: boolean
  /** When true, only CMS-defined sections are shown (no hardcoded personal info blocks). */
  cmsFormOnly?: boolean
  config: ResolvedRegistrationConfig
  feeTiers: FeeTier[]
  customSections?: DynamicFormSection[]
  includeKitOption?: boolean
  kitPrice?: number
  sidebar?: ReactNode
  /** Show registration instructions under the left event/programme card. */
  instructionsInSidebar?: boolean
  deliveryMode?: DeliveryMode
  backLink: { href: string; label: string }
  /** Single multipart submit (events). */
  submitEndpoint?: string
  initiateEndpoint?: string
  completeEndpoint?: string
  confirmationPath: (_registrationId: string) => string
  eventSlug?: string
  buildInitiatePayload?: (_input: {
    form: ContactFormState
    selectedTier: FeeTier | undefined
    participantRegion: 'indian' | 'international'
    customResponses: Record<string, string>
    includeKit: boolean
    agreedToTerms: boolean
  }) => Record<string, unknown>
}

const inputClass =
  'w-full h-11 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100'

export function UnifiedRegistrationFlow({
  variant,
  requestOnly = false,
  cmsFormOnly = false,
  config,
  feeTiers,
  customSections = [],
  includeKitOption = false,
  kitPrice = 0,
  sidebar,
  instructionsInSidebar = false,
  deliveryMode: deliveryModeProp,
  backLink,
  submitEndpoint,
  initiateEndpoint,
  completeEndpoint,
  confirmationPath,
  eventSlug,
  buildInitiatePayload,
}: Props) {
  const router = useRouter()
  const isPaid = !requestOnly && config.registrationType !== 'free'
  const showPayment = isPaid && config.requirePaymentProof
  const organizationName =
    config.organization === 'afsl'
      ? 'AFSL SERVICES INDIA LLP (AFSL)'
      : 'Applied Forensic Research Sciences (AFRS)'

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [turnstileWidgetKey, setTurnstileWidgetKey] = useState(0)
  const turnstileRequired = isTurnstileConfiguredClient()
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [participantRegion, setParticipantRegion] = useState<'indian' | 'international'>(
    config.participantRegion === 'international' ? 'international' : 'indian',
  )
  const [customResponses, setCustomResponses] = useState<Record<string, string>>({})
  const [customFiles, setCustomFiles] = useState<Record<string, File | null>>({})
  const [includeKit, setIncludeKit] = useState(false)
  const [selectedTierId, setSelectedTierId] = useState(feeTiers[0]?.id || '')
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(
    config.participantRegion === 'international' &&
      shouldOfferPayPal('international', deliveryModeProp ?? parseDeliveryMode('hybrid'))
      ? 'paypal'
      : 'upi',
  )
  const [paymentMethod, setPaymentMethod] = useState<RegistrationPaymentMethod | ''>('')
  const [paymentForm, setPaymentForm] = useState({
    transactionId: '',
    transactionDate: '',
    transactionTime: '',
    transactionProof: null as File | null,
  })
  const [form, setForm] = useState<ContactFormState>({
    fullName: '',
    email: '',
    countryCode: '+91',
    mobileNumber: '',
    organization: '',
    designation: '',
    qualification: '',
    preferredBatch: '',
    message: '',
  })

  const indianTiers = useMemo(() => feeTiersForRegion(feeTiers, 'indian'), [feeTiers])
  const internationalTiers = useMemo(() => feeTiersForRegion(feeTiers, 'international'), [feeTiers])
  const availableParticipantRegions = useMemo(() => {
    if (config.participantRegion !== 'both') return [config.participantRegion]
    const regions: Array<'indian' | 'international'> = []
    if (indianTiers.length) regions.push('indian')
    if (internationalTiers.length) regions.push('international')
    return regions
  }, [config.participantRegion, indianTiers, internationalTiers])
  const activeRegion: ParticipantRegion =
    config.participantRegion === 'both'
      ? availableParticipantRegions.includes(participantRegion)
        ? participantRegion
        : availableParticipantRegions[0] || participantRegion
      : config.participantRegion

  const deliveryMode = deliveryModeProp ?? parseDeliveryMode('hybrid')
  const canPayWithPayPal =
    config.participantRegion !== 'indian' && shouldOfferPayPal('international', deliveryMode)
  const paymentMethods = REGISTRATION_PAYMENT_METHODS.filter(
    (method) => method.value !== 'paypal' || (activeRegion === 'international' && canPayWithPayPal),
  )

  const visibleTiers = useMemo(
    () => feeTiersForRegion(feeTiers, activeRegion),
    [feeTiers, activeRegion],
  )

  const selectedTier = useMemo(
    () => visibleTiers.find((tier) => tier.id === selectedTierId) || visibleTiers[0],
    [visibleTiers, selectedTierId],
  )

  const total = (selectedTier?.amount || 0) + (includeKit && includeKitOption ? kitPrice : 0)

  const paymentConfigForRegion = useMemo(
    () => ({
      ...config.payment,
      paymentMethods: filterPaymentMethodsByRegion(
        config.payment.paymentMethods,
        activeRegion === 'international' ? 'international' : 'indian',
      ),
    }),
    [config.payment, activeRegion],
  )

  const validate = () => {
    if (cmsFormOnly && !customSections.length) {
      setError('Registration form is not set up for this event yet. Please contact the organizer.')
      return false
    }

    if (!cmsFormOnly) {
      if (!form.fullName.trim()) {
        setError('Please enter your full name.')
        return false
      }
      if (!isValidEmail(form.email)) {
        setError('Please enter a valid email address.')
        return false
      }
      if (!isValidPhoneNumber(`${form.countryCode} ${form.mobileNumber}`)) {
        setError('Please enter a valid mobile number with its country code.')
        return false
      }
    }

    if (!requestOnly && config.requireAgreement && !agreedToTerms) {
      setError('Please read and accept the registration instructions.')
      return false
    }

    if (isPaid && visibleTiers.length > 0 && !selectedTier) {
      setError('Please select a registration category.')
      return false
    }
    if (isPaid && !visibleTiers.length) {
      setError('No registration categories are configured for this participant group.')
      return false
    }

    const customError = validateCustomResponses(customSections, customResponses, customFiles)
    if (customError) {
      setError(customError)
      return false
    }

    if (showPayment) {
      if (!paymentMethod) {
        setError('Please select the payment method you used.')
        return false
      }
      if (!paymentForm.transactionId.trim()) {
        setError('Please enter your transaction reference.')
        return false
      }
      if (!isValidCalendarDate(paymentForm.transactionDate)) {
        setError('Please choose a valid transaction date.')
        return false
      }
      if (!paymentForm.transactionTime) {
        setError('Please enter the transaction time.')
        return false
      }
      if (!paymentForm.transactionProof) {
        setError('Please upload your payment screenshot / proof.')
        return false
      }
    }

    if (turnstileRequired && !turnstileToken) {
      setError('Please complete the security check.')
      return false
    }

    setError('')
    return true
  }

  const submitEventForm = async () => {
    if (!submitEndpoint || !eventSlug) return
    const body = new FormData()
    body.set('eventSlug', eventSlug)
    body.set('registrationCategoryId', selectedTier?.id || '')
    body.set('participantRegion', activeRegion === 'international' ? 'international' : 'indian')
    body.set('includeKit', String(includeKit))
    body.set('agreedToTerms', String(agreedToTerms))
    body.set('paymentMode', paymentMode)
    body.set('paymentMethod', paymentMethod)

    Object.entries(customResponses).forEach(([key, value]) => {
      body.set(`custom_${key}`, value)
    })
    Object.entries(customFiles).forEach(([key, file]) => {
      if (file) body.set(`customFile_${key}`, file)
    })

    if (paymentForm.transactionId) body.set('transactionId', paymentForm.transactionId.trim())
    if (paymentForm.transactionDate) body.set('transactionDate', paymentForm.transactionDate)
    if (paymentForm.transactionTime) body.set('transactionTime', paymentForm.transactionTime)
    if (paymentForm.transactionProof) body.set('transactionProof', paymentForm.transactionProof)
    if (turnstileToken) body.set('turnstileToken', turnstileToken)

    const res = await fetch(submitEndpoint, { method: 'POST', body })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Unable to submit registration')
    router.push(data.redirectTo || confirmationPath(String(data.registrationId)))
  }

  const submitCourseForm = async () => {
    if (!initiateEndpoint || !buildInitiatePayload) return

    const res = await fetch(initiateEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...buildInitiatePayload({
          form: {
            ...form,
            fullName: form.fullName.trim(),
            email: normalizeEmail(form.email),
            countryCode: form.countryCode.trim(),
            mobileNumber: form.mobileNumber.trim(),
          },
          selectedTier,
          participantRegion: activeRegion === 'international' ? 'international' : 'indian',
          customResponses,
          includeKit,
          agreedToTerms,
        }),
        turnstileToken: turnstileToken || undefined,
      }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Unable to submit registration')

    const registrationId = String(data.registrationId)
    if (!showPayment || data.isFree) {
      router.push(data.redirectTo || confirmationPath(registrationId))
      return
    }

    if (!completeEndpoint) {
      router.push(confirmationPath(registrationId))
      return
    }

    const body = new FormData()
    body.set('registrationId', registrationId)
    if (data.confirmationToken) body.set('token', String(data.confirmationToken))
    body.set('transactionId', paymentForm.transactionId.trim())
    body.set('paymentMode', paymentMode)
    body.set('paymentMethod', paymentMethod)
    body.set('transactionDate', paymentForm.transactionDate)
    body.set('transactionTime', paymentForm.transactionTime)
    if (paymentForm.transactionProof) body.set('transactionProof', paymentForm.transactionProof)
    if (turnstileToken) body.set('turnstileToken', turnstileToken)

    const completeRes = await fetch(completeEndpoint, { method: 'POST', body })
    const completeData = await completeRes.json()
    if (!completeRes.ok) throw new Error(completeData.error || 'Unable to submit payment details')
    router.push(completeData.redirectTo || confirmationPath(registrationId))
  }

  const handleSubmit = async () => {
    if (!validate()) return
    setLoading(true)
    setError('')
    try {
      if (submitEndpoint) {
        await submitEventForm()
      } else {
        await submitCourseForm()
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Something went wrong'
      if (/security verification failed/i.test(message)) {
        setTurnstileToken(null)
        setTurnstileWidgetKey((key) => key + 1)
        setError(
          'Security check could not be verified. Your form details are still here—complete the refreshed check and submit again.',
        )
      } else {
        setError(message)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-16 py-10">
      <div className="text-xs text-slate-500 flex gap-2 items-center mb-6">
        <Link href={backLink.href} className="hover:text-brand-600">
          ← {backLink.label}
        </Link>
        <span>/</span>
        <span className="text-slate-700">Registration</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr] items-start">
        {sidebar || (instructionsInSidebar && config.requireAgreement) ? (
          <aside className="order-2 space-y-4 lg:order-1">
            {sidebar}
            {instructionsInSidebar && config.requireAgreement ? (
              <section className="hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 lg:block">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    Registration Instructions
                  </h3>
                  <p className="mt-1 text-sm text-red-600 font-semibold">
                    Please read carefully before filling the form.
                  </p>
                </div>
                <div className="max-h-[28rem] overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700 whitespace-pre-line">
                  {config.instructions}
                </div>
                <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                  />
                  <span>
                    I have read and agree to the Registration Instructions, Terms & Conditions,
                    Privacy Policy, and Refund/Cancellation Policy of {organizationName}.
                  </span>
                </label>
              </section>
            ) : null}
          </aside>
        ) : null}

        <main className="order-1 space-y-5 lg:order-2">
          {!requestOnly && config.requireAgreement && (
            <section
              className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 ${instructionsInSidebar ? 'lg:hidden' : ''}`}
            >
              <div>
                <h3 className="font-extrabold text-slate-900 text-xl">
                  {instructionsInSidebar
                    ? 'Registration Instructions'
                    : '1. Registration Instructions'}
                </h3>
                <p className="mt-2 text-sm text-red-600 font-semibold">
                  Please read carefully before filling the form.
                </p>
              </div>
              <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700 whitespace-pre-line">
                {config.instructions}
              </div>
              <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                />
                <span>
                  I have read and agree to the Registration Instructions, Terms & Conditions,
                  Privacy Policy, and Refund/Cancellation Policy of {organizationName}.
                </span>
              </label>
            </section>
          )}

          {!cmsFormOnly && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
              <h3 className="font-extrabold text-slate-900">Your details</h3>
              <input
                className={inputClass}
                placeholder="Full Name *"
                name="fullName"
                autoComplete="name"
                required
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  className={inputClass}
                  placeholder="Email *"
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  maxLength={254}
                  required
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                />
                <div className="flex gap-2">
                  <CountryCodeSelect
                    className="h-11 w-28"
                    value={form.countryCode}
                    onChange={(countryCode) => setForm((p) => ({ ...p, countryCode }))}
                  />
                  <input
                    className="h-11 flex-1 rounded-xl border border-slate-200 px-3 text-sm"
                    placeholder="Mobile Number *"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    maxLength={24}
                    required
                    value={form.mobileNumber}
                    onChange={(e) => setForm((p) => ({ ...p, mobileNumber: e.target.value }))}
                  />
                </div>
              </div>
              {variant === 'course' && (
                <>
                  <input
                    className={inputClass}
                    placeholder="Organization"
                    value={form.organization}
                    onChange={(e) => setForm((p) => ({ ...p, organization: e.target.value }))}
                  />
                  <textarea
                    className={`${inputClass} min-h-24 py-3`}
                    placeholder="Message (optional)"
                    value={form.message}
                    onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                  />
                </>
              )}
            </section>
          )}

          {customSections.length > 0 ? (
            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 px-1">
                {cmsFormOnly
                  ? config.requireAgreement
                    ? '2. Your details'
                    : '1. Your details'
                  : 'Additional information'}
              </h3>
              <DynamicFormFields
                sections={customSections}
                values={customResponses}
                files={customFiles}
                onChange={(name, value) =>
                  setCustomResponses((prev) => ({ ...prev, [name]: value }))
                }
                onFileChange={(name, file) => setCustomFiles((prev) => ({ ...prev, [name]: file }))}
                disabled={loading}
              />
            </div>
          ) : cmsFormOnly ? (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              Registration fields have not been added in the CMS for this event yet. Please contact
              AFRS support.
            </section>
          ) : null}

          {!requestOnly && visibleTiers.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
              <h3 className="font-extrabold text-slate-900">
                {isPaid ? 'Registration fees' : 'Registration category'}
              </h3>
              {config.participantRegion === 'both' && availableParticipantRegions.length > 1 && (
                <div className="flex flex-wrap gap-2" aria-label="Participant group">
                  {availableParticipantRegions.map((region) => (
                    <button
                      type="button"
                      key={region}
                      onClick={() => setParticipantRegion(region)}
                      aria-pressed={activeRegion === region}
                      className={`rounded-lg border px-4 py-2 text-sm font-semibold ${activeRegion === region ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600'}`}
                    >
                      {region === 'indian' ? 'Indian participants' : 'International participants'}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                {visibleTiers.map((tier) => (
                  <button
                    type="button"
                    key={tier.id}
                    onClick={() => setSelectedTierId(tier.id)}
                    className={`text-left rounded-xl border p-4 ${selectedTierId === tier.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200'}`}
                  >
                    <p className="font-bold text-slate-800 text-sm">{tier.label}</p>
                    {tier.description ? (
                      <p className="text-xs text-slate-500">{tier.description}</p>
                    ) : null}
                    <p className="mt-2 text-xl font-extrabold text-brand-700">
                      {isPaid ? formatFeeAmount(tier.amount, tier.currency) : 'Free'}
                    </p>
                  </button>
                ))}
              </div>
              {includeKitOption && isPaid && (
                <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm">
                  <input
                    type="checkbox"
                    checked={includeKit}
                    onChange={(e) => setIncludeKit(e.target.checked)}
                  />
                  Include Workshop Kit (+{formatFeeAmount(kitPrice, 'INR')})
                </label>
              )}
            </section>
          )}

          {showPayment && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
              <div>
                <h3 className="font-extrabold text-slate-900 text-xl">Payment</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Pay using the details below, then fill in your transaction details and upload
                  proof. You can also upload any screenshots requested above in the same submission.
                </p>
              </div>

              <PaymentInstructionsPanel
                config={paymentConfigForRegion}
                amount={total}
                currency={selectedTier?.currency || 'INR'}
                participantRegion={activeRegion === 'international' ? 'international' : 'indian'}
                deliveryMode={deliveryMode}
              />

              <label className="block space-y-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Payment method used *
                </span>
                <select
                  name="paymentMethod"
                  value={paymentMethod === 'paypal' && activeRegion !== 'international' ? '' : paymentMethod}
                  required
                  onChange={(event) => {
                    const value = event.target.value
                    if (!isRegistrationPaymentMethod(value)) {
                      setPaymentMethod('')
                      return
                    }

                    setPaymentMethod(value)
                    setPaymentMode(paymentModeForMethod(value))
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
                >
                  <option value="" disabled>
                    Select how you paid
                  </option>
                  {paymentMethods.map((method) => (
                    <option key={method.value} value={method.value}>
                      {method.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-bold uppercase tracking-wide text-slate-500 sm:col-span-2">
                  Transaction / UPI reference *
                  <input
                    className={`${inputClass} mt-2`}
                    value={paymentForm.transactionId}
                    onChange={(e) =>
                      setPaymentForm((p) => ({ ...p, transactionId: e.target.value }))
                    }
                  />
                </label>
                <label className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Transaction date *
                  <input
                    type="date"
                    max={localDateInputValue()}
                    className={`${inputClass} mt-2`}
                    required
                    value={paymentForm.transactionDate}
                    onChange={(e) =>
                      setPaymentForm((p) => ({ ...p, transactionDate: e.target.value }))
                    }
                  />
                </label>
                <label className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Transaction time *
                  <input
                    type="time"
                    className={`${inputClass} mt-2`}
                    required
                    value={paymentForm.transactionTime}
                    onChange={(e) =>
                      setPaymentForm((p) => ({ ...p, transactionTime: e.target.value }))
                    }
                  />
                </label>
                <label className="text-xs font-bold uppercase tracking-wide text-slate-500 sm:col-span-2">
                  Upload payment screenshot *
                  <input
                    type="file"
                    accept={DEFAULT_UPLOAD_ACCEPT}
                    className={`${inputClass} mt-2`}
                    required
                    onChange={(e) =>
                      setPaymentForm((p) => ({
                        ...p,
                        transactionProof: e.target.files?.[0] || null,
                      }))
                    }
                  />
                  <span className="mt-1 block text-[11px] font-normal normal-case tracking-normal text-slate-500">
                    {UPLOAD_HINT}
                  </span>
                </label>
              </div>
            </section>
          )}

          {requestOnly && (
            <section className="rounded-2xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-950">
              <h3 className="font-extrabold">Request a place — no payment now</h3>
              <p className="mt-1 leading-6">
                Submit your interest and our team will contact you when the batch schedule is
                confirmed. Please do not make a payment until you receive the schedule and payment
                instructions from AFRS.
              </p>
            </section>
          )}

          {error && (
            <p className="text-sm text-rose-600" role="alert" aria-live="assertive">
              {error}
            </p>
          )}

          <TurnstileField key={turnstileWidgetKey} onTokenChange={setTurnstileToken} />

          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              {requestOnly ? (
                <>
                  <p className="text-xs text-slate-500">PAYMENT</p>
                  <p className="text-lg font-extrabold text-slate-900">Not due now</p>
                </>
              ) : (
                <>
                  <p className="text-xs text-slate-500">TOTAL</p>
                  <p className="text-3xl font-extrabold text-slate-900">
                    {isPaid ? formatFeeAmount(total, selectedTier?.currency || 'INR') : 'Free'}
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading || (turnstileRequired && !turnstileToken)}
              className="h-12 px-8 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold disabled:opacity-60"
            >
              {loading ? 'Submitting…' : requestOnly ? 'Submit request' : 'Submit registration'}
            </button>
          </div>
        </main>
      </div>
    </div>
  )
}
