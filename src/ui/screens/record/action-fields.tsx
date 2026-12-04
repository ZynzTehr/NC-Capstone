// src/ui/screens/record/action-fields.tsx
// The fields of one action record, drawn by the Record what happened screen and by Continue my work. It moves no focus
// and holds no state: the screen owns the draft and the errors.
import type { ReactElement } from 'react'
import {
  actionSubjectWords,
  cardAccessWords,
  responseKindWords,
  triWords,
  type CardAccess,
  type PlanWindow,
  type ResponseKind,
  type Tri,
} from '../../../packages/domain'
import { DateField } from '../../parts/date-field'
import { DayPicker } from '../../parts/day-picker'
import type { DayDraft } from '../../parts/field-values'
import { StatusChoice } from '../../parts/status-choice'
import { TextField } from '../../parts/text-field'
import {
  NOT_SURE,
  channelOptions,
  routeOptions,
  setReported,
  setRoute,
  setSubject,
  type FactKey,
  type RecordDraft,
} from './record-form'
import { recordWords } from './record-words'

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

/** The four facts that can carry a day, with the legend and the typed labels of each. */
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

export type ActionFieldsProps = {
  /** `rec` on the Record screen, `act:<key>` on Continue my work. Every id is `${prefix}:<rest>`. */
  prefix: string
  draft: RecordDraft
  /** todayLocal() */
  today: string
  plan: PlanWindow | null
  errors: ReadonlyMap<string, string>
  /** True on the Record screen, false on Continue my work. */
  withNote: boolean
  /** `field` is the id of the control that changed. */
  onChange: (next: RecordDraft, field: string) => void
  /** A place closed to new use that a saved record still names, so its choice shows. Left out, none is kept. */
  keepRoute?: string | null
}

