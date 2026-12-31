import { describe, expect, it } from 'vitest'

import { resolvePhotoPair } from '@/lib/cms'
import type { Media } from '@/payload-types'

const media = (url: string, alt = '') => ({ id: 1, url, alt }) as unknown as Media
const FALLBACK = { src: '/built-in.jpg', alt: 'Built-in' }

describe('colour and black-and-white photo pairs', () => {
  it('uses the uploaded pair', () => {
    expect(resolvePhotoPair(media('/c.png', 'Lab'), media('/bw.png'), FALLBACK)).toEqual({
      src: '/c.png',
      alt: 'Lab',
      bwSrc: '/bw.png',
    })
  })

  it('shows only colour when there is no black-and-white version', () => {
    const photo = resolvePhotoPair(media('/c.png'), null, FALLBACK)
    expect(photo).toEqual({ src: '/c.png', alt: 'Built-in', bwSrc: undefined })
  })

  it('never mixes the built-in photo with an uploaded black-and-white one', () => {
    expect(resolvePhotoPair(null, media('/bw.png'), FALLBACK)).toEqual(FALLBACK)
  })
})
