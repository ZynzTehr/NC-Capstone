// src/ui/screens/record/record.tsx
// The Record what happened screen. A typed note is held in this screen's state only: it is not in the session until it
// is saved, and never in the history state, the title or a message.
import { useEffect, useRef, useState, type ReactElement } from 'react'
import {
  actionSubjectWords,
  cardAccessWords,
  responseKindWords,
  toForecastInput,
  toReturnValues,
  triWords,
  type CardAccess,
  type ResponseKind,
  type Tri,
} from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { DateField } from '../../parts/date-field'
import { DayPicker } from '../../parts/day-picker'
import type { DayDraft } from '../../parts/field-values'
import { focusField } from '../../parts/focus-field'
import { SourceIndex } from '../../parts/source-index'
import { StatusChoice } from '../../parts/status-choice'
import { TextField } from '../../parts/text-field'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import { errorSummary } from '../enter/entry-form'
import {
  NOT_SURE,
  canAdd,
  channelOptions,
  draftOfRecord,
  newRecordDraft,
  recordRow,
  routeOptions,
  setReported,
  setRoute,
  setSubject,
  submitRecord,
  type FactKey,
  type RecordDraft,
} from './record-form'
import { fillWords, recordWords } from './record-words'
import styles from './record.module.css'

const LIST_HEADING = 'rec-list-heading'
const MAX_NOTE = 200

type Kind = 'assistance' | 'card'
type FactWords = { legend: string; hint: string | undefined; day: string; date: string }

const YES_NO = [
  { value: 'yes', label: recordWords.yes },
  { value: 'no', label: recordWords.no },
]
const TRI_ORDER: Tri[] = ['yes', 'no', 'unknown']
const ACCESS_ORDER: CardAccess[] = ['available', 'unavailable', 'unknown']
const KIND_ORDER: ResponseKind[] = ['approved', 'notApproved', 'other']
const NO_KIND = 'none'

function pick<T extends string>(order: readonly T[], value: string): T | null {
  return order.find((entry) => entry === value) ?? null
}