export function ActionFields(props: ActionFieldsProps): ReactElement {
  const { prefix, draft, today, plan, errors, withNote, onChange, keepRoute = null } = props
  const kind: Kind = draft.subject === 'cardBalanceReturn' ? 'card' : 'assistance'
  const id = (rest: string): string => `${prefix}:${rest}`

  const dayControl = (fact: FactKey): ReactElement | null => {
    const draftFact = draft[fact]
    if (!draftFact.reported) return null
    const words = factWords(fact, kind)
    const dayId = id(`${FACT_ID[fact]}:on`)
    const error = errors.get(dayId)
    const change = (on: DayDraft): void => onChange({ ...draft, [fact]: { reported: true, on } }, dayId)
    if (plan !== null) {
      return (
        <DayPicker
          id={dayId}
          label={words.day}
          plan={plan}
          value={draftFact.on}
          onChange={change}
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
          id={dayId}
          legend={words.day}
          options={[
            { value: 'know', label: recordWords.knowDate },
            { value: 'unknown', label: recordWords.dateNotKnown },
          ]}
          value={on.kind === 'other' ? 'know' : on.kind === 'unknown' ? 'unknown' : null}
          onChange={(value) => change(value === 'know' ? { kind: 'other', date: '' } : { kind: 'unknown' })}
          error={error}
        />
        {on.kind === 'other' ? (
          <DateField
            id={`${dayId}-date`}
            label={words.date}
            value={on.date}
            onChange={(date) => change({ kind: 'other', date })}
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
          id={id(FACT_ID[fact])}
          legend={words.legend}
          hint={words.hint}
          options={YES_NO}
          value={draft[fact].reported ? 'yes' : 'no'}
          onChange={(value) => onChange(setReported(draft, fact, value === 'yes'), id(`${FACT_ID[fact]}:on`))}
        />
        {dayControl(fact)}
      </>
    )
  }

  const triChoice = (field: 'issued' | 'usable', legend: string, hint?: string): ReactElement => (
    <StatusChoice
      id={id(field)}
      legend={legend}
      hint={hint}
      options={TRI_ORDER.map((value) => ({ value, label: triWords[value] }))}
      value={draft[field]}
      onChange={(value) => {
        const chosen = pick(TRI_ORDER, value)
        if (chosen !== null) onChange({ ...draft, [field]: chosen }, id(field))
      }}
    />
  )

  return (
    <>
      <StatusChoice
        id={id('subject')}
        legend={recordWords.subjectLegend}
        options={[
          { value: 'assistance', label: actionSubjectWords.assistance },
          { value: 'cardBalanceReturn', label: actionSubjectWords.cardBalanceReturn },
        ]}
        value={draft.subject}
        onChange={(value) => {
          if (value === 'assistance' || value === 'cardBalanceReturn') onChange(setSubject(draft, value), id('subject'))
        }}
        error={errors.get(id('subject'))}
      />
      {draft.subject === 'assistance' ? (
        <StatusChoice
          id={id('route')}
          legend={recordWords.routeLegend}
          options={routeOptions(today, keepRoute)}
          value={draft.routeId}
          onChange={(value) => onChange(setRoute(draft, value), id('route'))}
          error={errors.get(id('route'))}
        />
      ) : null}
      {draft.subject === 'assistance' && draft.routeId !== null ? (
        <StatusChoice
          id={id('channel')}
          legend={recordWords.channelLegend}
          hint={recordWords.channelHint}
          options={channelOptions(draft.routeId)}
          value={draft.channel.kind === 'none' ? null : draft.channel.kind === 'notSure' ? NOT_SURE : draft.channel.id}
          onChange={(value) =>
            onChange(
              { ...draft, channel: value === NOT_SURE ? { kind: 'notSure' } : { kind: 'channel', id: value } },
              id('channel'),
            )
          }
          error={errors.get(id('channel'))}
        />
      ) : null}
      {draft.subject === null ? null : (
        <>
          {factChoice('started')}
          {factChoice('submitted')}
          <StatusChoice
            id={id('evidence')}
            legend={recordWords.evidenceLegend}
            hint={recordWords.evidenceHint}
            options={YES_NO}
            value={draft.evidenceHeld ? 'yes' : 'no'}
            onChange={(value) => onChange({ ...draft, evidenceHeld: value === 'yes' }, id('evidence'))}
          />
          {factChoice('verificationRequested')}
          {factChoice('response')}
          {draft.response.reported ? (
            <StatusChoice
              id={id('responseKind')}
              legend={recordWords.responseKindLegend}
              options={[
                ...KIND_ORDER.map((value) => ({ value, label: responseKindWords[value] })),
                { value: NO_KIND, label: recordWords.notWrittenDown },
              ]}
              value={draft.responseKind ?? NO_KIND}
              onChange={(value) => onChange({ ...draft, responseKind: pick(KIND_ORDER, value) }, id('responseKind'))}
            />
          ) : null}
          {triChoice('issued', recordWords.issuedLegend[kind], recordWords.issuedHint)}
          {triChoice('usable', recordWords.usableLegend[kind])}
          <p>{recordWords.neverChangesMoney}</p>
          {draft.subject === 'cardBalanceReturn' ? (
            <StatusChoice
              id={id('access')}
              legend={recordWords.accessLegend}
              options={ACCESS_ORDER.map((value) => ({ value, label: cardAccessWords[value] }))}
              value={draft.access}
              onChange={(value) => {
                const access = pick(ACCESS_ORDER, value)
                if (access !== null) onChange({ ...draft, access }, id('access'))
              }}
            />
          ) : null}
          {withNote ? (
            <TextField
              id={id('note')}
              label={recordWords.noteLabel}
              hint={recordWords.noteHint}
              value={draft.note}
              maxLength={MAX_NOTE}
              onChange={(note) => onChange({ ...draft, note }, id('note'))}
              error={errors.get(id('note'))}
            />
          ) : null}
        </>
      )}
    </>
  )
}
