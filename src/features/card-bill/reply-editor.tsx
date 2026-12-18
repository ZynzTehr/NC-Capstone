// src/features/card-bill/reply-editor.tsx
// Issuer reply editor form on the Card Bill pending screen.
import type { ReactElement } from 'react'
import { PAY_NAMED } from '../../app/memory'
import type { Navigate } from '../../app/shell'
import { debtOwedNote, notReliefHeading, zeroBufferLine } from '../../content/index'
import spread from '../../design/layout/guide-spread.module.css'
import { CheckList } from '../../design/primitives/check-list'
import controls from '../../design/primitives/controls.module.css'
import { distinctNames } from '../../design/primitives/distinct-names'
import { MoneyField } from '../../design/primitives/money-field'
import { ProjectedAmount } from '../../design/primitives/projected-amount'
import { StatusChoice } from '../../design/primitives/status-choice'
import {
  CHANGE_PAY_BUTTON,
  hardshipQuestionIds,
  hardshipStatusMeanings,
  hardshipStatusOrder,
  hardshipTag,
  hardshipTopicWords,
  MAX_REPORTED_EXTRAS,
  type DatedCost,
  type PlanWindow,
  type Session,
} from '../../domain'
import { hardshipBranchRows, hardshipPayNote } from '../../sheets/index'
import { nextExtraKey, toCardBillDraft, type TermsDraft } from './card-bill-form'
import { DayInput, pick } from './card-bill-shared'
import * as words from './card-bill-words'
import styles from './card-bill.module.css'

