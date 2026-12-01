import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { editorManagedPublishedAccess } from '../access'
import { ADMIN_GROUPS } from '../config/adminGroups'
import { featuredField, orderField, publishedField } from '../fields/publishing'
import {
  GALLERY_BRANDS,
  GALLERY_CATEGORIES,
  GALLERY_EXAM_PROGRAMS,
} from '../lib/gallery/constants'

/**
 * Gallery albums: one entry per occasion (event, visit, training batch…) holding any
 * number of photos. Staff select several photos at once in "Photos" (bulk upload), so a
 * monthly set of 5–6 photos is a single entry. Older single-photo entries keep working:
 * the cover photo counts as the album's first photo.
 */
export const GalleryItems: CollectionConfig = {
  slug: 'galleryItems',
  labels: {
    singular: 'Gallery album',
    plural: 'Gallery',
  },
  access: editorManagedPublishedAccess,
  defaultSort: '-eventDate',
  admin: {
    group: ADMIN_GROUPS.CONTENT,
    useAsTitle: 'title',
    defaultColumns: ['title', 'eventDate', 'location', 'category', 'brand', 'published'],
    listSearchableFields: ['title', 'location', 'label'],
    description:
      'One album per occasion (event, lab visit, training…). In "Photos", choose "Create new" and drop all the photos at once. Newest albums show first on the Gallery page.',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      admin: { description: 'e.g. "Winter Forensic Internship 2026". Shown on the album and used as photo alt text.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'eventDate',
          type: 'date',
          label: 'Date',
          admin: {
            width: '50%',
            date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' },
            description: 'When the photos were taken. Albums are sorted newest first.',
          },
        },
        {
          name: 'location',
          type: 'text',
          label: 'Place',
          admin: { width: '50%', placeholder: 'e.g. AFRS Lab, New Delhi' },
        },
      ],
    },
    {
      name: 'photos',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      label: 'Photos',
      admin: {
        description:
          'Add many photos at once: click "Create new" and select or drag several files together. Drag to reorder.',
      },
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: 'Cover photo',
      admin: {
        description: 'Optional. Shown on the album card; the first photo is used when empty.',
      },
    },
    {
      name: 'label',
      type: 'text',
      label: 'Short caption',
      admin: { description: 'Optional one-line caption shown under the title.' },
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'events',
      options: GALLERY_CATEGORIES.map((item) => ({ label: item.label, value: item.value })),
      admin: {
        description: 'Lab, Training, and Events appear on category hub tiles and /gallery filters.',
      },
    },
    {
      name: 'brand',
      type: 'select',
      required: true,
      defaultValue: 'afrs',
      options: GALLERY_BRANDS.map((item) => ({ label: item.label, value: item.value })),
      admin: {
        description: 'AFRS pages show AFRS + Both. AFSL pages show AFSL + Both.',
        position: 'sidebar',
      },
    },
    {
      name: 'service',
      type: 'relationship',
      relationTo: 'services',
      admin: {
        description: 'Link to the AFSL service whose detail page should show these photos.',
        position: 'sidebar',
      },
    },
    {
      name: 'examProgram',
      type: 'select',
      options: GALLERY_EXAM_PROGRAMS.map((item) => ({ label: item.label, value: item.value })),
      admin: {
        description: 'Optional. Used for UGC NET, FACT, or CUET teaching galleries.',
        position: 'sidebar',
      },
    },
    publishedField({ defaultValue: true }),
    featuredField({
      description: 'When checked, this album’s cover is preferred as the category hub tile.',
    }),
    orderField({ description: 'Optional tie-breaker for albums on the same date (lower first).' }),
  ],
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        if (!data) return data
        const photos = data.photos ?? originalDoc?.photos
        const cover = data.image ?? originalDoc?.image
        const hasPhotos = Array.isArray(photos) ? photos.length > 0 : Boolean(photos)
        if (!hasPhotos && !cover) {
          throw new APIError('Add at least one photo to the album.', 400)
        }
        if (!data.eventDate && !originalDoc?.eventDate) data.eventDate = new Date().toISOString()
        return data
      },
    ],
  },
}
