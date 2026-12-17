// src/features/card-bill/prepare-step.tsx
// Step 1 of Card Bill: prepare call, optional offer amount, and live payment comparison slider.
import type { ReactElement } from 'react'
import type { Navigate } from '../../app/shell'
import { debtOwedNote, notReliefLines, unknownTermsLine, type OfficialLink } from '../../content/index'
import { GuideIcon } from '../../design/layout/guide-icons'
import spread from '../../design/layout/guide-spread.module.css'
import { ExternalLink } from '../../design/primitives/external-link'
import {
  forecast,
  formatMoney,
  parseMoney,
  type DatedCost,
  type ForecastInput,
  type ForecastResult,
} from '../../domain'
import { dollarsOf, shortDate } from '../../domain/spending-plan'
import shared from './card-bill.module.css'
import styles from './prepare-step.module.css'

function summarizeCompare(res: ForecastResult): { covered: number; headline: string; sub: string } {
  if (res.endBalance.kind === 'unavailable') {
    return { covered: 0, headline: 'Check balances', sub: `Through ${shortDate(res.window.end)}` }
  }
  const covered =
    res.firstShortDay === null ? res.days.length : res.days.filter((entry) => entry.day < res.firstShortDay!.day).length
  const headline = `${covered} ${covered === 1 ? 'day' : 'days'} covered`
  const endText = formatMoney(res.endBalance, () => '').figure
  return { covered, headline, sub: `${endText} on ${shortDate(res.window.end)}` }
}

