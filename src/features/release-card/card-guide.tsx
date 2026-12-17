// src/features/release-card/card-guide.tsx
// Release Card chapter spread orchestrator: step state, scene transitions, stage prop, lessons, and modals.
import { useCallback, useRef, useState, type ReactElement } from 'react'
import { useGuideQuestion, useWrenHolder } from '../../app/memory'
import { ScreenHeading } from '../../app/screen-heading'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { cardGuide, cardGuideTitle } from '../../content/index'
import { useGuideChrome } from '../../design/layout/guide-chrome'
import { GuideHeader } from '../../design/layout/guide-header'
import { GuideIcon } from '../../design/layout/guide-icons'
import { GuideSpread } from '../../design/layout/guide-spread'
import spreadShell from '../../design/layout/guide-spread-shell.module.css'
import spread from '../../design/layout/guide-spread.module.css'
import { Lightroom } from '../../design/layout/lightroom'
import { captureSceneDeparture, skipNextSceneTravel, usePropCue } from '../../design/layout/scene-transition'
import { TopicObject } from '../../design/layout/topic-object'
import { useSwipe } from '../../design/layout/use-swipe'
import { Eyebrow } from '../../design/primitives/eyebrow'
import { SourceIndex } from '../../design/primitives/source-index'
import { listSessionCardFees, practiceAtmReceipt, type Session } from '../../domain'
import { CardFeeDialog } from './card-fee-dialog'
import styles from './card-guide.module.css'
import { CardKindDialog } from './card-kind-dialog'
import { CardLessons } from './card-lessons'
import { CardStage, type LessonTab, type MailStage } from './card-stage'
import { rememberQuestion, startingQuestion } from './guide-question'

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

  const flipBySwipe = useCallback(() => {
    setFlipped((now) => !now)
  }, [])
  useSwipe(stageNode, tab === 'balance', flipBySwipe)

  if (guide === null || !('defaultQuestion' in guide)) {
    return (
      <GuideSpread scene="ride">
        <ScreenHeading className={spread.headline}>{cardGuideTitle}</ScreenHeading>
        {guide === null ? (
          <p className={spread.lede}>
            This release-card guide is temporarily unavailable while its sources are reviewed.
          </p>
        ) : (
          <>
            <p className={spread.muted}>{guide.head.checkedLine}</p>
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
  const feeCount = listSessionCardFees(session).length
  const planReady = session.snapshot !== null && session.plan !== null

  return (
    <div className={tryFees ? `${styles.cardSpread} ${styles.cardSpreadFees}` : styles.cardSpread}>
      <div className={`${spreadShell.paperLayer} ${styles.cardPaperLayer} surface-paper`} aria-hidden="true" />

      <div className={`${spreadShell.headerCell} ${styles.cardHeaderCell}`}>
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
                <TopicObject id="release" size="tag" />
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
                <TopicObject id="release" size="tag" />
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
          <CardStage
            viewKey={viewKey}
            tab={tab}
            tryFees={tryFees}
            practice={practice}
            flipped={flipped}
            feeFocus={feeFocus}
            feeFocusChanged={feeFocusChanged}
            mailStage={mailStage}
            propRef={propRef}
            onBindCardStage={bindCardStage}
            onToggleFlip={() => setFlipped((now) => !now)}
            onSelectFeeFocus={(next) => {
              setFeeFocus(next)
              setFeeFocusChanged(true)
            }}
            onSelectMailStage={setMailStage}
          />
        </section>

        <div key={viewKey} className={styles.cardBody}>
          <CardLessons
            guide={guide}
            tab={tab}
            tryFees={tryFees}
            ownerFee={ownerFee}
            practice={practice}
            feeCount={feeCount}
            planReady={planReady}
            question={question}
            onChangeQuestion={(next) => {
              setQuestion(next)
              rememberQuestion(holder, next, guide.defaultQuestion)
            }}
            onSelectOwnerFee={setOwnerFee}
            onSwitchView={switchView}
            onOpenCardKind={() => setCardKindOpen(true)}
            onOpenFeeModal={() => setFeeModalOpen(true)}
            onNavigate={navigate}
          />
        </div>
      </main>

      <CardKindDialog
        open={cardKindOpen}
        onClose={() => setCardKindOpen(false)}
        onOpenWren={() => wrenHolder.setOpen(true)}
      />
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
