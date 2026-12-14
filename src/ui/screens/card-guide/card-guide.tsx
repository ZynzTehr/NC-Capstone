// src/ui/screens/card-guide/card-guide.tsx
// Third-build Release Card spread (frames 03-card, 04-card-back, 05-fees, 06-mail).
// Preserves reviewed card-guide content, freshness/withdrawn gates, question editor, and single-source-of-truth fees.
import { useCallback, useRef, useState, type ReactElement } from 'react'
import {
  asksHeading,
  cardGuide,
  cardGuideTitle,
  examplesHeading,
  examplesIntro,
  printQuestions,
  questionHint,
  questionLabel,
  questionMaxLength,
  questionMaxLines,
} from '../../../packages/content/index'
import { listSessionCardFees, practiceAtmReceipt, type Session } from '../../../packages/domain'
import { GuideArt } from '../../guide/guide-art'
import { useGuideChrome } from '../../guide/guide-chrome'
import { GuideDialog } from '../../guide/guide-dialog'
import dlg from '../../guide/guide-dialog.module.css'
import { GuideHeader } from '../../guide/guide-header'
import { GuideIcon } from '../../guide/guide-icons'
import { GuideSpread } from '../../guide/guide-spread'
import spread from '../../guide/guide-spread.module.css'
import { Lightroom, MaterialBackdrop } from '../../guide/lightroom'
import { SampleReleaseCard } from '../../guide/sample-release-card'
import { captureSceneDeparture, skipNextSceneTravel, usePropCue } from '../../guide/scene-transition'
import { useSwipe } from '../../guide/use-swipe'
import { Eyebrow } from '../../parts/eyebrow'
import { ExternalLink } from '../../parts/external-link'
import { SourceIndex } from '../../parts/source-index'
import { TextArea } from '../../parts/text-area'
import { useGuideQuestion, useWrenHolder } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import { dollarsOf } from '../money/spending-plan-model'
import { CardFeeDialog } from './card-fee-dialog'
import styles from './card-guide.module.css'
import { ExampleBlock } from './example-block'
import { rememberQuestion, startingQuestion } from './guide-question'

type LessonTab = 'balance' | 'fees' | 'mail'
type MailStage = 'requested' | 'mailed' | 'cashed'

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

const PRACTICE_OWNER_FEES: readonly (0 | 300 | 500)[] = [0, 300, 500]

const CARD_KINDS: readonly {
  tab: string
  title: string
  label: string
  description: string
  question: string
  tone: 'sun' | 'jean' | 'grass' | 'cloth'
}[] = [
  {
    tab: 'Release',
    title: 'Release card',
    label: 'Your money',
    description: 'The money put on this card is yours. Check the available balance and any fees.',
    question: 'Where can I get my money without a fee?',
    tone: 'sun',
  },
  {
    tab: 'Credit',
    title: 'Credit card',
    label: 'Borrowed money',
    description: 'You pay back what you borrow. Look for the minimum payment and due date on your bill.',
    question: 'What if I can’t pay the minimum this month?',
    tone: 'jean',
  },
  {
    tab: 'Debit',
    title: 'Debit card',
    label: 'Your bank balance',
    description: 'The money comes from a bank or credit union account. Check the available amount before spending.',
    question: 'What happens if I spend more than I have?',
    tone: 'grass',
  },
  {
    tab: 'EBT',
    title: 'Benefits card',
    label: 'Benefits',
    description:
      'Look for “EBT” or the name of your benefits program. Food benefits are for eligible food. Keep them separate from cash.',
    question: 'How do I check my food and cash balances separately?',
    tone: 'cloth',
  },
]

