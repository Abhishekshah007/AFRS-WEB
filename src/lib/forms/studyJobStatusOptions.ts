/**
 * Choices for every "Current Study / Job Status" dropdown on course and event forms
 * (applied automatically, so all forms stay identical). Choosing "Other" asks the
 * participant to specify. Existing registrations keep the answer they gave.
 */
export const STUDY_JOB_STATUS_CHOICES = [
  'B.Sc. Forensic Science',
  'M.Sc. Forensic Science',
  'Research Scholar',
  'Academician',
  'Professional',
  'Other',
] as const

export const STUDY_JOB_STATUS_OPTIONS = STUDY_JOB_STATUS_CHOICES.join(', ')

export function isStudyOrJobStatusField(field: { label?: string | null; name?: string | null }): boolean {
  const haystack = `${field.label || ''} ${field.name || ''}`.toLowerCase()
  return haystack.includes('study') || haystack.includes('job') || haystack.includes('employment')
}

export function isOtherSelectValue(value: string): boolean {
  return /^other\b/i.test(value.trim())
}
