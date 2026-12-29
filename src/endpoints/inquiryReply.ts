import type { Endpoint } from 'payload'
import { APIError } from 'payload'

import { isAdminOrEditor } from '../access'
import { MAX_REPLY_LENGTH, sendInquiryReply } from '../lib/inquiries/sendInquiryReply'

/** POST /api/contactMessages/:id/reply — { message, requestId } */
export const inquiryReplyEndpoint: Endpoint = {
  path: '/:id/reply',
  method: 'post',
  handler: async (req) => {
    if (!req.user) throw new APIError('Please sign in again.', 401)
    if (!(await isAdminOrEditor({ req }))) {
      throw new APIError('Your account cannot answer inquiries.', 403)
    }

    const inquiryId = Number(req.routeParams?.id)
    const body = (await req.json?.().catch(() => null)) as {
      message?: unknown
      requestId?: unknown
    } | null
    const message = typeof body?.message === 'string' ? body.message.trim() : ''
    const requestId = typeof body?.requestId === 'string' ? body.requestId : ''

    if (!Number.isInteger(inquiryId)) throw new APIError('This inquiry was not found.', 404)
    if (!message) throw new APIError('Please write a reply first.', 400)
    if (message.length > MAX_REPLY_LENGTH) {
      throw new APIError(`Please keep the reply under ${MAX_REPLY_LENGTH} characters.`, 400)
    }
    if (!/^[\w-]{16,64}$/.test(requestId)) throw new APIError('Reload the page and try again.', 400)

    const reply = await sendInquiryReply({ req, inquiryId, message, requestId })
    return Response.json({ ok: true, replyId: reply.id })
  },
}