export function PrepareStep(props: {
  bill: DatedCost | null
  baseInput: ForecastInput | null
  canCompare: boolean
  hasRequest: boolean
  offerText: string
  offerError: string
  requestLinks: readonly OfficialLink[]
  onChangeOffer: (text: string) => void
  onShowScript: () => void
  onGoPending: () => void
  onNavigate: Navigate
}): ReactElement {
  const {
    bill,
    baseInput,
    canCompare,
    hasRequest,
    offerText,
    offerError,
    requestLinks,
    onChangeOffer,
    onShowScript,
    onGoPending,
    onNavigate,
  } = props

  const billCents = canCompare && bill !== null && bill.amount.kind === 'known' ? bill.amount.cents : null
  const parsedOffer = offerText.trim() === '' ? null : parseMoney(offerText.trim())
  const trialCents =
    billCents !== null &&
    parsedOffer?.ok &&
    parsedOffer.amount.kind === 'known' &&
    parsedOffer.amount.cents >= 0 &&
    parsedOffer.amount.cents < billCents
      ? parsedOffer.amount.cents
      : null
  const originalForecast = canCompare && baseInput !== null ? forecast(baseInput) : null
  const trialForecast =
    canCompare && baseInput !== null && bill !== null && trialCents !== null
      ? forecast({
          ...baseInput,
          costs: baseInput.costs.map((cost) =>
            cost.id === bill.id ? { ...cost, amount: { kind: 'known', cents: trialCents } } : cost,
          ),
          confirmedTerms: baseInput.confirmedTerms.filter((term) => term.costId !== bill.id),
        } satisfies ForecastInput)
      : null
  const origSummary = originalForecast === null ? null : summarizeCompare(originalForecast)
  const trialSummary = trialForecast === null ? null : summarizeCompare(trialForecast)
  const dueShort =
    bill !== null && bill.schedule.kind === 'once' && bill.schedule.on.kind === 'known'
      ? shortDate(bill.schedule.on.date)
      : null

  return (
    <>
      <p className={styles.introLede}>
        If you can’t pay the minimum, contact your credit card company. Ask whether they can lower it for a while or
        pause payments.
      </p>
      <div className={styles.releaseLinkRow}>
        <button type="button" className={spread.linkBtn} onClick={() => onNavigate('card-guide')}>
          <span>Is this for my release card?</span>
          <GuideIcon name="next" size={16} />
        </button>
      </div>
      <details className={styles.tightFold}>
        <summary>
          <span>What is a payment pause?</span>
          <GuideIcon name="caret" size={18} />
        </summary>
        <div className={spread.foldBody}>
          <p>{notReliefLines[0]}</p>
          <p>{debtOwedNote}</p>
          <p>{unknownTermsLine}</p>
        </div>
      </details>
      {requestLinks.map((link) => (
        <div key={link.id} className={styles.extLinkRow}>
          <ExternalLink link={link} text="What to do if you can’t pay the minimum" variant="plain" />
        </div>
      ))}
      <section className={`${styles.serratedCard} ${styles.prepCard}`} aria-labelledby="prepare-call-heading">
        <h2 id="prepare-call-heading" className={styles.prepHead}>
          {canCompare ? 'Compare payments' : 'Prepare my call'}
        </h2>
        <label htmlFor="hardship-offer" className={styles.offerLabel}>
          {canCompare ? 'What can you pay?' : 'What can you pay? (optional)'}
        </label>
        <div className={styles.moneyRow}>
          <span className={styles.dollar} aria-hidden="true">
            $
          </span>
          <input
            id="hardship-offer"
            type="text"
            inputMode="decimal"
            className={styles.moneyInput}
            placeholder={canCompare ? '0.00' : 'Optional'}
            value={offerText}
            onChange={(e) => onChangeOffer(e.target.value)}
          />
        </div>
        {offerError === '' ? null : <p className={shared.summary}>{offerError}</p>}
        <p className={styles.pauseLine}>
          <span>Can’t pay this time?</span>
          <button type="button" className={shared.inlineAction} onClick={() => onChangeOffer('0')}>
            Try $0 for a pause
          </button>
        </p>
        {canCompare && billCents !== null && originalForecast !== null && origSummary !== null ? (
          <div className={styles.compareBlock}>
            <input
              id="hardship-range"
              type="range"
              className={styles.rangeSlider}
              min={0}
              max={billCents}
              step={100}
              value={trialCents ?? billCents}
              aria-label="Try a lower payment"
              aria-valuetext={trialCents !== null ? dollarsOf(trialCents) : `Current minimum ${dollarsOf(billCents)}`}
              onChange={(e) => {
                const nextCents = Number(e.target.value)
                onChangeOffer(nextCents % 100 === 0 ? String(nextCents / 100) : (nextCents / 100).toFixed(2))
              }}
            />
            <div className={styles.rangeScale}>
              <span>$0</span>
              <span>{dollarsOf(billCents)} now</span>
            </div>
            <div className={styles.compareGrid}>
              <div className={styles.compareCell}>
                <span className={styles.compareLabel}>Current plan</span>
                <strong className={styles.compareBig}>{origSummary.headline}</strong>
                <span className={styles.compareSub}>{origSummary.sub}</span>
              </div>
              <div className={`${styles.compareCell} ${styles.compareCellGold}`} aria-live="polite">
                <span className={styles.compareLabel}>If approved</span>
                {trialSummary !== null ? (
                  <>
                    <strong className={styles.compareBig}>{trialSummary.headline}</strong>
                    <span className={styles.compareSub}>{trialSummary.sub}</span>
                  </>
                ) : (
                  <span className={styles.compareEmpty}>Try a lower amount.</span>
                )}
              </div>
            </div>
            <div className={styles.tracks} aria-hidden="true">
              {Array.from({ length: Math.min(36, Math.max(1, originalForecast.days.length)) }, (_, index) => {
                const total = originalForecast.days.length
                const bars = Math.min(36, Math.max(1, total))
                const d = Math.ceil(((index + 1) * total) / bars)
                const cls =
                  d <= origSummary.covered
                    ? `${styles.trackSeg} ${styles.trackCovered}`
                    : trialSummary !== null && d <= trialSummary.covered
                      ? `${styles.trackSeg} ${styles.trackNew}`
                      : styles.trackSeg
                return <span key={index} className={cls} />
              })}
            </div>
            <p className={styles.trialNote} aria-live="polite">
              {trialCents !== null && trialForecast !== null
                ? `If approved, you’d keep ${dollarsOf(billCents - trialCents)} more${dueShort === null ? '' : ` on ${dueShort}`}.${originalForecast.firstShortDay !== null && trialForecast.firstShortDay !== null && originalForecast.firstShortDay.date === trialForecast.firstShortDay.date ? ` You’d still run short on ${shortDate(originalForecast.firstShortDay.date)}.` : ''}`
                : ''}
            </p>
          </div>
        ) : null}
        <p className={styles.dueHint}>
          {billCents !== null
            ? `Your plan still includes ${dollarsOf(billCents)}. `
            : 'The original minimum stays due until the company agrees. '}
          You still owe the remaining balance.
        </p>
        <button type="button" className={`${spread.primary} ${styles.fullBtn}`} onClick={onShowScript}>
          <span>Show me what to say</span>
          <GuideIcon name="next" size={18} />
        </button>
        <p className={styles.prepFoot}>This only prepares a script. You make the call.</p>
      </section>

      {hasRequest ? (
        <p>
          <button type="button" className={spread.linkBtn} onClick={onGoPending}>
            <span>Check or record their reply</span>
            <GuideIcon name="next" size={16} />
          </button>
        </p>
      ) : null}
    </>
  )
}
