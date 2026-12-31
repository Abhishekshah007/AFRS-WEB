import type { GlobalConfig } from 'payload'

import { editorManagedGlobalAccess } from '../access'
import { ADMIN_GROUPS } from '../config/adminGroups'
import { aboutPageSectionFields } from '../fields/aboutPage'
import { blackWhiteImageField, photoPairField } from '../fields/photoPair'

export const AboutPage: GlobalConfig = {
  slug: 'aboutPage',
  label: 'About page',
  access: editorManagedGlobalAccess,
  admin: {
    group: ADMIN_GROUPS.PAGES,
    description: 'About page hero image and all section copy (story, vision, mission, and more).',
  },
  fields: [
    {
      name: 'hero',
      type: 'group',
      fields: [
        { name: 'heroImage', type: 'upload', relationTo: 'media' },
        blackWhiteImageField('heroImageBw'),
      ],
    },
    photoPairField('purposePhoto', 'Our Purpose photo'),
    {
      name: 'sectionText',
      type: 'group',
      admin: { description: 'Headings, body copy, and lists for the About page.' },
      fields: aboutPageSectionFields(),
    },
  ],
}
