// src/features/utility/record.tsx
// The Record what happened screen. A typed note is held in this screen's state only: it is not in the session until it
// is saved, and never in the history state, the title or a message.
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { toForecastInput, toReturnValues } from '../../domain'
import controls from '../../design/primitives/controls.module.css'
import { focusField } from '../../design/primitives/focus-field'
import { SourceIndex } from '../../design/primitives/source-index'
import { ScreenHeading } from '../../app/screen-heading'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { errorSummary } from '../../design/primitives/forms/field-errors'
import {
  canAdd,
  draftOfRecord,
  newRecordDraft,
  recordRow,
  submitRecord,
  type RecordDraft,
} from '../../design/primitives/forms/record-form'
import { ActionFields } from '../../design/primitives/forms/action-fields'
import { fillWords, recordWords } from '../../design/primitives/forms/record-words'
import styles from './record.module.css'
import { helpAttr } from '../../design/primitives/targets'

const LIST_HEADING = 'rec-list-heading'
/** The errors that go away when the control with this id changes. A new subject or place also clears what hangs from it. */
function clearedBy(field: string): string[] {
  if (field === 'rec:subject') return ['rec:subject', 'rec:route', 'rec:channel']
  if (field === 'rec:route') return ['rec:route', 'rec:channel']
  return [field]
}

