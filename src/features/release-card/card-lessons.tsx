// src/features/release-card/card-lessons.tsx
// Release Card lesson tabs (Balance, Fees, Mail), interactive ATM fee practice, and printable questions fold.
import type { ReactElement } from 'react'
import type { Navigate } from '../../app/shell'
import {
  asksHeading,
  examplesHeading,
  examplesIntro,
  printQuestions,
  questionHint,
  questionLabel,
  questionMaxLength,
  questionMaxLines,
  type CardGuideView,
} from '../../content/index'
import { GuideIcon } from '../../design/layout/guide-icons'
import spread from '../../design/layout/guide-spread.module.css'
import { ExternalLink } from '../../design/primitives/external-link'
import { SourceIndex } from '../../design/primitives/source-index'
import { TextArea } from '../../design/primitives/text-area'
import type { practiceAtmReceipt } from '../../domain'
import { dollarsOf } from '../../domain/spending-plan'
import styles from './card-lessons.module.css'
import type { LessonTab } from './card-stage'
import { ExampleBlock } from './example-block'

type ReadyCardGuide = Extract<CardGuideView, { defaultQuestion: string }>
const PRACTICE_OWNER_FEES: readonly (0 | 300 | 500)[] = [0, 300, 500]

export function CardLessons(props: {
  guide: ReadyCardGuide
  tab: LessonTab
  tryFees: boolean
  ownerFee: 0 | 300 | 500
  practice: ReturnType<typeof practiceAtmReceipt>
  feeCount: number
  planReady: boolean
  question: string
  onChangeQuestion: (next: string) => void
  onSelectOwnerFee: (cents: 0 | 300 | 500) => void
  onSwitchView: (nextTab: LessonTab, nextTry: boolean) => void
  onOpenCardKind: () => void
  onOpenFeeModal: () => void
  onNavigate: Navigate
}): ReactElement {
  const {
    guide,
    tab,
    tryFees,
    ownerFee,
    practice,
    feeCount,
    planReady,
    question,
    onChangeQuestion,
    onSelectOwnerFee,
    onSwitchView,
    onOpenCardKind,
    onOpenFeeModal,
    onNavigate,
  } = props
  const agreementsLink = guide.balanceSources[0]

  if (tryFees) {
    return (
      <>
        <p className={`${spread.lede} ${styles.feeLede}`}>
          You have $50 on your card. You take out $20 in cash. The card company charges $2. Pick the ATM owner’s fee to
          see what’s left.
        </p>

        <div>
          <strong className={styles.fieldLabel}>ATM owner’s fee</strong>
          <div className={styles.feeRow}>
            {PRACTICE_OWNER_FEES.map((cents) => {
              const selected = ownerFee === cents
              return (
                <button
                  key={cents}
                  type="button"
                  className={selected ? `${styles.feeChip} ${styles.feeChipOn}` : styles.feeChip}
                  aria-pressed={selected}
                  onClick={() => onSelectOwnerFee(cents)}
                >
                  {dollarsOf(cents)}
                </button>
              )
            })}
          </div>
        </div>

        <output className={styles.feeResult} aria-live="polite">
          You have {dollarsOf(practice.cashCents)} in cash and {dollarsOf(practice.remainingCardCents)} on the card. You
          paid {dollarsOf(practice.totalFeesCents)} in fees.
        </output>

        <div className={styles.lessonActions}>
          <button type="button" className={spread.primary} onClick={onOpenFeeModal}>
            <span>{feeCount > 0 ? 'Edit my own fees' : 'Use my own fees'}</span>
            <GuideIcon name="next" size={18} />
          </button>
          <button type="button" className={spread.linkBtn} onClick={() => onSwitchView('mail', false)}>
            How to get my balance back
          </button>
        </div>

        <p className={styles.disclaimer}>Practice stays separate. Use your own fees to add them to your plan.</p>
        {agreementsLink === undefined ? null : (
          <ExternalLink
            link={agreementsLink}
            text="How to read a card’s fee list"
            variant="plain"
            hasSourceIndex={false}
          />
        )}
      </>
    )
  }

  return (
    <>
      {guide.warning === null ? null : <p className={styles.warning}>{guide.warning}</p>}

      {tab === 'balance' ? (
        <>
          <h2 className={styles.subHeading}>Check your balance</h2>
          <p className={styles.copy}>
            A release card is a prepaid card you may have received when you came home. Your available balance is what
            you can spend now.
          </p>
          <p className={styles.copy}>
            Look for the phone number on the back. Some calls cost money. Check your fee list first if you have it.
          </p>

          <button type="button" className={styles.inlineAction} onClick={onOpenCardKind}>
            <span>Which kind of card do I have?</span>
            <GuideIcon name="next" size={16} />
          </button>

          <details className={styles.fold}>
            <summary className={styles.foldSummary}>
              <span>Where’s my fee list?</span>
              <GuideIcon name="caret" size={16} />
            </summary>
            <div className={styles.foldBody}>
              <p className={styles.copy}>
                Look in the card mailer or paperwork you received at release. Your own agreement decides what applies —
                not a brand or state name.
              </p>
              {agreementsLink === undefined ? null : <ExternalLink link={agreementsLink} variant="plain" />}
            </div>
          </details>

          <div className={styles.askBlock}>
            <div className={spread.kicker}>What to ask</div>
            <blockquote className={styles.askQuote}>
              How much can I spend today? How can I check my balance for free?
            </blockquote>
          </div>

          <div className={styles.lessonActions}>
            <button type="button" className={spread.primary} onClick={() => onSwitchView('fees', false)}>
              <span>Check for fees</span>
              <GuideIcon name="next" size={18} />
            </button>
            <button
              type="button"
              className={spread.linkBtn}
              onClick={() => onNavigate(planReady ? 'picture' : 'enter')}
            >
              {planReady ? 'See my plan' : 'Enter my balances'}
            </button>
            <button type="button" className={spread.linkBtn} onClick={() => onSwitchView('fees', true)}>
              Try a fee example
            </button>
          </div>
          <div className={styles.footTools}>
            <button type="button" className={styles.inlineAction} onClick={() => onNavigate('bank')}>
              <span>Do I need a bank account?</span>
              <GuideIcon name="next" size={16} />
            </button>
          </div>
        </>
      ) : tab === 'fees' ? (
        <>
          <h2 className={styles.subHeading}>Watch for card fees</h2>
          <p className={styles.copy}>
            Some release cards charge for ATM withdrawals, declined transactions, paper checks, or a monthly maintenance
            fee. Taking everything out in cash isn’t always safest or cheapest — check your fee list before choosing.
          </p>
          <p className={styles.copy}>
            If you already know a fee or withdrawal, add it to your plan once so both forecasts stay accurate.
            {feeCount > 0
              ? ` You currently have ${feeCount} card fee ${feeCount === 1 ? 'entry' : 'entries'} in your plan.`
              : ''}
          </p>

          <details className={styles.fold}>
            <summary className={styles.foldSummary}>
              <span>{examplesHeading}</span>
              <GuideIcon name="caret" size={16} />
            </summary>
            <div className={styles.foldBody}>
              {examplesIntro.map((line) => (
                <p key={line} className={styles.copy}>
                  {line}
                </p>
              ))}
              {guide.examples.map((example) => (
                <ExampleBlock key={example.head.id} example={example} />
              ))}
            </div>
          </details>

          <div className={styles.askBlock}>
            <div className={spread.kicker}>What to ask</div>
            <blockquote className={styles.askQuote}>
              Which ATM or teller options are free, and when does a monthly fee start?
            </blockquote>
          </div>

          <div className={styles.lessonActions}>
            <button type="button" className={spread.primary} onClick={onOpenFeeModal}>
              <span>{feeCount > 0 ? 'Edit my own fees' : 'Use my own fees'}</span>
              <GuideIcon name="next" size={18} />
            </button>
            <button type="button" className={spread.outline} onClick={() => onSwitchView('fees', true)}>
              Try a fee example
            </button>
            <button type="button" className={spread.linkBtn} onClick={() => onSwitchView('mail', false)}>
              How to get my balance back
            </button>
          </div>
          <div className={styles.footTools}>
            <button type="button" className={styles.inlineAction} onClick={() => onNavigate('bank')}>
              <span>Do I need a bank account?</span>
              <GuideIcon name="next" size={16} />
            </button>
          </div>
        </>
      ) : (
        <>
          <h2 className={styles.subHeading}>Get the money left on your card</h2>
          <p className={styles.copy}>
            Ask whether you can get the money by check, bank transfer or cash pickup. Each option may cost a different
            amount.
          </p>
          <p className={styles.copy}>
            Ask what ID or address you need, how long it takes and whether the card will stop working. Count the money
            once, when you can use it.
          </p>

          <details className={styles.fold}>
            <summary className={styles.foldSummary}>
              <span>Can I move it to a bank?</span>
              <GuideIcon name="caret" size={16} />
            </summary>
            <div className={styles.foldBody}>
              {guide.pending.map((line) => (
                <p key={line} className={styles.copy}>
                  {line}
                </p>
              ))}
            </div>
          </details>

          <div className={styles.askBlock}>
            <div className={spread.kicker}>What to ask</div>
            <blockquote className={styles.askQuote}>
              How can I get my full balance back? What will it cost and when can I use the money?
            </blockquote>
          </div>

          <div className={styles.lessonActions}>
            <button
              type="button"
              className={spread.primary}
              onClick={() => onNavigate(planReady ? 'picture' : 'enter')}
            >
              <span>{planReady ? 'See my plan' : 'Enter my balances'}</span>
              <GuideIcon name="next" size={18} />
            </button>
            <button type="button" className={spread.linkBtn} onClick={() => onNavigate('bank')}>
              Explore bank accounts
            </button>
          </div>
        </>
      )}

      <details className={styles.fold}>
        <summary className={styles.foldSummary}>
          <span>Questions to ask &amp; printable sheet ({guide.head.checkedLine})</span>
          <GuideIcon name="caret" size={16} />
        </summary>
        <div className={styles.foldBody}>
          <TextArea
            id="guide-question"
            label={questionLabel}
            hint={questionHint}
            value={question}
            maxLength={questionMaxLength}
            maxLines={questionMaxLines}
            onChange={onChangeQuestion}
          />
          <h3>{asksHeading}</h3>
          <ul className={styles.list}>
            {guide.asks.map((ask) => (
              <li key={ask}>{ask}</li>
            ))}
          </ul>
          {guide.askNotes.map((line) => (
            <p key={line} className={styles.copy}>
              {line}
            </p>
          ))}
          <div className={spread.actions}>
            <button
              type="button"
              className={spread.outline}
              onClick={() => onNavigate('sheet', { sheet: { kind: 'cardGuide', ref: 'balance' } })}
            >
              <GuideIcon name="print" size={17} />
              <span>{printQuestions}</span>
            </button>
            <button type="button" className={spread.linkBtn} onClick={() => onNavigate('record')}>
              Record what happened
            </button>
          </div>
          <SourceIndex links={guide.balanceSources} />
        </div>
      </details>
    </>
  )
}