/** The four facts that can carry a day, with the id part, the legend and the typed labels of each. */
function factWords(fact: FactKey, kind: Kind): FactWords {
  switch (fact) {
    case 'started':
      return {
        legend: recordWords.startedLegend[kind],
        hint: recordWords.startedHint[kind],
        day: recordWords.startedDay,
        date: recordWords.startedDate,
      }
    case 'submitted':
      return {
        legend: recordWords.submittedLegend[kind],
        hint: recordWords.submittedHint,
        day: recordWords.submittedDay,
        date: recordWords.submittedDate,
      }
    case 'verificationRequested':
      return {
        legend: recordWords.verificationLegend[kind],
        hint: recordWords.verificationHint,
        day: recordWords.verificationDay,
        date: recordWords.verificationDate,
      }
    case 'response':
      return {
        legend: recordWords.responseLegend,
        hint: recordWords.responseHint[kind],
        day: recordWords.responseDay,
        date: recordWords.responseDate,
      }
    default:
      throw new Error('record: unrecognised fact')
  }
}
const FACT_ID: Record<FactKey, string> = {
  started: 'started',
  submitted: 'submitted',
  verificationRequested: 'verification',
  response: 'response',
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
  const kind: Kind = draft.subject === 'cardBalanceReturn' ? 'card' : 'assistance'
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

  const dayControl = (fact: FactKey): ReactElement | null => {
    const draftFact = draft[fact]
    if (!draftFact.reported) return null
    const words = factWords(fact, kind)
    const id = `rec:${FACT_ID[fact]}:on`
    const error = errors.get(id)
    const onChange = (on: DayDraft): void => keep({ ...draft, [fact]: { reported: true, on } }, [id])
    if (plan !== null) {
      return (
        <DayPicker
          id={id}
          label={words.day}
          plan={plan}
          value={draftFact.on}
          onChange={onChange}
          otherDate={{ optionLabel: recordWords.outsidePlan, fieldLabel: words.date }}
          unknownLabel={recordWords.dateNotKnown}
          error={error}
        />
      )
    }
    const { on } = draftFact
    return (
      <>
        <StatusChoice
          id={id}
          legend={words.day}
          options={[
            { value: 'know', label: recordWords.knowDate },
            { value: 'unknown', label: recordWords.dateNotKnown },
          ]}
          value={on.kind === 'other' ? 'know' : on.kind === 'unknown' ? 'unknown' : null}
          onChange={(value) => onChange(value === 'know' ? { kind: 'other', date: '' } : { kind: 'unknown' })}
          error={error}
        />
        {on.kind === 'other' ? (
          <DateField
            id={`${id}-date`}
            label={words.date}
            value={on.date}
            onChange={(date) => onChange({ kind: 'other', date })}
          />
        ) : null}
      </>
    )
  }

  const factChoice = (fact: FactKey): ReactElement => {
    const words = factWords(fact, kind)
    return (
      <>
        <StatusChoice
          id={`rec:${FACT_ID[fact]}`}
          legend={words.legend}
          hint={words.hint}
          options={YES_NO}
          value={draft[fact].reported ? 'yes' : 'no'}
          onChange={(value) => keep(setReported(draft, fact, value === 'yes'), [`rec:${FACT_ID[fact]}:on`])}
        />
        {dayControl(fact)}
      </>
    )
  }

  const triChoice = (field: 'issued' | 'usable', legend: string, hint?: string): ReactElement => (
    <StatusChoice
      id={`rec:${field}`}
      legend={legend}
      hint={hint}
      options={TRI_ORDER.map((value) => ({ value, label: triWords[value] }))}
      value={draft[field]}
      onChange={(value) => {
        const chosen = pick(TRI_ORDER, value)
        if (chosen !== null) keep({ ...draft, [field]: chosen })
      }}
    />
  )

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
              <button type="button" className={controls.plain} onClick={() => navigate('enter')}>
                {recordWords.confirmCard}
              </button>
            </>
          ) : null}
          {hasReturn ? (
            <button type="button" className={controls.plain} onClick={() => navigate('week-sheet')}>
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
          <StatusChoice
            id="rec:subject"
            legend={recordWords.subjectLegend}
            options={[
              { value: 'assistance', label: actionSubjectWords.assistance },
              { value: 'cardBalanceReturn', label: actionSubjectWords.cardBalanceReturn },
            ]}
            value={draft.subject}
            onChange={(value) => {
              if (value === 'assistance' || value === 'cardBalanceReturn') {
                keep(setSubject(draft, value), ['rec:subject', 'rec:route', 'rec:channel'])
              }
            }}
            error={errors.get('rec:subject')}
          />
          {draft.subject === 'assistance' ? (
            <StatusChoice
              id="rec:route"
              legend={recordWords.routeLegend}
              options={routeOptions(today, savedRoute)}
              value={draft.routeId}
              onChange={(value) => keep(setRoute(draft, value), ['rec:route', 'rec:channel'])}
              error={errors.get('rec:route')}
            />
          ) : null}
          {draft.subject === 'assistance' && draft.routeId !== null ? (
            <StatusChoice
              id="rec:channel"
              legend={recordWords.channelLegend}
              hint={recordWords.channelHint}
              options={channelOptions(draft.routeId)}
              value={
                draft.channel.kind === 'none' ? null : draft.channel.kind === 'notSure' ? NOT_SURE : draft.channel.id
              }
              onChange={(value) =>
                keep({ ...draft, channel: value === NOT_SURE ? { kind: 'notSure' } : { kind: 'channel', id: value } }, [
                  'rec:channel',
                ])
              }
              error={errors.get('rec:channel')}
            />
          ) : null}
          {draft.subject === null ? null : (
            <>
              {factChoice('started')}
              {factChoice('submitted')}
              <StatusChoice
                id="rec:evidence"
                legend={recordWords.evidenceLegend}
                hint={recordWords.evidenceHint}
                options={YES_NO}
                value={draft.evidenceHeld ? 'yes' : 'no'}
                onChange={(value) => keep({ ...draft, evidenceHeld: value === 'yes' })}
              />
              {factChoice('verificationRequested')}
              {factChoice('response')}
              {draft.response.reported ? (
                <StatusChoice
                  id="rec:responseKind"
                  legend={recordWords.responseKindLegend}
                  options={[
                    ...KIND_ORDER.map((value) => ({ value, label: responseKindWords[value] })),
                    { value: NO_KIND, label: recordWords.notWrittenDown },
                  ]}
                  value={draft.responseKind ?? NO_KIND}
                  onChange={(value) => keep({ ...draft, responseKind: pick(KIND_ORDER, value) })}
                />
              ) : null}
              {triChoice('issued', recordWords.issuedLegend[kind], recordWords.issuedHint)}
              {triChoice('usable', recordWords.usableLegend[kind])}
              <p>{recordWords.neverChangesMoney}</p>
              {draft.subject === 'cardBalanceReturn' ? (
                <StatusChoice
                  id="rec:access"
                  legend={recordWords.accessLegend}
                  options={ACCESS_ORDER.map((value) => ({ value, label: cardAccessWords[value] }))}
                  value={draft.access}
                  onChange={(value) => {
                    const access = pick(ACCESS_ORDER, value)
                    if (access !== null) keep({ ...draft, access })
                  }}
                />
              ) : null}
              <TextField
                id="rec:note"
                label={recordWords.noteLabel}
                hint={recordWords.noteHint}
                value={draft.note}
                maxLength={MAX_NOTE}
                onChange={(note) => keep({ ...draft, note }, ['rec:note'])}
                error={errors.get('rec:note')}
              />
            </>
          )}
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
