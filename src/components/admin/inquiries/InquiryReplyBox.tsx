'use client'

import { Button, toast, useForm } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

type Props = {
  inquiryId: number
  to: string
  answersGoTo: string
  alreadyAnswered: boolean
}

export function InquiryReplyBox({ inquiryId, to, answersGoTo, alreadyAnswered }: Props) {
  const router = useRouter()
  const { dispatchFields } = useForm()
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  // Same text keeps the same id, so pressing Send again after an error cannot email twice.
  const requestId = useRef<string | null>(null)

  async function send() {
    requestId.current ??= crypto.randomUUID()
    setSending(true)
    try {
      const res = await fetch(`/api/contactMessages/${inquiryId}/reply`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, requestId: requestId.current }),
      })
      const body = (await res.json().catch(() => null)) as {
        errors?: { message?: string }[]
      } | null
      if (!res.ok) throw new Error(body?.errors?.[0]?.message)

      requestId.current = null
      setMessage('')
      toast.success(`Reply sent to ${to}. The inquiry is now Resolved.`)
      // The server already saved the status; show it without marking the form as changed.
      dispatchFields({
        type: 'UPDATE',
        path: 'status',
        value: 'resolved',
        initialValue: 'resolved',
      })
    } catch (error) {
      toast.error(
        (error instanceof Error && error.message) ||
          'Could not send the reply. Check your internet and press Send again.',
      )
    } finally {
      setSending(false)
      router.refresh()
    }
  }

  return (
    <div className="afrs-inquiry-replies__box">
      <label htmlFor="inquiry-reply">
        {alreadyAnswered ? 'Send another reply to' : 'Reply to'} <strong>{to}</strong>
      </label>
      <textarea
        id="inquiry-reply"
        rows={6}
        maxLength={5000}
        value={message}
        disabled={sending}
        placeholder="Write your answer. The greeting and the AFRS or AFSL signature are added for you."
        onChange={(event) => {
          requestId.current = null
          setMessage(event.target.value)
        }}
      />
      <p>If they reply to this email, their answer arrives at {answersGoTo}.</p>
      <Button type="button" onClick={send} disabled={sending || !message.trim()}>
        {sending ? 'Sending…' : 'Send reply'}
      </Button>
    </div>
  )
}
