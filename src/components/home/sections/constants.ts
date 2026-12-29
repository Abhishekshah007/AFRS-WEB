import type { Scientist } from '@/payload-types'
import { UI } from '../design'

export const heroPanelImage =
  'https://res.cloudinary.com/drrzakkgo/image/upload/v1781617023/WhatsApp_Image_2026-06-16_at_6.35.45_PM_jfmudj.jpg'
export const eventCardImages = [
  'https://www.appliedforensicresearchsciences.in/static/media/carousel-10.6bcf7e5d176fb7d57b28.jpeg',
  'https://www.appliedforensicresearchsciences.in/static/media/carousel-6.37510e2cbc3800979dc5.jpeg',
  'https://www.appliedforensicresearchsciences.in/static/media/carousel-7.526a8153933073ab1327.jpeg',
]
export const aboutImage =
  'https://res.cloudinary.com/drrzakkgo/image/upload/v1789644471/afrs/payload/media/AFRS%20SITE%20IMAGEs/HomeScreenAboutSection_pexh4x.png'
export const galleryImages = [
  'https://res.cloudinary.com/drrzakkgo/image/upload/v1777273424/WhatsApp_Image_2026-04-15_at_11.53.12_PM_u2uvdf.jpg',
  'https://res.cloudinary.com/drrzakkgo/image/upload/v1777273424/WhatsApp_Image_2026-04-15_at_11.54.13_PM_gzfbix.jpg',
  'https://res.cloudinary.com/drrzakkgo/image/upload/v1777658711/d8sz7npdnmpz7pqeb78v.jpg',
  'https://res.cloudinary.com/drrzakkgo/image/upload/v1777273424/WhatsApp_Image_2026-04-15_at_11.53.12_PM_u2uvdf.jpg',
]

/** Shown while Content → Impact numbers is empty; anything published there replaces them all. */
export const defaultImpactStats = [
  { value: '15,098+', label: 'Students Trained', tone: 'blue' },
  { value: '486+', label: 'Expert Sessions', tone: 'red' },
  { value: '250+', label: 'Case Consultations', tone: 'orange' },
  { value: '150+', label: 'Research Papers', tone: 'emerald' },
  { value: '06+', label: 'Books Published', tone: null },
  // National events = workshops + trainings + internships (200 + 117 + 99).
  { value: '416', label: 'National Events', tone: 'blue' },
  { value: '200', label: 'Workshops', tone: 'red' },
  { value: '117', label: 'Trainings', tone: 'orange' },
  { value: '99', label: 'Internships', tone: 'emerald' },
  { value: '18', label: 'International Events', tone: null },
  { value: '05', label: 'Conferences', tone: 'blue' },
]

/** Most impact numbers a page shows. */
export const MAX_IMPACT_STATS = 12

export const fallbackScientists: Pick<Scientist, 'name' | 'designation' | 'bio'>[] = [
  {
    name: 'Mr. Rakesh Mia',
    designation: 'Forensic Science Expert',
    bio: 'Specialized in analytical forensics, evidence interpretation, and academic mentoring.',
  },
  {
    name: 'Mr. Vijay',
    designation: 'Investigation Specialist',
    bio: 'Focused on practical case workflows, documentation standards, and lab methodology.',
  },
]

export const serviceIcons = [
  { label: 'Forensic Investigation', color: 'bg-brand-beige text-brand', accent: '#3B010B' },
  { label: 'Fingerprint Analysis', color: 'bg-brand-beige text-brand-burgundy', accent: '#75162D' },
  { label: 'Questioned Documents', color: 'bg-brand-gold/40 text-brand-maroon', accent: '#560B18' },
  { label: 'Cyber Forensics', color: 'bg-brand-beige text-brand', accent: '#3B010B' },
  { label: 'DNA Profiling', color: 'bg-brand-gold/50 text-brand-maroon', accent: '#560B18' },
  { label: 'Forensic Training', color: 'bg-brand-beige text-brand-burgundy', accent: '#75162D' },
]

export const CONTAINER = UI.container
export const SECTION = UI.section