export function CardGuide(): ReactElement {
  const navigate = useNavigate()
  const { session, restore } = useSession()
  const holder = useGuideQuestion()
  const wrenHolder = useWrenHolder()
  const chrome = useGuideChrome()
  const today = todayLocal()
  const guide = cardGuide(today)

  const defaultQuestion = guide !== null && 'defaultQuestion' in guide ? guide.defaultQuestion : ''
  const [question, setQuestion] = useState(() => startingQuestion(holder.read(), defaultQuestion))
  const [tab, setTab] = useState<LessonTab>('balance')
  const [tryFees, setTryFees] = useState(false)
  const [feeFocus, setFeeFocus] = useState<'atm' | 'owner'>('atm')
  const [feeFocusChanged, setFeeFocusChanged] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const [ownerFee, setOwnerFee] = useState<0 | 300 | 500>(300)
  const [mailStage, setMailStage] = useState<MailStage>('requested')
  const [cardKindOpen, setCardKindOpen] = useState(false)
  const [cardKindIdx, setCardKindIdx] = useState(0)
  const [feeModalOpen, setFeeModalOpen] = useState(false)
  const [undoState, setUndoState] = useState<{ label: string; previous: Session } | null>(null)
  const [stageNode, setStageNode] = useState<HTMLDivElement | null>(null)
  const [playKey, setPlayKey] = useState(0)
  const scenePanelRef = useRef<HTMLElement>(null)
  const propRef = useRef<HTMLDivElement | null>(null)
  const viewKey = tryFees ? 'try' : tab

  const bindCardStage = useCallback((el: HTMLDivElement | null) => {
    setStageNode(el)
    propRef.current = el
  }, [])

  usePropCue(propRef, viewKey)

  const switchView = (nextTab: LessonTab, nextTry: boolean): void => {
    if (nextTab === tab && nextTry === tryFees) return
    if (tryFees && !nextTry) skipNextSceneTravel()
    captureSceneDeparture({
      scene: 'ride',
      room: scenePanelRef.current?.querySelector('[data-lightroom]') ?? null,
      prop: propRef.current,
    })
    setTab(nextTab)
    setTryFees(nextTry)
    setFlipped(false)
    setMailStage('requested')
    setFeeFocusChanged(false)
    setPlayKey((k) => k + 1)
    document.documentElement.scrollTop = 0
  }

  // Bounded horizontal touch/pen swipe flips the release card front/back (VISUAL.md) without conflicting with vertical scroll.
  const flipBySwipe = useCallback(() => {
    setFlipped((now) => !now)
  }, [])
  useSwipe(stageNode, tab === 'balance', flipBySwipe)

  if (guide === null || !('defaultQuestion' in guide)) {
    return (
      <GuideSpread scene="ride">
        <ScreenHeading className={spread.headline}>{cardGuideTitle}</ScreenHeading>
        {guide === null ? (
          <p className={styles.copy}>
            This release-card guide is temporarily unavailable while its sources are reviewed.
          </p>
        ) : (
          <>
            <p className={styles.copy}>{guide.head.checkedLine}</p>
            <p className={styles.warning}>{guide.notice}</p>
            <SourceIndex links={guide.sourceIndex} />
          </>
        )}
        <div className={spread.actions}>
          <button type="button" className={spread.primary} onClick={() => navigate('start')}>
            <span>All topics</span>
          </button>
        </div>
      </GuideSpread>
    )
  }

  const practice = practiceAtmReceipt(ownerFee)
  const activeMail = MAIL_STAGES.find((stage) => stage.id === mailStage) ?? MAIL_STAGES[1]!
  const feeCount = listSessionCardFees(session).length
  const agreementsLink = guide.balanceSources[0]
  const planReady = session.snapshot !== null && session.plan !== null

  const activeCardKind = CARD_KINDS[cardKindIdx] ?? CARD_KINDS[0]!
  const cardKindClass =
    activeCardKind.tone === 'sun'
      ? styles.demoCardSun
      : activeCardKind.tone === 'jean'
        ? styles.demoCardJean
        : activeCardKind.tone === 'cloth'
          ? styles.demoCardCloth
          : styles.demoCardGrass

  const aside = (
    <div key={viewKey} className={styles.stageInner}>
      {tryFees ? (
        <div ref={propRef} className={styles.atmReceipt} data-scene-prop="">
          <MaterialBackdrop tone="receipt" />
          <GuideArt name="coin" className={styles.coinArt} />
          <div className={styles.atmInner}>
            <h2 className={styles.receiptTitle}>ATM receipt</h2>
            <div className={styles.practiceTag}>PRACTICE ONLY</div>
            {(
              [
                ['Starting balance', dollarsOf(practice.startCents)],
                ['Cash taken out', `−${dollarsOf(practice.cashCents)}`],
                ['Card company fee', `−${dollarsOf(practice.issuerFeeCents)}`],
                ['ATM owner’s fee', `−${dollarsOf(practice.ownerFeeCents)}`],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className={styles.atmRow}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
            <div className={`${styles.atmRow} ${styles.atmTotal}`}>
              <span>Still on card</span>
              <strong>{dollarsOf(practice.remainingCardCents)}</strong>
            </div>
          </div>
        </div>
      ) : tab === 'mail' ? (
        <>
          <div ref={propRef} className={styles.mailCheck} data-scene-prop="">
            <div className={styles.mailInner}>
              <MaterialBackdrop tone="reportBlue" />
              <div className={styles.mailContent}>
                <div className={styles.mailHead}>
                  <h2 className={styles.mailTitle}>Money left on card</h2>
                  <span className={styles.mailTag}>EXAMPLE</span>
                </div>
                <div className={styles.mailLine}>
                  <span>Check amount</span>
                  <strong className={styles.mailAmount}>$30.00</strong>
                </div>
                <div className={styles.stampRow}>
                  <span key={activeMail.id} className={styles.stamp}>
                    {activeMail.stamp}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className={styles.mailBtns}>
            {MAIL_STAGES.map((stage) => (
              <button
                key={stage.id}
                type="button"
                aria-pressed={mailStage === stage.id}
                className={mailStage === stage.id ? `${styles.mailBtn} ${styles.mailBtnOn}` : styles.mailBtn}
                onClick={() => setMailStage(stage.id)}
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
              onClick={() => {
                setFeeFocus('atm')
                setFeeFocusChanged(true)
              }}
            >
              <span>Card company fee</span>
              <strong>$2</strong>
            </button>
            <button
              type="button"
              aria-pressed={feeFocus === 'owner'}
              className={feeFocus === 'owner' ? `${styles.discloseBtn} ${styles.discloseBtnOn}` : styles.discloseBtn}
              onClick={() => {
                setFeeFocus('owner')
                setFeeFocusChanged(true)
              }}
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
          <div ref={bindCardStage} className={styles.cardStage} data-scene-prop="">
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
          <button
            type="button"
            className={styles.stagePill}
            aria-pressed={flipped}
            onClick={() => setFlipped((now) => !now)}
          >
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

  return (
    <div className={tryFees ? `${styles.cardSpread} ${styles.cardSpreadFees}` : styles.cardSpread}>
      <div className={`${spread.paperLayer} ${styles.cardPaperLayer}`} aria-hidden="true">
        <MaterialBackdrop tone="paper" />
      </div>

      <div className={`${spread.headerCell} ${styles.cardHeaderCell}`}>
        <GuideHeader
          variant="paper"
          showAllTopics={tryFees}
          askSlotRef={chrome.setAskSlot}
          showWrenSlot={chrome.showWren}
        />
      </div>

      <main id="main" className={styles.cardMain}>
        <div className={styles.cardTop}>
          <Eyebrow />
          <div className={spread.subBar}>
            {tryFees ? (
              <button type="button" className={spread.backLink} onClick={() => switchView(tab, false)}>
                <GuideIcon name="prev" size={16} />
                <span>Release card</span>
              </button>
            ) : (
              <button type="button" className={spread.backLink} onClick={() => navigate('start')}>
                <GuideIcon name="prev" size={16} />
                <span>All topics</span>
              </button>
            )}
          </div>

          {undoState === null ? null : (
            <output className={styles.undoBar}>
              <span>{undoState.label}</span>
              <button
                type="button"
                className={spread.linkBtn}
                onClick={() => {
                  restore(undoState.previous)
                  setUndoState(null)
                }}
              >
                Undo
              </button>
            </output>
          )}

          {tryFees ? (
            <>
              <div className={spread.chapterTag}>
                <span className={spread.chapterNum} aria-hidden="true">
                  01
                </span>
                <span className={spread.chapterLabel}>Release card · Try it</span>
              </div>

              <ScreenHeading className={spread.headline}>
                What does
                <br />
                cash <em className={spread.headlineAccent}>really cost?</em>
              </ScreenHeading>
            </>
          ) : (
            <>
              <div className={spread.chapterTag}>
                <span className={spread.chapterNum} aria-hidden="true">
                  01
                </span>
                <span className={spread.chapterLabel}>Release card</span>
              </div>

              <ScreenHeading className={spread.headline}>
                Using <em className={spread.headlineAccent}>your card.</em>
              </ScreenHeading>

              <nav className={styles.stepPills} aria-label="Release card steps">
                {(
                  [
                    ['balance', '1', 'Balance'],
                    ['fees', '2', 'Fees'],
                    ['mail', '3', 'Money back'],
                  ] as const
                ).map(([id, num, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-current={tab === id ? 'step' : undefined}
                    className={tab === id ? `${styles.stepBtn} ${styles.stepActive}` : styles.stepBtn}
                    onClick={() => switchView(id, false)}
                  >
                    <span className={styles.stepNum} aria-hidden="true">
                      {num}
                    </span>
                    <span>{label}</span>
                  </button>
                ))}
              </nav>
            </>
          )}
        </div>

        <section
          ref={scenePanelRef}
          className={styles.cardScenePanel}
          aria-label="Interactive release card illustration"
          data-side-column=""
        >
          <Lightroom scene="ride" playLight playKey={playKey} />
          {aside}
        </section>

        <div key={viewKey} className={styles.cardBody}>
          {tryFees ? (
            <>
              <p className={`${spread.lede} ${styles.feeLede}`}>
                You have $50 on your card. You take out $20 in cash. The card company charges $2. Pick the ATM owner’s
                fee to see what’s left.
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
                        onClick={() => setOwnerFee(cents)}
                      >
                        {dollarsOf(cents)}
                      </button>
                    )
                  })}
                </div>
              </div>

              <output className={styles.feeResult} aria-live="polite">
                You have {dollarsOf(practice.cashCents)} in cash and {dollarsOf(practice.remainingCardCents)} on the
                card. You paid {dollarsOf(practice.totalFeesCents)} in fees.
              </output>

              <div className={styles.lessonActions}>
                <button type="button" className={spread.primary} onClick={() => setFeeModalOpen(true)}>
                  <span>{feeCount > 0 ? 'Edit my own fees' : 'Use my own fees'}</span>
                  <GuideIcon name="next" size={18} />
                </button>
                <button type="button" className={spread.linkBtn} onClick={() => switchView('mail', false)}>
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
          ) : (
            <>
              {guide.warning === null ? null : <p className={styles.warning}>{guide.warning}</p>}

              {tab === 'balance' ? (
                <>
                  <h2 className={styles.subHeading}>Check your balance</h2>
                  <p className={styles.copy}>
                    A release card is a prepaid card you may have received when you came home. Your available balance is
                    what you can spend now.
                  </p>
                  <p className={styles.copy}>
                    Look for the phone number on the back. Some calls cost money. Check your fee list first if you have
                    it.
                  </p>

                  <button type="button" className={styles.inlineAction} onClick={() => setCardKindOpen(true)}>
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
                        Look in the card mailer or paperwork you received at release. Your own agreement decides what
                        applies — not a brand or state name.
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
                    <button type="button" className={spread.primary} onClick={() => switchView('fees', false)}>
                      <span>Check for fees</span>
                      <GuideIcon name="next" size={18} />
                    </button>
                    <button
                      type="button"
                      className={spread.linkBtn}
                      onClick={() => navigate(planReady ? 'picture' : 'enter')}
                    >
                      {planReady ? 'See my plan' : 'Enter my balances'}
                    </button>
                    <button type="button" className={spread.linkBtn} onClick={() => switchView('fees', true)}>
                      Try a fee example
                    </button>
                  </div>
                  <div className={styles.footTools}>
                    <button type="button" className={styles.inlineAction} onClick={() => navigate('bank')}>
                      <span>Do I need a bank account?</span>
                      <GuideIcon name="next" size={16} />
                    </button>
                  </div>
                </>
              ) : tab === 'fees' ? (
                <>
                  <h2 className={styles.subHeading}>Watch for card fees</h2>
                  <p className={styles.copy}>
                    Some release cards charge for ATM withdrawals, declined transactions, paper checks, or a monthly
                    maintenance fee. Taking everything out in cash isn’t always safest or cheapest — check your fee list
                    before choosing.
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
                    <button type="button" className={spread.primary} onClick={() => setFeeModalOpen(true)}>
                      <span>{feeCount > 0 ? 'Edit my own fees' : 'Use my own fees'}</span>
                      <GuideIcon name="next" size={18} />
                    </button>
                    <button type="button" className={spread.outline} onClick={() => switchView('fees', true)}>
                      Try a fee example
                    </button>
                    <button type="button" className={spread.linkBtn} onClick={() => switchView('mail', false)}>
                      How to get my balance back
                    </button>
                  </div>
                  <div className={styles.footTools}>
                    <button type="button" className={styles.inlineAction} onClick={() => navigate('bank')}>
                      <span>Do I need a bank account?</span>
                      <GuideIcon name="next" size={16} />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className={styles.subHeading}>Get the money left on your card</h2>
                  <p className={styles.copy}>
                    Ask whether you can get the money by check, bank transfer or cash pickup. Each option may cost a
                    different amount.
                  </p>
                  <p className={styles.copy}>
                    Ask what ID or address you need, how long it takes and whether the card will stop working. Count the
                    money once, when you can use it.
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
                      onClick={() => navigate(planReady ? 'picture' : 'enter')}
                    >
                      <span>{planReady ? 'See my plan' : 'Enter my balances'}</span>
                      <GuideIcon name="next" size={18} />
                    </button>
                    <button type="button" className={spread.linkBtn} onClick={() => navigate('bank')}>
                      Explore bank accounts
                    </button>
                  </div>
                </>
              )}

              <details className={styles.fold}>
                <summary className={styles.foldSummary}>
                  <span>Questions to ask & printable sheet ({guide.head.checkedLine})</span>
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
                    onChange={(next) => {
                      setQuestion(next)
                      rememberQuestion(holder, next, guide.defaultQuestion)
                    }}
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
                      onClick={() => navigate('sheet', { sheet: { kind: 'cardGuide', ref: 'balance' } })}
                    >
                      <GuideIcon name="print" size={17} />
                      <span>{printQuestions}</span>
                    </button>
                    <button type="button" className={spread.linkBtn} onClick={() => navigate('record')}>
                      Record what happened
                    </button>
                  </div>
                  <SourceIndex links={guide.balanceSources} />
                </div>
              </details>
            </>
          )}
        </div>
      </main>

      <GuideDialog
        open={cardKindOpen}
        title="Which kind of card do I have?"
        titleId="card-kind-title"
        onClose={() => setCardKindOpen(false)}
        onOpenWren={() => wrenHolder.setOpen(true)}
      >
        <div className={dlg.stack}>
          <p className={dlg.copy}>
            A release card holds your money. A lower payment request is for a <strong>credit card bill</strong>.
          </p>
          <div className={styles.cardKindTabs}>
            {CARD_KINDS.map((kind, idx) => (
              <button
                key={kind.tab}
                type="button"
                aria-pressed={cardKindIdx === idx}
                className={cardKindIdx === idx ? `${styles.cardKindTab} ${styles.cardKindTabOn}` : styles.cardKindTab}
                onClick={() => setCardKindIdx(idx)}
              >
                {kind.tab}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <div key={activeCardKind.tab} className={`${styles.demoCard} ${cardKindClass}`} aria-hidden="true">
              <strong className={styles.demoCardTitle}>{activeCardKind.title}</strong>
              <GuideArt name="chip" className={styles.demoCardChip} />
              <span className={styles.demoCardNum}>•••• · •••• · •••• · ••••</span>
              <small className={styles.demoCardTag}>EXAMPLE</small>
            </div>
            <h3 className={styles.demoCardLabel}>{activeCardKind.label}</h3>
            <p className={dlg.copy}>{activeCardKind.description}</p>
            <div className={spread.kicker}>What to ask</div>
            <blockquote className={styles.askQuote}>{activeCardKind.question}</blockquote>
          </div>
          <p className={dlg.small}>
            Examples only. Compare the words on your card or paperwork. Leave your card number and PIN private.
          </p>
          <div className={dlg.actions}>
            <button type="button" className={dlg.primary} onClick={() => setCardKindOpen(false)}>
              Back to the guide
            </button>
          </div>
        </div>
      </GuideDialog>
      <CardFeeDialog
        open={feeModalOpen}
        session={session}
        defaultDate={session.snapshot?.asOf ?? today}
        onClose={() => setFeeModalOpen(false)}
        onOpenWren={() => wrenHolder.setOpen(true)}
        onCommit={(next, summary) => {
          setUndoState({ label: summary, previous: session })
          restore(next)
        }}
        onGoEnter={() => navigate('enter')}
      />
    </div>
  )
}
