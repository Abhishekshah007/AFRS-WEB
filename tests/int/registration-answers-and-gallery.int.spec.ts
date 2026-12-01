import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'

import { altFromFilename } from '../../src/collections/Media'
import { albumCoverMedia, albumDateLabel, albumPhotos } from '../../src/lib/gallery/albums'
import type { DynamicFormSection } from '../../src/lib/forms/dynamicFormTypes'
import {
  answerColumns,
  answersToLabelledMap,
  buildRegistrationAnswers,
  humanizeAnswerKey,
} from '../../src/lib/registration/registrationAnswers'
import { buildRegistrationsCsv } from '../../src/lib/submissions/exportRegistrationsCsv'
import { buildRegistrationsXlsx } from '../../src/lib/submissions/exportRegistrationsXlsx'
import type { EventRegistration, GalleryItem, Media } from '../../src/payload-types'

const sections: DynamicFormSection[] = [
  {
    title: 'Personal Information',
    fields: [
      { name: 'fullName', label: 'Full Name', fieldType: 'text', required: true },
      { name: 'whatsapp', label: 'WhatsApp', fieldType: 'tel', required: true },
    ],
  },
  {
    title: 'Programme',
    fields: [
      {
        name: 'choseYouPreferSlot',
        label: 'Choose preferred slot',
        fieldType: 'select',
        required: true,
        options: 'Morning, Evening',
      },
      { name: 'status', label: 'Current Study/Job Status', fieldType: 'select', options: 'Other' },
      { name: 'idCard', label: 'ID card', fieldType: 'file' },
      { name: 'notes', label: 'Notes', fieldType: 'textarea' },
    ],
  },
]

const responses = {
  fullName: 'Asha Rao',
  whatsapp: '9876543210',
  whatsapp__countryCode: '+971',
  choseYouPreferSlot: 'Evening',
  status: 'Other',
  status__other: 'Lab technician',
  idCard: '42',
  legacyQuestion: 'kept',
}

describe('registration form answers', () => {
  const answers = buildRegistrationAnswers({
    responses,
    sections,
    files: new Map([['42', { url: 'https://res.cloudinary.com/x/id.jpg', filename: 'id.jpg' }]]),
  })

  it('labels every question from the form, in form order', () => {
    expect(answers.map((a) => a.label)).toEqual([
      'Full Name',
      'WhatsApp',
      'Choose preferred slot',
      'Current Study/Job Status',
      'ID card',
      'Notes',
      'Legacy question',
    ])
    expect(answers.find((a) => a.key === 'choseYouPreferSlot')).toMatchObject({
      value: 'Evening',
      section: 'Programme',
    })
  })

  it('merges country codes, "Other" details and uploaded files', () => {
    const byKey = Object.fromEntries(answers.map((a) => [a.key, a]))
    expect(byKey.whatsapp.value).toBe('+971 9876543210')
    expect(byKey.status.value).toBe('Other: Lab technician')
    expect(byKey.idCard).toMatchObject({ value: 'id.jpg', file: { url: 'https://res.cloudinary.com/x/id.jpg' } })
    expect(byKey.notes.value).toBe('')
    expect(byKey.legacyQuestion).toMatchObject({ value: 'kept', section: 'Other answers' })
    expect(answers.some((a) => a.key.includes('__'))).toBe(false)
  })

  it('falls back to readable labels when the form is unknown', () => {
    expect(humanizeAnswerKey('choseYouPreferSlot')).toBe('Chose you prefer slot')
    expect(humanizeAnswerKey('email-id')).toBe('Email id')
    const fallback = buildRegistrationAnswers({ responses: { choseYouPreferSlot: 'Morning' } })
    expect(fallback[0]).toMatchObject({ label: 'Chose you prefer slot', value: 'Morning' })
  })

  it('builds label-keyed maps for emails and shared columns for exports', () => {
    expect(answersToLabelledMap(answers)['Choose preferred slot']).toBe('Evening')
    expect(answersToLabelledMap(answers)['ID card']).toContain('https://res.cloudinary.com/x/id.jpg')
    const columns = answerColumns([answers, [{ ...answers[2], label: 'choose preferred  SLOT ' }]])
    expect(columns.filter((c) => c.id === 'choose preferred slot')).toHaveLength(1)
  })
})

describe('registration exports show one column per question', () => {
  const doc = {
    id: 66,
    fullName: 'Asha Rao',
    eventTitle: 'Winter Internship',
    customResponses: responses,
  }
  const answersById = new Map([[
    '66',
    buildRegistrationAnswers({ responses, sections }),
  ]])

  it('Excel', async () => {
    const bytes = await buildRegistrationsXlsx([doc], answersById)
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(Buffer.from(bytes))
    const sheet = workbook.getWorksheet('Registrations')!
    const headers = sheet.getRow(1).values as string[]
    expect(headers).toContain('Choose preferred slot')
    expect(headers).not.toContain('Custom Responses')
    expect(sheet.getRow(2).getCell(headers.indexOf('Choose preferred slot')).value).toBe('Evening')
    expect(sheet.getRow(2).getCell(headers.indexOf('WhatsApp')).value).toBe('+971 9876543210')
  })

  it('CSV', () => {
    const csv = buildRegistrationsCsv([doc as unknown as EventRegistration], 'eventRegistrations', answersById)
    const [header, row] = csv.replace(/^﻿/, '').split('\r\n')
    expect(header).toContain('Choose preferred slot')
    expect(row).toContain('Evening')
    expect(row).toContain('Other: Lab technician')
  })
})

describe('gallery albums', () => {
  const media = (id: number, filename: string, alt = filename): Media =>
    ({ id, filename, alt, url: `https://res.cloudinary.com/x/${filename}` }) as Media

  it('lists the cover first, then the photos, without duplicates', () => {
    const album = {
      title: 'Winter Internship',
      image: media(1, 'cover.jpg', 'Students at the lab'),
      photos: [media(2, 'b.jpg'), media(1, 'cover.jpg'), media(3, 'c.jpg')],
    } as Pick<GalleryItem, 'title' | 'image' | 'photos'>
    const photos = albumPhotos(album)
    expect(photos.map((p) => p.id)).toEqual(['1', '2', '3'])
    expect(photos[0].alt).toBe('Students at the lab')
    // File-name alt text is replaced by the album title.
    expect(photos[1].alt).toBe('Winter Internship — photo 2')
  })

  it('uses the first photo as cover when none is chosen', () => {
    const first = media(5, 'first.jpg')
    expect(albumCoverMedia({ image: null, photos: [first] })).toBe(first)
  })

  it('formats dates and default alt text', () => {
    expect(albumDateLabel('2026-11-15T00:00:00.000Z')).toMatch(/Nov.*2026/)
    expect(albumDateLabel(null)).toBe('')
    expect(altFromFilename('winter-internship_02.JPG')).toBe('Winter internship 02')
  })
})
