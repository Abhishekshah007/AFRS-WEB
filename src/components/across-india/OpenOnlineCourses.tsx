'use client'

import Link from 'next/link'
import { AcrossIndiaCard } from '@/components/across-india/AcrossIndiaView'
import { isEventRegistrationOpen, type EventSchedule } from '@/lib/events/schedule'
import { useClientNow } from '@/lib/events/useClientNow'

export type OpenOnlineCourse = {
  slug: string
  title: string
  note: string
  schedule: EventSchedule
}

/** The page is cached, so courses whose registration has since closed are dropped in the browser. */
export function OpenOnlineCourses({ courses }: { courses: OpenOnlineCourse[] }) {
  const now = useClientNow()
  const open = now
    ? courses.filter((course) => isEventRegistrationOpen(course.schedule, now))
    : courses

  if (open.length === 0) {
    return (
      <p className="text-sm text-slate-600">
        No online batch is open for registration right now.{' '}
        <Link href="/courses/events" className="font-bold text-[#75162D] underline">
          See all events
        </Link>
      </p>
    )
  }

  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {open.map((course) => (
        <li key={course.slug}>
          <AcrossIndiaCard
            title={course.title}
            note={course.note}
            href={`/events/${course.slug}`}
          />
        </li>
      ))}
    </ul>
  )
}
