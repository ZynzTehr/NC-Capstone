// src/features/spending-plan/money-hero.tsx
// Hero usable-money display and red-clipped shortfall ticket on the Spending Plan screen.
import type { ReactElement, RefObject } from 'react'
import { formatDate, formatMoney, type Session } from '../../domain'
import { balancePhrase, dollarsOf, isShort, shortDate, type SpendingPlanData } from '../../domain/spending-plan'
import { GuideArt } from '../../design/layout/guide-art'
import { GuideIcon } from '../../design/layout/guide-icons'
import { Eyebrow } from '../../design/primitives/eyebrow'
import { ScreenHeading } from '../../app/screen-heading'
import { helpAttr } from '../../design/primitives/targets'
import type { MoneyModalKind } from './money-dialogs'
import styles from './money-hero.module.css'
import shared from './money.module.css'

export function MoneyHero(props: {
  heroRef: RefObject<HTMLElement | null>
  session: Session
  plan: SpendingPlanData
  heroFigure: string
  onOpenModal: (kind: Exclude<MoneyModalKind, null>, trigger: HTMLElement | null) => void
}): ReactElement {
  const { heroRef, session, plan, heroFigure, onOpenModal } = props
  const usableText = formatMoney(plan.usableTotal, plan.labelOf)
  const endText = formatMoney(plan.withoutPay.endBalance, plan.labelOf)
  const pocketShort = plan.withoutPay.pocketShortfall
  const showPocketShort = pocketShort !== null && (plan.shortfall === null || pocketShort.date < plan.shortfall.date)

  return (
    <section ref={heroRef} className={styles.focusHead} aria-label="Today and upcoming shortfall">
      <div className={styles.personalToday} {...helpAttr('picture-usable')}>
        <div className={styles.kickerRow}>
          <div className={styles.nowKicker}>
            {session.fictional !== null ? 'Example · ' : ''}
            {shortDate(plan.asOf)} · Money on hand
          </div>
          <Eyebrow />
        </div>
        <ScreenHeading
          className={heroFigure.length > 7 ? `${styles.heroFigure} ${styles.heroLong}` : styles.heroFigure}
        >
          {heroFigure}
        </ScreenHeading>
        <p className={styles.lede}>
          <strong className={styles.ledeStrong}>{balancePhrase(plan.todayAfter, plan.labelOf)}</strong> after today’s
          costs{' '}
          <button
            type="button"
            className={styles.infoBtn}
            aria-label="How is this added up?"
            onClick={(event) => onOpenModal('today', event.currentTarget)}
          >
            <GuideIcon name="info" size={20} />
          </button>
        </p>
        {usableText.lines.length > 0 ? <p className={styles.ledeNote}>{usableText.lines.join('; ')}</p> : null}

        <div className={styles.heroActions}>
          <button
            type="button"
            className={shared.primaryLight}
            onClick={(event) => onOpenModal('purchase', event.currentTarget)}
          >
            <span>What if I buy it?</span>
            <GuideIcon name="next" size={18} />
          </button>
          <button
            type="button"
            className={styles.minorLight}
            {...helpAttr('picture-change')}
            onClick={(event) => onOpenModal('edit', event.currentTarget)}
          >
            <GuideIcon name="edit" size={17} />
            <span>Update my plan</span>
          </button>
        </div>
      </div>

      <aside className={`${styles.aheadTicket} surface-paper`} {...helpAttr('picture-howlong')}>
        <GuideArt name="clip" className={styles.clip} />
        <div className={styles.ticketInner}>
          <div className={styles.ticketKicker}>
            {plan.shortfall !== null ? `${shortDate(plan.shortfall.date)} · Without new pay` : 'Without new pay'}
          </div>
          <h2 className={styles.ticketHeading} {...(plan.shortfall !== null ? helpAttr('picture-first-short') : {})}>
            {plan.shortfall !== null
              ? `${dollarsOf(plan.shortfall.gapCents)} short`
              : `${balancePhrase(plan.withoutPay.endBalance, plan.labelOf)} on ${shortDate(plan.planEndDate)}`}
          </h2>
          {plan.shortfall !== null ? (
            <>
              <p className={styles.ticketCopy}>
                You’d start with {dollarsOf(plan.shortfall.startCents)} and need{' '}
                {plan.shortfall.partial ? 'at least ' : ''}
                {dollarsOf(plan.shortfall.needCents)} for the day.
              </p>
              {plan.shortfall.withPayBalance !== null && plan.hasCountedPay ? (
                <p className={styles.gapContrast}>
                  If pay is ready on time, you’d {isShort(plan.shortfall.withPayBalance) ? 'be ' : 'have '}
                  {balancePhrase(plan.shortfall.withPayBalance, plan.labelOf)}.
                </p>
              ) : null}
              <details className={styles.gapMath}>
                <summary className={styles.gapSummary}>
                  <span>How we got this amount</span>
                  <GuideIcon name="caret" size={16} />
                </summary>
                <div className={styles.gapBody}>
                  <div className={styles.gapPair}>
                    <span>Start of {shortDate(plan.shortfall.date)}</span>
                    <strong>{dollarsOf(plan.shortfall.startCents)}</strong>
                  </div>
                  {plan.shortfall.items.map((item) => (
                    <div key={`${item.costId}-${item.label}`} className={styles.gapPair}>
                      <span>{item.label}</span>
                      <strong>{item.cents === null ? 'Unknown' : `−${dollarsOf(item.cents)}`}</strong>
                    </div>
                  ))}
                  <div className={`${styles.gapPair} ${styles.gapResult}`}>
                    <span>Still needed</span>
                    <strong>{dollarsOf(plan.shortfall.gapCents)}</strong>
                  </div>
                </div>
              </details>
            </>
          ) : (
            <p className={styles.ticketCopy}>
              {plan.usableTotal.kind === 'unavailable'
                ? 'Enter the missing balance to see your plan by day.'
                : session.costs.length === 0
                  ? 'No costs listed yet. Add a cost to see when money runs short.'
                  : `Covers the costs you listed through ${shortDate(plan.planEndDate)}.`}
            </p>
          )}
          {showPocketShort ? (
            <p className={styles.gapContrast}>
              {pocketShort.pocket === 'cash' ? 'Cash' : pocketShort.pocket === 'card' ? 'Card' : 'Bank'} runs short
              first: {formatDate(pocketShort.date)}, −{dollarsOf(-pocketShort.cents)} short.
            </p>
          ) : null}
          {endText.lines.length > 0 ? <p className={styles.rowNote}>{endText.lines.join('; ')}</p> : null}
          <button
            type="button"
            className={styles.ticketLink}
            onClick={(event) => onOpenModal('options', event.currentTarget)}
          >
            <span>{plan.shortfall !== null ? 'Show my options' : 'See the details'}</span>
            <GuideIcon name="next" size={17} />
          </button>
        </div>
      </aside>
    </section>
  )
}
