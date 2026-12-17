// src/features/release-card/card-stage.tsx
// Right-hand interactive release-card illustration stage (3D flip card, two-fee card, ATM receipt, mail check).
import type { ReactElement, RefObject } from 'react'
import { GuideArt } from '../../design/layout/guide-art'
import { GuideIcon } from '../../design/layout/guide-icons'
import { SampleReleaseCard } from '../../design/layout/sample-release-card'
import type { practiceAtmReceipt } from '../../domain'
import { dollarsOf } from '../../domain/spending-plan'
import styles from './card-flip-stage.module.css'
import propsCss from './card-props-stage.module.css'

export type LessonTab = 'balance' | 'fees' | 'mail'
export type MailStage = 'requested' | 'mailed' | 'cashed'

const MAIL_STAGES: readonly { id: MailStage; label: string; stamp: string; caption: string }[] = [
  {
    id: 'requested',
    label: 'Requested',
    stamp: 'REQUESTED',
    caption: 'You asked for the $30 check. Count it once it clears.',
  },
  {
    id: 'mailed',
    label: 'Mailed',
    stamp: 'IN THE MAIL',
    caption: 'The $30 check is in the mail. You have $0 in cash so far.',
  },
  {
    id: 'cashed',
    label: 'Cashed',
    stamp: 'CASHED',
    caption: 'Now the $30 is cash you can spend.',
  },
]

