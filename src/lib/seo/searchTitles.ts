/**
 * Search titles and descriptions for service and course pages. Editors write short names
 * in the CMS ("Fingerprint Analysis", "Online Training"); these add the words people type
 * into Google, without changing what the page itself shows.
 */

export const SERVICES_IN_INDIA_PATH = '/services/forensic-services-in-india'
export const COURSES_IN_INDIA_PATH = '/courses/online-forensic-courses-india'

/** Joins text and a closing sentence, shortening the text (at a word) so both fit. */
export function withClosing(text: string, closing: string, max = 160): string {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  const room = max - closing.length - 1
  if (!cleaned) return closing
  if (cleaned.length <= room) {
    return `${/[.!?]$/.test(cleaned) ? cleaned : `${cleaned}.`} ${closing}`.slice(0, max)
  }
  const cut = cleaned.slice(0, room - 1)
  const atWord = cut.slice(0, Math.max(cut.lastIndexOf(' '), 0)) || cut
  return `${atWord.replace(/[\s,;:–—-]+$/, '')}… ${closing}`
}

/** "Fingerprint Analysis" → "Fingerprint Analysis Services in India". */
export function serviceSearchTitle(title: string): string {
  const name = title.trim()
  if (/\bindia\b/i.test(name)) return name
  const namesItself = /service|certificate|program|opinion|project|consultancy|training/i.test(name)
  return `${name}${namesItself ? '' : ' Services'} in India`
}

export function serviceSearchDescription(text: string): string {
  return withClosing(text, 'AFSL Indore takes enquiries from across India.')
}

/** "Online Training" → "Online Training in Forensic Science". */
export function programmeSearchTitle(title: string): string {
  const name = title.trim()
  return /forensic/i.test(name) ? name : `${name} in Forensic Science`
}

/** Only programmes taught online are described as open to students anywhere in India. */
export function programmeSearchDescription(category: { slug: string; summary: string }): string {
  const isOnline = /(^|-)online(-|$)/.test(category.slug)
  return isOnline
    ? withClosing(category.summary, 'Join online from any state in India.')
    : withClosing(category.summary, 'By AFRS, Indore.')
}