export function ReplyEditor(props: {
  session: Session
  bill: DatedCost | null
  plan: PlanWindow | null
  terms: TermsDraft
  errors: ReadonlyMap<string, string>
  summary: string
  hasPicture: boolean
  onUpdateTerms: (patch: Partial<TermsDraft>, clear?: string[]) => void
  onSaveTerms: () => void
  onNavigate: Navigate
}): ReactElement {
  const { session, bill, plan, terms, errors, summary, hasPicture, onUpdateTerms, onSaveTerms, onNavigate } = props
  const branches = hardshipBranchRows(session)
  const payNote = branches.length > 0 ? hardshipPayNote(session) : null
  const extraLegends = distinctNames(terms.extras.map(() => words.extraLegend))

  return (
    <section className={`${spread.card} ${styles.section}`} aria-labelledby="reply-editor-heading">
      <h3 id="reply-editor-heading" className={styles.subHeading}>
        {words.sectionAnswer}
      </h3>
      <p className={spread.muted}>{`${notReliefHeading}. ${debtOwedNote}`}</p>
      <MoneyField
        id="proposed"
        label={words.proposedLabel}
        value={terms.proposed}
        allowUnknown
        onChange={(proposed) => onUpdateTerms({ proposed }, ['proposed'])}
        error={errors.get('proposed')}
      />
      <StatusChoice
        id="status"
        legend={words.statusLegend}
        options={hardshipStatusOrder.map((v) => ({
          value: v,
          label: `${hardshipTag(v)} ${hardshipStatusMeanings[v]}`,
        }))}
        value={terms.status}
        onChange={(v) => {
          const st = pick(hardshipStatusOrder, v)
          if (st === null) return
          const saved = toCardBillDraft(session, bill).terms
          onUpdateTerms(
            {
              status: st,
              confirmedPayment: saved.confirmedPayment,
              confirmedFrom: saved.confirmedFrom,
              confirmedThrough: saved.confirmedThrough,
              confirmedOn: saved.confirmedOn,
            },
            ['status', 'confirmed:payment', 'confirmed:from', 'confirmed:through', 'confirmed:on'],
          )
        }}
        error={errors.get('status')}
      />
      <CheckList
        id="unknownTerms"
        legend={words.unknownLegend}
        hint={words.unknownHint}
        options={hardshipQuestionIds.map((id) => ({ value: id, label: hardshipTopicWords[id] }))}
        values={terms.unknownTerms}
        onChange={(unknownTerms) => onUpdateTerms({ unknownTerms })}
      />
      {terms.status === 'confirmedEffective' ? (
        <>
          <h4 className={styles.subHeading}>{words.confirmedHeading}</h4>
          <MoneyField
            id="confirmed:payment"
            label={words.confirmedPaymentLabel}
            value={terms.confirmedPayment}
            allowUnknown={false}
            onChange={(confirmedPayment) => onUpdateTerms({ confirmedPayment }, ['confirmed:payment'])}
            error={errors.get('confirmed:payment')}
          />
          <DayInput
            id="confirmed:from"
            label={words.confirmedFromLabel}
            plan={plan}
            value={terms.confirmedFrom}
            onChange={(confirmedFrom) => onUpdateTerms({ confirmedFrom }, ['confirmed:from', 'confirmed:through'])}
            otherFieldLabel={words.confirmedFromDateField}
            error={errors.get('confirmed:from')}
          />
          <DayInput
            id="confirmed:through"
            label={words.confirmedThroughLabel}
            plan={plan}
            value={terms.confirmedThrough}
            onChange={(confirmedThrough) => onUpdateTerms({ confirmedThrough }, ['confirmed:through'])}
            otherFieldLabel={words.confirmedThroughDateField}
            unknownLabel={words.throughUnknown}
            noPlanHint={words.unknownNoPlanHint}
            error={errors.get('confirmed:through')}
          />
          <DayInput
            id="confirmed:on"
            label={words.confirmedOnLabel}
            plan={plan}
            value={terms.confirmedOn}
            onChange={(confirmedOn) => onUpdateTerms({ confirmedOn }, ['confirmed:on'])}
            otherFieldLabel={words.confirmedOnDateField}
            unknownLabel={words.onUnknown}
            noPlanHint={words.unknownNoPlanHint}
            error={errors.get('confirmed:on')}
          />
        </>
      ) : null}
      <h4 className={styles.subHeading}>{words.extrasHeading}</h4>
      <p className={spread.muted}>{words.extrasHint}</p>
      {terms.extras.map((extra, index) => (
        <fieldset key={extra.key} className={styles.extraGroup}>
          <legend>{extraLegends[index] ?? words.extraLegend}</legend>
          <MoneyField
            id={`extra:${extra.key}:amount`}
            label={words.extraAmountLabel}
            value={extra.amount}
            allowUnknown
            onChange={(amount) =>
              onUpdateTerms({ extras: terms.extras.map((i) => (i.key === extra.key ? { ...i, amount } : i)) }, [
                `extra:${extra.key}:amount`,
              ])
            }
            error={errors.get(`extra:${extra.key}:amount`)}
          />
          <DayInput
            id={`extra:${extra.key}:on`}
            label={words.extraDayLabel}
            plan={plan}
            value={extra.on}
            onChange={(on) =>
              onUpdateTerms({ extras: terms.extras.map((i) => (i.key === extra.key ? { ...i, on } : i)) }, [
                `extra:${extra.key}:on`,
              ])
            }
            otherFieldLabel={words.extraDateField}
            unknownLabel={words.onUnknown}
            noPlanHint={words.unknownNoPlanHint}
            error={errors.get(`extra:${extra.key}:on`)}
          />
          <button
            type="button"
            className={controls.plain}
            onClick={() =>
              onUpdateTerms({ extras: terms.extras.filter((i) => i.key !== extra.key) }, [
                `extra:${extra.key}:amount`,
                `extra:${extra.key}:on`,
              ])
            }
          >
            {words.extraRemove}
          </button>
        </fieldset>
      ))}
      {terms.extras.length < MAX_REPORTED_EXTRAS ? (
        <button
          type="button"
          className={controls.plain}
          onClick={() =>
            onUpdateTerms({
              extras: [
                ...terms.extras,
                {
                  key: nextExtraKey(terms.extras),
                  amount: { text: '', choice: 'typed' },
                  on: plan === null ? { kind: 'other', date: '' } : { kind: 'none' },
                },
              ],
            })
          }
        >
          {words.extraAdd}
        </button>
      ) : null}
      {branches.length === 0 ? null : (
        <section aria-labelledby="card-bill-effect" className={styles.section}>
          <h4 id="card-bill-effect" className={styles.subHeading}>
            {words.effectHeading}
          </h4>
          {branches.map((branch) => (
            <div key={branch.heading} className={styles.branch}>
              <strong>{branch.heading}</strong>
              <p>
                {`${branch.endLabel}: `}
                <ProjectedAmount money={branch.end} />
              </p>
              <p>{`First short day: ${branch.firstShort}`}</p>
              {branch.zeroBuffer ? <p>{zeroBufferLine}</p> : null}
            </div>
          ))}
          {payNote === null ? null : (
            <p>
              {payNote.screen}{' '}
              <button
                type="button"
                className={controls.plain}
                onClick={() => onNavigate('enter', { editCost: PAY_NAMED })}
              >
                {CHANGE_PAY_BUTTON}
              </button>
            </p>
          )}
        </section>
      )}
      <output className={styles.summary}>{summary}</output>
      <div className={styles.linkRow}>
        <button type="button" className={spread.primary} onClick={onSaveTerms}>
          {words.saveTerms}
        </button>
        {hasPicture ? (
          <button type="button" className={spread.outline} onClick={() => onNavigate('picture')}>
            {words.pictureButton}
          </button>
        ) : null}
      </div>
    </section>
  )
}
