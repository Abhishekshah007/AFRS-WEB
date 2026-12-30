import type { ExamPrepCardData, ResourceCardData } from '@/components/student-hub/types'

export const defaultAcademicResources: ResourceCardData[] = [
  {
    id: 'articles',
    title: 'Articles',
    description: 'In-depth articles covering the latest trends and basics of forensic science.',
    ctaLabel: 'Browse Library',
    href: '/student-hub/articles',
    icon: 'FileText',
    iconBg: 'bg-brand-50',
    iconColor: 'text-brand-600',
  },
  {
    id: 'research',
    title: 'Research Papers',
    description: 'Access peer-reviewed papers and thesis work from scholars worldwide.',
    ctaLabel: 'Access Papers',
    href: 'https://www.appliedforensicresearchsciences.in/researchPapers',
    icon: 'FlaskConical',
    iconBg: 'bg-brand-100',
    iconColor: 'text-brand-500',
  },
  {
    id: 'cases',
    title: 'Case Studies',
    description: 'Real-world forensic investigations and solved criminal cases.',
    ctaLabel: 'Read Cases',
    href: 'https://appliedforensicresearchscience.blogspot.com/search/label/case%20study',
    icon: 'FolderOpen',
    iconBg: 'bg-brand-200/50',
    iconColor: 'text-brand-700',
  },
  {
    id: 'blogs',
    title: 'Blogs',
    description: 'Expert opinions, news, and updates from the forensic community.',
    ctaLabel: 'Read Blogs',
    href: 'https://appliedforensicresearchscience.blogspot.com/',
    icon: 'Rss',
    iconBg: 'bg-brand-50',
    iconColor: 'text-brand-500',
  },
  {
    id: 'elibrary',
    title: 'E-Library',
    description: 'Digital books, journals, and reference materials at your fingertips.',
    ctaLabel: 'Enter Library',
    href: 'https://t.me/afsjstudent',
    icon: 'BookCopy',
    iconBg: 'bg-brand-100',
    iconColor: 'text-brand-600',
  },
  {
    id: 'videos',
    title: 'Video Lectures',
    description: 'Curated video content and recorded webinars for visual learning.',
    ctaLabel: 'Watch Now',
    href: 'https://www.udemy.com/course/afrs-e-learning-courcse/?couponCode=MT260902G1B',
    icon: 'PlayCircle',
    iconBg: 'bg-brand-50',
    iconColor: 'text-brand-700',
  },
  {
    id: 'practical',
    title: 'Practical Learning',
    description: 'Virtual lab simulations and practical guides for laboratory procedures.',
    ctaLabel: 'Start Experiment',
    href: 'https://www.instagram.com/afsl_forensic_india?igsh=cXd1dmlqZmU0ZjFm',
    icon: 'Microscope',
    iconBg: 'bg-brand-200/60',
    iconColor: 'text-brand-600',
    featured: true,
  },
]

export const defaultExamPrep: ExamPrepCardData[] = [
  {
    id: 'ugc-net',
    badge: 'Comprehensive Preparation Guidance',
    title: 'UGC NET-JRF Coaching',
    subtitle: 'Paper 1: Teaching and Research Aptitude & Paper 2: Forensic Science',
    description:
      'Topic-wise notes, previous-year question analysis, mock test series, and mentor support for the NET.',
    ctaLabel: 'View Preparation Resources',
    href: '/student-hub/ugc-net',
    watermark: '🎓',
  },
  {
    id: 'set-exam',
    badge: 'Forensic Knowledge Track',
    title: 'FACT',
    subtitle: 'Forensic Aptitude and Caliber Test',
    description:
      'Focus on enhancing forensic aptitude and caliber through targeted preparation and practice.',
    ctaLabel: 'Explore FACT Resources',
    href: '/student-hub/fact',
    watermark: '⚗️',
  },
  {
    id: 'cuet',
    badge: 'NTA CUET Pathway',
    title: 'CUET UG/PG',
    subtitle: 'Paper Code: SCQP13',
    description:
      'Structured preparation, covering domain knowledge, previous-year pattern analysis, mock tests, and guided practice.',
    ctaLabel: 'Explore CUET Resources',
    href: '/student-hub/cuet',
    watermark: '📘',
  },
]

export const defaultUgcNetAchievers: { name: string; title?: string }[] = []
