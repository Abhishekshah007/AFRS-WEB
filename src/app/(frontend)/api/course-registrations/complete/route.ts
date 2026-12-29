import { getThrownErrorMessage, getThrownErrorStatus, jsonError } from '@/lib/apiResponses'
import { completeCourseRegistration } from '@/lib/api/course-registration'
import { logCmsError } from '@/lib/resilience/logger'

export async function POST(req: Request) {
  try {
    return await completeCourseRegistration(req)
  } catch (error) {
    const status = getThrownErrorStatus(error)
    if (status < 500) return jsonError(getThrownErrorMessage(error), status)
    logCmsError('completeCourseRegistration', error)
    return jsonError('Unable to submit payment details. Please try again or contact AFRS.', 500)
  }
}
