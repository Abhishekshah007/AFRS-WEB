'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'

import { isEventRegistrationOpen, type EventSchedule } from '@/lib/events/schedule'
import { useClientNow } from '@/lib/events/useClientNow'

/**
 * The registration page is cached until the event is edited. If its registration window
 * has closed since, show that instead of a form that the server would reject on submit.
 * (The submit API re-checks the dates either way.)
 */
export function EventRegistrationGate({
  schedule,
  eventSlug,
  eventTitle,
  children,
}: {
  schedule: EventSchedule
  eventSlug: string
  eventTitle: string
  children: ReactNode
}) {
  const now = useClientNow()
  if (!now || isEventRegistrationOpen(schedule, now)) return <>{children}</>

  return (
    <section className="mx-auto max-w-xl px-6 py-24 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Registration closed</p>
      <h1 className="mt-3 text-2xl font-extrabold text-slate-900">{eventTitle}</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-600">
        Registration for this event has closed. See the event page for details, or browse
        programmes that are open now.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href={`/events/${eventSlug}`}
          className="inline-flex h-11 items-center rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700"
        >
          View event
        </Link>
        <Link
          href="/courses/events"
          className="inline-flex h-11 items-center rounded-xl border border-slate-200 px-6 text-sm font-bold text-slate-700 hover:border-brand-300"
        >
          Open programmes
        </Link>
      </div>
    </section>
  )
}
