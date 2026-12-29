'use client'

import { useEffect } from 'react'

/**
 * Discourages saving photos (right-click and drag on images). Text stays selectable and
 * copyable: visitors need to copy phone numbers and bank details, and to edit form fields.
 */
export function ContentInteractionGuard() {
  useEffect(() => {
    const protectImages = (event: Event) => {
      if (event.target instanceof HTMLImageElement) event.preventDefault()
    }

    document.addEventListener('contextmenu', protectImages, true)
    document.addEventListener('dragstart', protectImages, true)

    return () => {
      document.removeEventListener('contextmenu', protectImages, true)
      document.removeEventListener('dragstart', protectImages, true)
    }
  }, [])

  return null
}
