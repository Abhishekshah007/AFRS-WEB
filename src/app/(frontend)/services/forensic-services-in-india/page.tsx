import {
  AcrossIndiaCard,
  AcrossIndiaSection,
  AcrossIndiaView,
} from '@/components/across-india/AcrossIndiaView'
import { JsonLd } from '@/components/seo/JsonLd'
import { getServicesPageData } from '@/lib/queries/services'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { breadcrumbList, faqPage, withContext } from '@/lib/seo/schema'
import { COURSES_IN_INDIA_PATH, SERVICES_IN_INDIA_PATH } from '@/lib/seo/searchTitles'
import { absoluteUrl, getSiteUrl } from '@/lib/seo/site'
import type { Metadata } from 'next'

/** Refreshed when services are saved; once a day as a safety net. */
export const revalidate = 86400

const TITLE = 'Forensic Services Across India'

export const metadata: Metadata = buildPageMetadata({
  title: 'Forensic Services Across India: Lab & Expert Opinion',
  description:
    'Need a forensic expert or laboratory? AFSL, Indore takes fingerprint, handwriting, document, digital, audio and video enquiries from every state in India.',
  path: SERVICES_IN_INDIA_PATH,
})

const FAQS = [
  {
    q: 'I live in another state. Can I use your forensic services?',
    a: 'Yes. AFSL takes enquiries from every state and union territory in India. Our laboratory is in Indore, Madhya Pradesh. Tell us your location in the enquiry and our team will explain how your case can be handled.',
  },
  {
    q: 'Who can ask for a forensic examination or opinion?',
    a: 'Individuals, advocates, companies, insurers, institutions and investigating officers can all send an enquiry.',
  },
  {
    q: 'Should I send documents, devices or other evidence straight away?',
    a: 'No. Please contact us first and keep the original evidence safe and unchanged. Our team will tell you what is needed and how to hand it over.',
  },
  {
    q: 'How much does an examination cost, and how long does it take?',
    a: 'It depends on the type of examination and the amount of material. Share your case details and our team will confirm the fee and time before any work begins.',
  },
]

export default async function ForensicServicesInIndiaPage() {
  const { catalogItems, site } = await getServicesPageData()
  const services = catalogItems.filter((item) => item.slug)

  return (
    <>
      <JsonLd
        data={withContext([
          breadcrumbList([
            { name: 'Home', path: '/' },
            { name: 'Forensic Services', path: '/services' },
            { name: TITLE, path: SERVICES_IN_INDIA_PATH },
          ]),
          {
            '@type': 'Service',
            name: TITLE,
            url: absoluteUrl(SERVICES_IN_INDIA_PATH),
            serviceType: 'Forensic science laboratory service',
            provider: { '@id': `${getSiteUrl()}/#organization` },
            areaServed: { '@type': 'Country', name: 'India' },
            hasOfferCatalog: {
              '@type': 'OfferCatalog',
              name: 'Forensic services',
              itemListElement: services.map((item) => ({
                '@type': 'Offer',
                itemOffered: {
                  '@type': 'Service',
                  name: item.title,
                  url: absoluteUrl(`/services/${item.slug}`),
                },
              })),
            },
          },
          faqPage(FAQS),
        ])}
      />
      <AcrossIndiaView
        eyebrow="AFSL forensic laboratory"
        title="Forensic services for every state in India"
        intro="Looking for a forensic expert or laboratory and not sure whom to ask? AFSL works from Indore, Madhya Pradesh, and takes case enquiries from people, advocates, companies and institutions across India."
        primaryAction={{ label: 'Send a case enquiry', href: '/services#service-consult-form' }}
        secondaryAction={{
          label: `Call ${site.phone}`,
          href: `tel:${site.phone?.replace(/\s/g, '')}`,
        }}
        stepsTitle="How it works if you are outside Indore"
        steps={[
          {
            title: 'Tell us about your case',
            text: 'Call, email or fill in the enquiry form. Mention your city and state, and what you need examined.',
          },
          {
            title: 'We review it',
            text: 'A forensic specialist checks which examination fits and tells you what material is needed.',
          },
          {
            title: 'Agree the next step',
            text: 'We confirm the fee, the time needed and how the evidence should be handed over before work begins.',
          },
        ]}
        faqs={FAQS}
        contact={{
          phone: site.phone || '',
          email: site.labEmail || site.email || '',
          address: site.address || '',
        }}
        related={{
          text: 'Want to study forensic science?',
          link: { label: 'See online courses across India', href: COURSES_IN_INDIA_PATH },
        }}
      >
        <AcrossIndiaSection
          title="Which forensic service do you need?"
          intro="Choose a service to see what it covers and to ask an expert."
        >
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((item) => (
              <li key={item.id}>
                <AcrossIndiaCard
                  title={item.title}
                  text={item.desc}
                  href={`/services/${item.slug}`}
                />
              </li>
            ))}
          </ul>
        </AcrossIndiaSection>
      </AcrossIndiaView>
    </>
  )
}
