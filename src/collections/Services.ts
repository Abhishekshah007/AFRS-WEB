import type { CollectionConfig } from 'payload'

import { editorManagedPublishedAccess } from '../access'
import { ADMIN_GROUPS } from '../config/adminGroups'
import { contentRichTextField, excerptField, slugField } from '../fields'
import { blackWhiteImageField } from '../fields/photoPair'
import { orderField, publishedField } from '../fields/publishing'

export const Services: CollectionConfig = {
  slug: 'services',
  labels: {
    singular: 'Service listing',
    plural: 'Service listings',
  },
  access: editorManagedPublishedAccess,
  admin: {
    group: ADMIN_GROUPS.CONTENT,
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'published', 'order'],
    description:
      'Each listing becomes a forensic / AFSL service page. Use Services page (AFSL) for the landing-page copy.',
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField(),
    { name: 'icon', type: 'upload', relationTo: 'media' },
    {
      name: 'banner',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Wide photo (1920 × 1080 px) at the top of the service page and on its card.',
      },
    },
    blackWhiteImageField('bannerBw'),
    {
      name: 'overviewImage',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description:
          'Image for the “What is …?” section on the service detail page (right column). Falls back to Banner if empty.',
      },
    },
    excerptField({ description: 'Short summary shown in cards.' }),
    contentRichTextField(),
    {
      name: 'category',
      type: 'select',
      options: [
        { label: 'Forensic Service', value: 'forensicService' },
        { label: 'Laboratory', value: 'laboratory' },
        { label: 'Training', value: 'training' },
        { label: 'Consultancy', value: 'consultancy' },
      ],
    },
    {
      name: 'helpHeading',
      type: 'text',
      defaultValue: 'How We Can Help',
      admin: {
        description: 'Heading for the capability rows on the service detail page.',
      },
    },
    {
      name: 'helpIntro',
      type: 'textarea',
      admin: {
        description: 'Optional intro paragraph shown under the heading.',
      },
    },
    {
      name: 'features',
      type: 'array',
      label: 'How We Can Help',
      labels: {
        singular: 'Capability',
        plural: 'How We Can Help',
      },
      admin: {
        description:
          'Each item is a full-width row: content on the left and thumbnail on the right.',
        initCollapsed: true,
      },
      fields: [
        { name: 'featureTitle', type: 'text', required: true, label: 'Title' },
        {
          name: 'featureDescription',
          type: 'textarea',
          label: 'Description',
          admin: {
            description:
              'Plain text or basic HTML. Links work, for example: <a href="/contact">Click here</a>',
          },
        },
        {
          name: 'featurePoints',
          type: 'textarea',
          label: 'Key points',
          admin: {
            description: 'Optional supporting points. Enter one point per line.',
          },
        },
        {
          name: 'featureIcon',
          type: 'upload',
          relationTo: 'media',
          label: 'Thumbnail',
          admin: {
            description: 'Image shown on the right side of this row.',
          },
        },
      ],
    },
    publishedField({
      description:
        'Required for this service to appear on /services and to get its own public page at /services/your-slug.',
    }),
    orderField(),
  ],
}
