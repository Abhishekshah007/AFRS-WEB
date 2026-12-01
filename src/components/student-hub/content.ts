import type { CareerGuidancePageContent } from '@/components/student-hub/career-guidance/types'
import type { ResourceCardData } from '@/components/student-hub/types'
import {
  defaultAcademicResources,
  defaultExamPrep,
  defaultUgcNetAchievers,
} from '@/data/defaults/student-hub/content'
import { getPayloadClient } from '@/lib/payload'
import { buildCareerGuidancePageContent } from '@/lib/queries/career-guidance'

export { defaultAcademicResources, defaultExamPrep, defaultUgcNetAchievers }

type StudentHubContentGlobal = {
  academicResources?: ResourceCardData[]
  careerGuidancePage?: Partial<CareerGuidancePageContent> | null
}

export async function getStudentHubContent() {
  try {
    const payload = await getPayloadClient()
    const global = (await payload.findGlobal({
      slug: 'studentHubContent',
      depth: 0,
      overrideAccess: false,
    })) as StudentHubContentGlobal

    return {
      resources: global.academicResources?.length
        ? global.academicResources
        : defaultAcademicResources,
    }
  } catch {
    return { resources: defaultAcademicResources }
  }
}

async function loadStudentHubGlobal(depth = 0): Promise<StudentHubContentGlobal | null> {
  try {
    const payload = await getPayloadClient()
    return (await payload.findGlobal({
      slug: 'studentHubContent',
      depth,
      overrideAccess: false,
    })) as StudentHubContentGlobal
  } catch {
    return null
  }
}

export async function getCareerGuidancePageContent() {
  const global = await loadStudentHubGlobal(0)
  return buildCareerGuidancePageContent(global?.careerGuidancePage)
}
