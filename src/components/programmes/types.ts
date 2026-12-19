import type { EventSchedule } from '@/lib/events/schedule'

export type EducationProgramme = {
  id: string
  icon: string
  title: string
  description: string
  href: string
}

export type TrainingOption = {
  id: string
  slug: string
  icon: string
  title: string
  summary: string
  tag: string
  tagTone: 'blue' | 'green' | 'purple' | 'orange' | 'slate'
  href: string
}

export type HubEventCard = {
  id: string
  slug: string
  title: string
  description: string
  eventType: string
  eventTypeLabel: string
  eventNature: 'national' | 'international'
  startDate: string
  visualTone: 'blue' | 'orange' | 'purple'
  visualIcon: string
  /** CMS event poster/banner — shown with object-contain so full artwork is visible. */
  bannerUrl?: string
  /** Registration state when the page was built; `schedule` lets the browser re-check it. */
  registrationOpen?: boolean | null
  /** Event dates (CMS events only), so cached pages show the current state. */
  schedule?: EventSchedule
}

export type ResourcePerson = {
  id: string
  /** Profile URL segment; only CMS people have one (demo fallbacks do not). */
  slug?: string
  name: string
  title: string
  photoUrl?: string
  initials: string
  bio?: string | null
}

export type ArchiveItem = {
  label: string
  count: string
  href: string
}

export type GalleryThumb = {
  id: string
  src: string
  alt: string
}
