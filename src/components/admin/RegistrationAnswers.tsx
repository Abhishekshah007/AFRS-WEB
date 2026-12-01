import type { UIFieldServerProps } from 'payload'

import {
  loadRegistrationAnswers,
  type RegistrationCollection,
} from '@/lib/registration/loadRegistrationAnswers'
import type { RegistrationAnswer } from '@/lib/registration/registrationAnswers'

const box: React.CSSProperties = {
  border: '1px solid var(--theme-elevation-150)',
  borderRadius: 'var(--style-radius-m, 6px)',
  marginBottom: 'calc(var(--base) * 1.5)',
  overflow: 'hidden',
}
const sectionTitle: React.CSSProperties = {
  background: 'var(--theme-elevation-50)',
  padding: '8px 14px',
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: 'var(--theme-elevation-600)',
  borderTop: '1px solid var(--theme-elevation-150)',
}
const row: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(140px, 2fr) 3fr',
  gap: 16,
  padding: '10px 14px',
  borderTop: '1px solid var(--theme-elevation-100)',
  fontSize: 14,
}

function groupBySection(answers: RegistrationAnswer[]) {
  const groups = new Map<string, RegistrationAnswer[]>()
  for (const answer of answers) {
    const list = groups.get(answer.section) ?? []
    list.push(answer)
    groups.set(answer.section, list)
  }
  return [...groups.entries()]
}

/**
 * Read-only "question → answer" view of everything the participant filled in on the
 * CMS-built registration form, labelled with the form's own questions.
 */
export async function RegistrationAnswers(props: UIFieldServerProps) {
  const { data, payload, collectionSlug } = props
  if (!data?.id) return null

  const collection = collectionSlug as RegistrationCollection
  const answers =
    (
      await loadRegistrationAnswers(payload, collection, [
        { id: data.id, customResponses: data.customResponses, event: data.event },
      ])
    ).get(String(data.id)) ?? []

  return (
    <div style={box}>
      <div style={{ padding: '12px 14px' }}>
        <strong style={{ fontSize: 16 }}>Registration form answers</strong>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--theme-elevation-500)' }}>
          Everything the participant entered on the registration form, including custom questions.
        </p>
      </div>
      {answers.length === 0 ? (
        <p style={{ ...row, display: 'block', margin: 0, color: 'var(--theme-elevation-500)' }}>
          No form answers were stored for this registration.
        </p>
      ) : (
        groupBySection(answers).map(([section, items]) => (
          <div key={section}>
            <div style={sectionTitle}>{section}</div>
            {items.map((answer) => (
              <div key={answer.key} style={row}>
                <span style={{ color: 'var(--theme-elevation-600)' }}>{answer.label}</span>
                <span style={{ fontWeight: 600, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                  {answer.file?.url ? (
                    <a href={answer.file.url} target="_blank" rel="noopener noreferrer">
                      {answer.value}
                    </a>
                  ) : (
                    answer.value || (
                      <em style={{ fontWeight: 400, color: 'var(--theme-elevation-400)' }}>
                        Not answered
                      </em>
                    )
                  )}
                </span>
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  )
}

export default RegistrationAnswers
