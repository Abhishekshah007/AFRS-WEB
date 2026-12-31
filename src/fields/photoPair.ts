import type { Field, UploadField } from 'payload'

const SQUARE = 'Square photo, at least 1000 × 1000 px.'

/** Optional black-and-white version of a photo; visitors see the colour one on hover. */
export function blackWhiteImageField(name: string): UploadField {
  return {
    name,
    type: 'upload',
    relationTo: 'media',
    label: 'Black-and-white version',
    admin: {
      description:
        'Shown first on computers; the colour photo appears when the mouse is over it. Phones show the colour photo. Leave empty to always show colour.',
    },
  }
}

/** A square colour photo with its optional black-and-white version. */
export function photoPairField(name: string, label: string): Field {
  return {
    name,
    type: 'group',
    label,
    fields: [
      {
        name: 'image',
        type: 'upload',
        relationTo: 'media',
        label: 'Colour photo',
        admin: { description: `${SQUARE} Leave empty to keep the built-in one.` },
      },
      blackWhiteImageField('imageBw'),
    ],
  }
}

/** Photos of the home page hero slideshow, in order. */
export const heroSlidesField: UploadField = {
  name: 'heroSlides',
  type: 'upload',
  relationTo: 'media',
  hasMany: true,
  maxRows: 10,
  label: 'Slideshow photos',
  admin: {
    description: `${SQUARE} They change every 5 seconds, in this order; drag to reorder. Leave empty to show the single hero image.`,
  },
}
