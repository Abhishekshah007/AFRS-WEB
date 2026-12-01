import type { Field, GlobalConfig } from 'payload'

import { editorManagedGlobalAccess } from '../access'
import {
  defaultAcademicResources,
  defaultExamPrep,
  defaultUgcNetAchievers,
} from '@/data/defaults/student-hub/content'
import { defaultCuetAchievers } from '@/data/defaults/student-hub/cuet'
import { defaultFactAchievers } from '@/data/defaults/student-hub/fact'
import { ADMIN_GROUPS } from '../config/adminGroups'
import { careerGuidancePageFields } from './fields/careerGuidancePage'
import { cuetPageFields } from './fields/cuetPage'
import { examAchieversField } from './fields/examAchievers'
import { factPageFields } from './fields/factPage'
import { ugcNetPageFields } from './fields/ugcNetPage'

function hideLegacyField(field: Field): Field {
  return { ...field, admin: { ...(field.admin ?? {}), hidden: true } } as Field
}

export const StudentHubContent: GlobalConfig = {
  slug: 'studentHubContent',
  label: 'Student Hub pages',
  access: editorManagedGlobalAccess,
  admin: {
    group: ADMIN_GROUPS.STUDENT_HUB,
    description:
      'Student Hub academic resource cards and the Career Guidance page. Exam pages (UGC-NET, FACT, CUET, …) are now edited under Student Hub → Exam preparation.',
  },
  fields: [
    {
      name: 'academicResources',
      type: 'array',
      defaultValue: defaultAcademicResources,
      fields: [
        { name: 'id', type: 'text', required: true },
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'textarea', required: true },
        { name: 'ctaLabel', type: 'text', required: true },
        { name: 'href', type: 'text', required: true },
        { name: 'icon', type: 'text', required: true },
        { name: 'iconBg', type: 'text', required: true },
        { name: 'featured', type: 'checkbox', defaultValue: false },
      ],
    },
    {
      name: 'examPrep',
      type: 'array',
      // Legacy: exam cards now come from the Exam preparation collection. Hidden, kept so
      // existing data is preserved (it was copied there by migration 20261128_130000).
      admin: { hidden: true },
      defaultValue: defaultExamPrep,
      fields: [
        { name: 'id', type: 'text', required: true },
        { name: 'badge', type: 'text', required: true },
        { name: 'title', type: 'text', required: true },
        { name: 'subtitle', type: 'text', required: true },
        { name: 'description', type: 'textarea', required: true },
        { name: 'ctaLabel', type: 'text', required: true },
        { name: 'href', type: 'text', required: true },
        { name: 'watermark', type: 'text', required: true },
      ],
    },
    // Legacy exam-page fields: moved to the Exam preparation collection. Hidden (not
    // removed) so the stored content stays intact and no database columns are dropped.
    ...[
      examAchieversField('ugcNetAchievers', 'UGC-NET Achievers', defaultUgcNetAchievers),
      examAchieversField('factAchievers', 'FACT Achievers', defaultFactAchievers),
      examAchieversField('cuetAchievers', 'CUET Achievers', defaultCuetAchievers),
      ...ugcNetPageFields,
      ...factPageFields,
      ...cuetPageFields,
    ].map(hideLegacyField),
    ...careerGuidancePageFields,
  ],
}