export function RecordScreen(): ReactElement {
  const navigate = useNavigate()
  const { session, dispatch } = useSession()
  // Read once, while rendering, so every row and option is judged on the same day.
  const [today] = useState(todayLocal)
  const [draft, setDraft] = useState<RecordDraft>(newRecordDraft)
  const [errors, setErrors] = useState<Map<string, string>>(new Map())
  const [summary, setSummary] = useState('')
  const [status, setStatus] = useState('')
  const pendingFocus = useRef<string | null>(null)

  useEffect(() => {
    const target = pendingFocus.current
    if (target === null) return
    pendingFocus.current = null
    focusField(target)
  })

  const { plan } = session
  const records = session.actionRecords
  const editing = draft.id === null ? -1 : records.findIndex((record) => record.id === draft.id)
  const showForm = canAdd(session) || editing >= 0
  const hasCard = records.some((record) => record.subject === 'cardBalanceReturn')
  const savedRoute = editing >= 0 ? (records[editing]?.routeId ?? null) : null

  const keep = (next: RecordDraft, clear: string[] = []): void => {
    setDraft(next)
    setStatus('')
    if (clear.length === 0) return
    const left = new Map(errors)
    for (const field of clear) left.delete(field)
    setErrors(left)
    if (left.size === 0) setSummary('')
  }

  const fail = (list: { field: string; message: string }[]): void => {
    setErrors(new Map(list.map((error) => [error.field, error.message])))
    const only = list.length === 1 ? list[0] : undefined
    setSummary(only !== undefined && only.field === 'rec:form' ? only.message : errorSummary(list.length))
    setStatus('')
    const first = list[0]
    if (first !== undefined && first.field !== 'rec:form') pendingFocus.current = first.field
  }

  const save = (): void => {
    const built = submitRecord(draft, session)
    if (!built.ok) {
      fail(built.errors)
      return
    }
    let latest = session
    for (const command of built.commands) {
      const result = dispatch(command)
      if (!result.ok) {
        fail([{ field: 'rec:form', message: recordWords.formError }])
        return
      }
      latest = result.session
    }
    const n = latest.actionRecords.findIndex((record) => record.id === built.id) + 1
    setDraft(newRecordDraft())
    setErrors(new Map())
    setSummary('')
    setStatus(recordWords.saved(n))
    pendingFocus.current = `rec:change:${built.id}`
  }

  const change = (id: string): void => {
    const record = records.find((candidate) => candidate.id === id)
    if (record === undefined) return
    setDraft(draftOfRecord(record, plan))
    setErrors(new Map())
    setSummary('')
    setStatus('')
    pendingFocus.current = 'rec:subject'
  }

  const cancel = (): void => {
    const id = draft.id
    setDraft(newRecordDraft())
    setErrors(new Map())
    setSummary('')
    setStatus('')
    if (id !== null) pendingFocus.current = `rec:change:${id}`
  }

  const remove = (id: string): void => {
    const result = dispatch({ type: 'removeAction', id })
    if (!result.ok) return
    if (draft.id === id) setDraft(newRecordDraft())
    setErrors(new Map())
    setSummary('')
    setStatus(recordWords.removed)
    pendingFocus.current = LIST_HEADING
  }

  const picture = toForecastInput(session) !== null
  const hasReturn = toReturnValues(session) !== null
  const heading = editing >= 0 ? fillWords(recordWords.changeHeading, { n: editing + 1 }) : recordWords.addHeading

  return (
    <>
      <ScreenHeading>{recordWords.title}</ScreenHeading>
      <p>{recordWords.introWrite}</p>
      <p>{recordWords.introLink}</p>
      <p>{recordWords.introPaper}</p>

      <h2 id={LIST_HEADING} tabIndex={-1} className={styles.sectionHeading}>
        {recordWords.listHeading}
      </h2>
      {records.length === 0 ? (
        <p>{recordWords.listEmpty}</p>
      ) : (
        <ul className={styles.list}>
          {records.map((record, index) => {
            const row = recordRow(record, index + 1, plan, today)
            return (
              <li key={record.id} className={styles.item}>
                <p className={styles.itemLabel}>{fillWords(recordWords.recordLabel, { n: row.n, label: row.label })}</p>
                <p>{row.text}</p>
                {row.notice === null ? null : (
                  <>
                    <p className={styles.notice}>{row.notice}</p>
                    <SourceIndex links={row.sources} />
                  </>
                )}
                <button
                  type="button"
                  id={`rec:change:${record.id}`}
                  className={controls.plain}
                  onClick={() => change(record.id)}
                >
                  {fillWords(recordWords.changeButton, { n: row.n })}
                </button>
                <button type="button" className={controls.plain} onClick={() => remove(record.id)}>
                  {fillWords(recordWords.removeButton, { n: row.n })}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {records.length === 0 ? null : (
        <>
          {hasCard ? (
            <>
              <p>{recordWords.cardLine}</p>
              <button
                type="button"
                className={controls.plain}
                onClick={() => navigate(toForecastInput(session) === null ? 'enter' : 'update')}
              >
                {recordWords.confirmCard}
              </button>
            </>
          ) : null}
          {hasReturn ? (
            <button
              type="button"
              className={controls.plain}
              onClick={() => navigate('week-sheet')}
              {...helpAttr('record-choose')}
            >
              {recordWords.chooseRecords}
            </button>
          ) : (
            <>
              <p>{recordWords.needMoney}</p>
              <button type="button" className={controls.plain} onClick={() => navigate('enter')}>
                {recordWords.enterMoney}
              </button>
            </>
          )}
        </>
      )}

      {showForm ? (
        <>
          <h2 className={styles.sectionHeading}>{heading}</h2>
          <ActionFields
            prefix="rec"
            draft={draft}
            today={today}
            plan={plan}
            errors={errors}
            withNote
            onChange={(next, field) => keep(next, clearedBy(field))}
            keepRoute={savedRoute}
          />
          <button type="button" className={controls.primary} onClick={save}>
            {recordWords.save}
          </button>
          {editing >= 0 ? (
            <button type="button" className={controls.plain} onClick={cancel}>
              {recordWords.cancelChange}
            </button>
          ) : null}
        </>
      ) : (
        <p>{recordWords.full}</p>
      )}

      <output className={styles.status}>{summary === '' ? status : summary}</output>
      {picture ? (
        <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={() => navigate('picture')}>
          {recordWords.backToPicture}
        </button>
      ) : null}
      <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={() => navigate('start')}>
        {recordWords.backToStart}
      </button>
    </>
  )
}