export function CardStage(props: {
  viewKey: string
  tab: LessonTab
  tryFees: boolean
  practice: ReturnType<typeof practiceAtmReceipt>
  flipped: boolean
  feeFocus: 'atm' | 'owner'
  feeFocusChanged: boolean
  mailStage: MailStage
  propRef: RefObject<HTMLDivElement | null>
  onBindCardStage: (el: HTMLDivElement | null) => void
  onToggleFlip: () => void
  onSelectFeeFocus: (focus: 'atm' | 'owner') => void
  onSelectMailStage: (stage: MailStage) => void
}): ReactElement {
  const {
    viewKey,
    tab,
    tryFees,
    practice,
    flipped,
    feeFocus,
    feeFocusChanged,
    mailStage,
    propRef,
    onBindCardStage,
    onToggleFlip,
    onSelectFeeFocus,
    onSelectMailStage,
  } = props
  const activeMail = MAIL_STAGES.find((stage) => stage.id === mailStage) ?? MAIL_STAGES[1]!

  return (
    <div key={viewKey} className={styles.stageInner}>
      {tryFees ? (
        <div ref={propRef} className={`${propsCss.atmReceipt} surface-receipt`} data-scene-prop="">
          <GuideArt name="coin" className={propsCss.coinArt} />
          <div className={propsCss.atmInner}>
            <h2 className={propsCss.receiptTitle}>ATM receipt</h2>
            <div className={propsCss.practiceTag}>PRACTICE ONLY</div>
            {(
              [
                ['Starting balance', dollarsOf(practice.startCents)],
                ['Cash taken out', `−${dollarsOf(practice.cashCents)}`],
                ['Card company fee', `−${dollarsOf(practice.issuerFeeCents)}`],
                ['ATM owner’s fee', `−${dollarsOf(practice.ownerFeeCents)}`],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className={propsCss.atmRow}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
            <div className={`${propsCss.atmRow} ${propsCss.atmTotal}`}>
              <span>Still on card</span>
              <strong>{dollarsOf(practice.remainingCardCents)}</strong>
            </div>
          </div>
        </div>
      ) : tab === 'mail' ? (
        <>
          <div ref={propRef} className={propsCss.mailCheck} data-scene-prop="">
            <div className={`${propsCss.mailInner} surface-report-blue`}>
              <div className={propsCss.mailContent}>
                <div className={propsCss.mailHead}>
                  <h2 className={propsCss.mailTitle}>Money left on card</h2>
                  <span className={propsCss.mailTag}>EXAMPLE</span>
                </div>
                <div className={propsCss.mailLine}>
                  <span>Check amount</span>
                  <strong className={propsCss.mailAmount}>$30.00</strong>
                </div>
                <div className={propsCss.stampRow}>
                  <span key={activeMail.id} className={propsCss.stamp}>
                    {activeMail.stamp}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className={propsCss.mailBtns}>
            {MAIL_STAGES.map((stage) => (
              <button
                key={stage.id}
                type="button"
                aria-pressed={mailStage === stage.id}
                className={mailStage === stage.id ? `${propsCss.mailBtn} ${propsCss.mailBtnOn}` : propsCss.mailBtn}
                onClick={() => onSelectMailStage(stage.id)}
              >
                {stage.label}
              </button>
            ))}
          </div>
          <output className={styles.stageCaption}>{activeMail.caption}</output>
        </>
      ) : tab === 'fees' ? (
        <>
          <div ref={propRef} className={styles.feeDisclosure} data-scene-prop="">
            <span className={styles.feeKicker}>Example · Take out $20</span>
            <h2 className={styles.feeTitle}>Two separate fees</h2>
            <button
              type="button"
              aria-pressed={feeFocus === 'atm'}
              className={feeFocus === 'atm' ? `${styles.discloseBtn} ${styles.discloseBtnOn}` : styles.discloseBtn}
              onClick={() => onSelectFeeFocus('atm')}
            >
              <span>Card company fee</span>
              <strong>$2</strong>
            </button>
            <button
              type="button"
              aria-pressed={feeFocus === 'owner'}
              className={feeFocus === 'owner' ? `${styles.discloseBtn} ${styles.discloseBtnOn}` : styles.discloseBtn}
              onClick={() => onSelectFeeFocus('owner')}
            >
              <span>ATM owner’s fee</span>
              <strong>$3</strong>
            </button>
            <p
              key={feeFocus}
              className={feeFocusChanged ? `${styles.feeNote} ${styles.feeNoteSwap}` : styles.feeNote}
              aria-live="polite"
            >
              {feeFocus === 'atm'
                ? 'This ATM isn’t one of the card company’s partners. In this example, the company charges you $2.'
                : 'The machine’s owner charges another $3 here. Look for this fee on the ATM screen.'}
            </p>
          </div>
          <p className={styles.stageCaption}>Select a fee to see why it’s charged.</p>
        </>
      ) : (
        <>
          <div ref={onBindCardStage} className={styles.cardStage} data-scene-prop="">
            <div className={flipped ? `${styles.cardRotor} ${styles.cardFlipped}` : styles.cardRotor}>
              <div className={`${styles.cardFace} ${styles.cardFront}`} aria-hidden={flipped}>
                <SampleReleaseCard variant="lesson" />
              </div>
              <div className={`${styles.cardFace} ${styles.cardBack}`} aria-hidden={!flipped}>
                <div className={styles.magStripe} aria-hidden="true" />
                <div className={styles.sigStrip} aria-hidden="true" />
                <div className={styles.helpLine}>
                  <span>Cardholder help</span>
                  <span className={styles.phoneRing}>
                    1-800-XXX-XXXX
                    <svg className={styles.ringOval} viewBox="0 0 210 58" aria-hidden="true" focusable="false">
                      <path
                        className={styles.ringPath}
                        d="M16 32C24 8 178 4 198 20C208 29 190 50 126 52C58 54 6 48 12 27"
                      />
                    </svg>
                  </span>
                </div>
                <div className={styles.backNote}>EXAMPLE ONLY</div>
              </div>
            </div>
          </div>
          <button type="button" className={styles.stagePill} aria-pressed={flipped} onClick={onToggleFlip}>
            <GuideIcon name="turn" size={18} />
            <span>{flipped ? 'See the front' : 'Turn the card over'}</span>
          </button>
          <p className={styles.stageCaption}>
            {flipped
              ? 'Find the help number on your own card or paperwork.'
              : 'Example card. Yours may look different.'}
          </p>
        </>
      )}
    </div>
  )
}
