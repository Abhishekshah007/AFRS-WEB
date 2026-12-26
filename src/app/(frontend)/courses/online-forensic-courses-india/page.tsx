import {
  AcrossIndiaCard,
  AcrossIndiaSection,
  AcrossIndiaView,
} from '@/components/across-india/AcrossIndiaView'
import { OpenOnlineCourses } from '@/components/across-india/OpenOnlineCourses'
import { getEducationCategories, getTrainingCategories } from '@/components/programmes/catalog'
import { JsonLd } from '@/components/seo/JsonLd'
import { DEFAULT_AFRS_EMAIL, DEFAULT_SITE_ADDRESS } from '@/data/defaults/siteContact'
import { formatEventDate } from '@/lib/cms'
import { eventSchedule } from '@/lib/events/schedule'
import { getPayloadClient } from '@/lib/payload'
import { fetchActiveEvents } from '@/lib/queries/events'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { breadcrumbList, faqPage, withContext } from '@/lib/seo/schema'
import { COURSES_IN_INDIA_PATH, SERVICES_IN_INDIA_PATH } from '@/lib/seo/searchTitles'
import { absoluteUrl, getSiteUrl } from '@/lib/seo/site'
import type { SiteSetting } from '@/payload-types'
import type { Metadata } from 'next'

/** Refreshed when events or programmes are saved; once a day as a safety net. */
export const revalidate = 86400

const TITLE = 'Online Forensic Science Courses Across India'

export const metadata: Metadata = buildPageMetadata({
  title: TITLE,
  description:
    'Study forensic science online from any state in India. Live classes, internships and certificate courses by AFRS, with batches open for registration now.',
  path: COURSES_IN_INDIA_PATH,
})

const FAQS = [
  {
    q: 'I live in another state. Can I join?',
    a: 'Yes. Online courses are open to students from every state and union territory in India. You do not need to travel to Indore.',
  },
  {
    q: 'How do the online classes work?',
    a: 'Classes are held live on Google Meet. The dates and timings are given on the page of each course.',
  },
  {
    q: 'Will I get a certificate?',
    a: 'Yes, certificates are issued after you successfully complete the programme.',
  },
  {
    q: 'What is the fee?',
    a: 'The fee is different for each course. Open the course page to see the current fee and register.',
  },
  {
    q: 'Can I do practical laboratory training?',
    a: 'Yes. Lab-based training and internships take place at the AFSL laboratory in Indore, so you need to come in person for those.',
  },
]

export default async function OnlineForensicCoursesIndiaPage() {
  const payload = await getPayloadClient()
  const [siteData, events, education, training] = await Promise.all([
    payload.findGlobal({ slug: 'siteSettings', depth: 0, overrideAccess: false }),
    fetchActiveEvents(payload, { limit: 50, depth: 0, openOnly: true }),
    getEducationCategories(),
    getTrainingCategories(),
  ])
  const site = siteData as SiteSetting

  const onlineEvents = events.docs.filter((evt) => evt.slug && evt.mode === 'online')
  const programmes = [
    ...education.map((category) => ({ ...category, kind: 'education' })),
    ...training.map((category) => ({ ...category, kind: 'training' })),
  ]

  return (
    <>
      <JsonLd
        data={withContext([
          breadcrumbList([
            { name: 'Home', path: '/' },
            { name: 'Courses', path: '/courses' },
            { name: TITLE, path: COURSES_IN_INDIA_PATH },
          ]),
          ...(onlineEvents.length
            ? [
                {
                  '@type': 'ItemList',
                  name: TITLE,
                  itemListElement: onlineEvents.map((evt, index) => ({
                    '@type': 'ListItem',
                    position: index + 1,
                    item: {
                      '@type': 'Course',
                      name: evt.title.trim(),
                      description: evt.excerpt || evt.title.trim(),
                      url: absoluteUrl(`/events/${evt.slug}`),
                      provider: { '@id': `${getSiteUrl()}/#organization` },
                      hasCourseInstance: {
                        '@type': 'CourseInstance',
                        courseMode: 'Online',
                        startDate: evt.startDate,
                        ...(evt.endDate ? { endDate: evt.endDate } : {}),
                      },
                    },
                  })),
                },
              ]
            : []),
          faqPage(FAQS),
        ])}
      />
      <AcrossIndiaView
        eyebrow="AFRS online learning"
        title="Online forensic science courses, open to all of India"
        intro="Learn forensic science from home, in any state. AFRS runs live online courses, internships and workshops for students and working professionals."
        primaryAction={{ label: 'See open courses', href: '#open-courses' }}
        secondaryAction={{ label: 'Ask a question', href: '/contact' }}
        stepsTitle="How to join from your state"
        steps={[
          {
            title: 'Choose a course',
            text: 'Open a course to read its topics, dates, timings and fee.',
          },
          {
            title: 'Register online',
            text: 'Fill in the registration form and complete the payment step on this website.',
          },
          {
            title: 'Join the live class',
            text: 'Attend on your phone or computer. Your certificate is issued after you complete the programme.',
          },
        ]}
        faqs={FAQS}
        contact={{
          phone: site?.phone || '+91-9926692487',
          email: site?.email || DEFAULT_AFRS_EMAIL,
          address: site?.address?.trim() || DEFAULT_SITE_ADDRESS,
        }}
        related={{
          text: 'Need a forensic expert for a case?',
          link: { label: 'See forensic services across India', href: SERVICES_IN_INDIA_PATH },
        }}
      >
        <div id="open-courses" className="scroll-mt-24">
          <AcrossIndiaSection
            title="Online courses open for registration"
            intro="These batches are taught fully online, so you can join from anywhere."
          >
            <OpenOnlineCourses
              courses={onlineEvents.map((evt) => ({
                slug: evt.slug as string,
                title: evt.title.trim(),
                note: `Online · Starts ${formatEventDate(evt.startDate)}`,
                schedule: eventSchedule(evt),
              }))}
            />
          </AcrossIndiaSection>
        </div>
        <div className="border-t border-slate-200">
          <AcrossIndiaSection
            title="All training and internship options"
            intro="Online and lab-based programmes run through the year."
          >
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {programmes.map((category) => (
                <li key={`${category.kind}-${category.slug}`}>
                  <AcrossIndiaCard
                    title={category.title}
                    text={category.summary}
                    href={`/courses/${category.kind}/${category.slug}`}
                  />
                </li>
              ))}
            </ul>
          </AcrossIndiaSection>
        </div>
      </AcrossIndiaView>
    </>
  )
}
