import Link from 'next/link'
import type { ReactNode } from 'react'

export type AcrossIndiaLink = { label: string; href: string }

export type AcrossIndiaViewProps = {
  eyebrow: string
  title: string
  intro: string
  primaryAction: AcrossIndiaLink
  secondaryAction: AcrossIndiaLink
  steps: { title: string; text: string }[]
  stepsTitle: string
  faqs: { q: string; a: string }[]
  contact: { phone: string; email: string; address: string }
  related: { text: string; link: AcrossIndiaLink }
  children: ReactNode
}

const CONTAINER = 'mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8'
const HEADING = 'text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]'

/** Shared layout of the two "across India" landing pages (services and online courses). */
export function AcrossIndiaView({
  eyebrow,
  title,
  intro,
  primaryAction,
  secondaryAction,
  steps,
  stepsTitle,
  faqs,
  contact,
  related,
  children,
}: AcrossIndiaViewProps) {
  return (
    <div className="bg-white">
      <section className="bg-brand py-16 text-white md:py-20">
        <div className={CONTAINER}>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#F2D9A0]">{eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-[1.12] tracking-tight text-balance text-white sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80">{intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={primaryAction.href}
              className="inline-flex min-h-12 items-center rounded-lg bg-[#F2D9A0] px-6 text-sm font-bold text-[#3B010B] transition hover:bg-white"
            >
              {primaryAction.label}
            </Link>
            <Link
              href={secondaryAction.href}
              className="inline-flex min-h-12 items-center rounded-lg border border-white/40 px-6 text-sm font-bold text-white transition hover:bg-white/10"
            >
              {secondaryAction.label}
            </Link>
          </div>
        </div>
      </section>

      {children}

      <section className="bg-brand-soft py-14 md:py-16">
        <div className={CONTAINER}>
          <h2 className={HEADING}>{stepsTitle}</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <span className="text-sm font-extrabold text-[#75162D]">Step {index + 1}</span>
                <h3 className="mt-2 text-base font-bold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-14 md:py-16">
        <div className={`${CONTAINER} grid gap-10 lg:grid-cols-[1.5fr_1fr]`}>
          <div>
            <h2 className={HEADING}>Common questions</h2>
            <dl className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
              {faqs.map((faq) => (
                <div key={faq.q} className="py-5">
                  <dt className="font-bold text-slate-900">{faq.q}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-slate-600">{faq.a}</dd>
                </div>
              ))}
            </dl>
          </div>
          <aside className="h-fit rounded-2xl bg-brand-soft p-6 text-sm text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">Contact and offices</h2>
            <address className="mt-3 space-y-3 not-italic leading-relaxed">
              <p className="whitespace-pre-line">{contact.address}</p>
              <p>
                <a
                  href={`tel:${contact.phone.replace(/\s/g, '')}`}
                  className="font-bold text-[#75162D] hover:underline"
                >
                  {contact.phone}
                </a>
              </p>
              <p>
                <a
                  href={`mailto:${contact.email}`}
                  className="break-all font-bold text-[#75162D] hover:underline"
                >
                  {contact.email}
                </a>
              </p>
            </address>
            <p className="mt-5 border-t border-slate-300/60 pt-5">
              {related.text}{' '}
              <Link href={related.link.href} className="font-bold text-[#75162D] underline">
                {related.link.label}
              </Link>
            </p>
          </aside>
        </div>
      </section>
    </div>
  )
}

/** One content section of an "across India" page. */
export function AcrossIndiaSection({
  title,
  intro,
  children,
}: {
  title: string
  intro?: string
  children: ReactNode
}) {
  return (
    <section className="py-14 md:py-16">
      <div className={CONTAINER}>
        <h2 className={HEADING}>{title}</h2>
        {intro ? (
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {intro}
          </p>
        ) : null}
        <div className="mt-8">{children}</div>
      </div>
    </section>
  )
}

export function AcrossIndiaCard({
  title,
  text,
  href,
  note,
}: {
  title: string
  text?: string
  href: string
  note?: string
}) {
  return (
    <Link
      href={href}
      className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-[#75162D] hover:shadow-md"
    >
      <h3 className="text-base font-bold leading-snug text-slate-900">{title}</h3>
      {note ? <p className="mt-2 text-xs font-bold text-[#75162D]">{note}</p> : null}
      {text ? (
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{text}</p>
      ) : null}
    </Link>
  )
}
