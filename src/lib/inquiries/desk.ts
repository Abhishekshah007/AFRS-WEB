import type { SubmissionFormType } from '@/fields/submissionExport'

/** Which team answers: AFSL for laboratory and case forms, AFRS for everything else. */
export function inquiryDesk(formType: SubmissionFormType | null | undefined): 'general' | 'lab' {
  return formType === 'labInquiry' ||
    formType === 'serviceConsult' ||
    formType === 'legalConsultancy'
    ? 'lab'
    : 'general'
}
