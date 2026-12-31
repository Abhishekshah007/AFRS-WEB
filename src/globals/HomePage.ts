import type { GlobalConfig } from 'payload'

import { editorManagedGlobalAccess } from '../access'
import { ADMIN_GROUPS } from '../config/adminGroups'
import { defaultHomeFaqs } from '../data/defaults/home'
import {
  homeAfslSectionField,
  homeImpactSectionField,
  homeInternshipSectionField,
  homeQuickLinksSectionField,
  homeTrainingSectionField,
  homeVideoSectionField,
} from '../fields/homeSections'
import { heroSlidesField, photoPairField } from '../fields/photoPair'
export const HomePage: GlobalConfig = {
  slug: 'homePage',
  label: 'Home page',
  access: editorManagedGlobalAccess,
  admin: {
    group: ADMIN_GROUPS.PAGES,
    description:
      'Every text, card, link and image on the Home page. Leave a field empty to show the built-in default.',
  },
  fields: [
    {
      // Unnamed tabs only group the admin form; stored data keeps the same shape.
      type: 'tabs',
      tabs: [
        {
          label: 'Hero & headings',
          fields: [
            {
              name: 'hero',
              type: 'group',
              fields: [
                {
                  name: 'title',
                  type: 'text',
                  required: true,
                  defaultValue: 'Where Evidence Speaks. Science Answers.',
                },
                {
                  name: 'description',
                  type: 'textarea',
                  defaultValue:
                    "India's premier hub for forensic education, research & professional services",
                },
                { name: 'primaryCTALabel', type: 'text', defaultValue: 'Explore Now' },
                { name: 'primaryCTAUrl', type: 'text', defaultValue: '/courses' },
                { name: 'secondaryCTALabel', type: 'text', defaultValue: 'Learn More' },
                { name: 'secondaryCTAUrl', type: 'text', defaultValue: '/about' },
                heroSlidesField,
                {
                  name: 'heroImage',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { description: 'Used only when there are no slideshow photos.' },
                },
              ],
            },
            photoPairField('aboutPhoto', 'About AFRS photo (below Events)'),
            {
              name: 'sectionText',
              type: 'group',
              admin: { description: 'Headings and body copy for home page sections only.' },
              fields: [
                {
                  name: 'featuredCardsHeading',
                  type: 'text',
                  defaultValue: 'Our Key Services & Programs',
                },
                {
                  name: 'servicesHeading',
                  type: 'text',
                  defaultValue: 'Our Key Services & Programs',
                },
                {
                  name: 'servicesDescription',
                  type: 'text',
                  defaultValue:
                    'Comprehensive forensic solutions tailored for academic growth and professional expertise.',
                },
                { name: 'eventsHeading', type: 'text', defaultValue: 'Upcoming Events' },
                {
                  name: 'eventsDescription',
                  type: 'text',
                  defaultValue: 'Join our forensic science training programs and workshops',
                },
                {
                  name: 'aboutHeading',
                  type: 'text',
                  defaultValue:
                    'Advancing Forensic Excellence Through Research, Education and Innovation.',
                },
                {
                  name: 'aboutDescription1',
                  type: 'textarea',
                  defaultValue:
                    'Applied Forensic Research Sciences (AFRS) is a dedicated platform committed to advancing education, research and professional development in the field of Forensic Science.',
                },
                {
                  name: 'aboutDescription2',
                  type: 'textarea',
                  defaultValue:
                    'We bridge the gap between academic theory and practical application, providing students and professionals with the tools they need to excel in the field of forensic investigation.',
                },
                { name: 'noticeBoardHeading', type: 'text', defaultValue: 'Notice Board' },
                {
                  name: 'noticeBoardDescription',
                  type: 'text',
                  defaultValue: 'Stay updated with AFRS announcements and publications.',
                },
                { name: 'faqHeading', type: 'text', defaultValue: 'Frequently Asked Questions' },
                {
                  name: 'faqDescription',
                  type: 'text',
                  defaultValue: 'Quick answers about programs, registration, and services.',
                },
              ],
            },
          ],
        },
        {
          label: 'Training & internship',
          fields: [homeTrainingSectionField, homeInternshipSectionField],
        },
        {
          label: 'Video & impact',
          fields: [homeVideoSectionField, homeImpactSectionField],
        },
        { label: 'AFSL block', fields: [homeAfslSectionField] },
        { label: 'Quick links', fields: [homeQuickLinksSectionField] },
        {
          label: 'FAQs',
          fields: [
            {
              name: 'faqs',
              type: 'array',
              admin: { description: 'Home page FAQ accordion and SEO FAQ schema.' },
              defaultValue: defaultHomeFaqs,
              fields: [
                { name: 'question', type: 'text', required: true },
                { name: 'answer', type: 'textarea', required: true },
              ],
            },
          ],
        },
      ],
    },
  ],
}
