// src/features/cover/start.tsx
// Third-build cover spread (frame 01-cover): tactile cream contents sheet on the left with stitched seam,
// five topic links paired with tactile pocket objects, human-help and save-options links, bottom resumption links, and reactive denim pocket on the right.
import { Suspense, useEffect, useRef, useState, type ReactElement } from 'react'
import { formatAmount } from '../../domain/format-amount'
import type { MoneySnapshot, Session } from '../../domain/types'
import { useGuideChrome } from '../../design/layout/guide-chrome'
import { GuideHeader } from '../../design/layout/guide-header'
import { GuideIcon } from '../../design/layout/guide-icons'
import { isReducedMotion } from '../../design/layout/scene-transition'
import { TopicObject, type TopicId } from '../../design/layout/topic-object'
import { useMotionLevel } from '../../design/primitives/motion/motion-provider'
import { usePrivateSave } from '../../app/private-save/private-save-context'
import { Eyebrow } from '../../design/primitives/eyebrow'
import { useEntryDraft, useMemory } from '../../app/memory'
import { ScreenHeading } from '../../app/screen-heading'
import { LazyWhereToStartDialog, screens, type ScreenId } from '../../app/screens'
import { useSessionRead } from '../../app/session-context'
import { useNavigate } from '../../app/shell'
import { helpAttr } from '../../design/primitives/help-attr'
import type { TargetId } from '../../design/primitives/targets'
import { PocketScene } from './pocket-scene'
import topicStyles from './start-topics.module.css'
import styles from './start.module.css'

type CoverTopic = {
  id: TopicId
  sceneIndex: number
  title: string
  subtitle: string
  to: ScreenId
  help?: TargetId
}

function usableStartLabel(snapshot: MoneySnapshot | null): string | null {
  if (snapshot === null) return null
  let cents = 0
  let knownCount = 0
  let partial = false
  if (snapshot.cash.kind === 'known') {
    cents += snapshot.cash.cents
    knownCount += 1
  } else {
    partial = true
  }
  if (snapshot.card.amount.kind !== 'notApplicable' && snapshot.card.access === 'available') {
    if (snapshot.card.amount.kind === 'known') {
      cents += snapshot.card.amount.cents
      knownCount += 1
    } else {
      partial = true
    }
  }
  for (const acct of [snapshot.bank?.checking, snapshot.bank?.savings]) {
    if (acct === undefined || !acct.counted) continue
    if (acct.amount.kind === 'known') {
      cents += acct.amount.cents
      knownCount += 1
    } else {
      partial = true
    }
  }
  if (knownCount === 0) return null
  const money = formatAmount({ kind: 'known', cents })
  return partial ? `At least ${money} to start` : `${money} to start`
}

function moneySubtitle(session: Session, draftHeld: boolean): { title: string; subtitle: string } {
  const ready = session.plan !== null && session.snapshot !== null
  if (ready) {
    const startLabel = usableStartLabel(session.snapshot) ?? 'Check balances'
    return {
      title: 'See my spending plan',
      subtitle: `${startLabel} · Review what’s left after bills and daily costs.`,
    }
  }
  if (draftHeld) {
    return {
      title: 'Continue my plan',
      subtitle: 'Pick up where you left off in this tab.',
    }
  }
  return {
    title: 'Plan my money',
    subtitle: 'See what’s left after bills and daily costs.',
  }
}

export function Start(): ReactElement {
  const navigate = useNavigate()
  const { session } = useSessionRead()
  const memory = useMemory()
  const enterDraft = useEntryDraft()
  const chrome = useGuideChrome()
  const save = usePrivateSave()
  const { level } = useMotionLevel()
  const navRef = useRef<HTMLElement>(null)
  const [hovered, setHovered] = useState<number | null>(null)
  const [whereOpen, setWhereOpen] = useState(false)

  const canPreview = (): boolean =>
    level === 'full' &&
    !isReducedMotion() &&
    (typeof matchMedia !== 'function' || matchMedia('(min-width: 580px)').matches)

  const activeHovered = level === 'full' ? hovered : null

  useEffect(() => {
    const nav = navRef.current
    if (nav === null) return undefined
    const onPointerLeave = (event: PointerEvent): void => {
      if (event.pointerType !== 'touch') setHovered(null)
    }
    const onFocusOut = (event: FocusEvent): void => {
      const nextTarget = event.relatedTarget
      if (!(nextTarget instanceof Node) || !nav.contains(nextTarget)) setHovered(null)
    }
    nav.addEventListener('pointerleave', onPointerLeave)
    nav.addEventListener('focusout', onFocusOut)
    return () => {
      nav.removeEventListener('pointerleave', onPointerLeave)
      nav.removeEventListener('focusout', onFocusOut)
    }
  }, [])

  const planReady = session.plan !== null && session.snapshot !== null
  const draftHeld = enterDraft.read() !== null
  const moneyCopy = moneySubtitle(session, draftHeld)
  const creditAvailable = screens.credit?.canShow(memory) === true
  const hardshipActive = session.hardshipRequest !== null && session.hardshipRequest.status !== 'drafted'

  const topics: CoverTopic[] = [
    {
      id: 'release',
      sceneIndex: 0,
      title: 'Use my release card',
      subtitle: 'Check your balance and the cost of getting cash.',
      to: 'card-guide',
    },
    {
      id: 'money',
      sceneIndex: 1,
      title: moneyCopy.title,
      subtitle: moneyCopy.subtitle,
      to: planReady ? 'picture' : 'enter',
      help: 'start-money',
    },
    {
      id: 'food',
      sceneIndex: 2,
      title: 'Food & financial help',
      subtitle: 'Find food today, check for benefits or get help with bills.',
      to: 'routes',
      help: 'start-food',
    },
    {
      id: 'hardship',
      sceneIndex: 3,
      title: hardshipActive ? 'Review my payment request' : 'Lower my credit card payment',
      subtitle: hardshipActive ? 'Review the answer and what’s still due.' : 'Plan a call to your credit card company.',
      to: 'card-bill',
    },
    ...(creditAvailable
      ? [
          {
            id: 'credit' as const,
            sceneIndex: 4,
            title: 'Credit & identity theft',
            subtitle: 'Read a report, check a debt or protect your name.',
            to: 'credit' as const,
          },
        ]
      : []),
  ]

  return (
    <div className={styles.coverGrid}>
      <div className={`${styles.paperLayer} surface-paper`} aria-hidden="true" />

      <div className={styles.headerCell}>
        <GuideHeader variant="cover" askSlotRef={chrome.setAskSlot} showWrenSlot={chrome.showWren} />
      </div>

      <main id="main" className={styles.mainCell}>
        <div className={styles.inside}>
          <Eyebrow />
          <ScreenHeading className={styles.headline}>
            What do you <em className={styles.headlineAccent}>need?</em>
          </ScreenHeading>
          <p className={styles.lede}>
            A money guide for life after release.{' '}
            <button type="button" className={styles.startHelp} onClick={() => setWhereOpen(true)}>
              Where do I start?
            </button>
          </p>

          <nav ref={navRef} className={topicStyles.topicNav} aria-label="Choose a topic">
            {topics.map((topic) => (
              <button
                key={topic.id}
                type="button"
                className={topicStyles.topic}
                {...(topic.help === undefined ? {} : helpAttr(topic.help))}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch' && canPreview()) setHovered(topic.sceneIndex)
                }}
                onFocus={() => {
                  if (canPreview()) setHovered(topic.sceneIndex)
                }}
                onClick={() => navigate(topic.to)}
              >
                <TopicObject
                  id={topic.id}
                  size="cover"
                  className={
                    topic.id === 'release'
                      ? `${topicStyles.topicArt} ${topicStyles.topicArtCard}`
                      : topic.id === 'money'
                        ? `${topicStyles.topicArt} ${topicStyles.topicArtPlan}`
                        : topicStyles.topicArt
                  }
                />
                <span className={topicStyles.topicText}>
                  <strong className={topicStyles.topicTitle}>{topic.title}</strong>
                  <small className={topicStyles.topicSub}>{topic.subtitle}</small>
                </span>
                <GuideIcon name="next" size={22} className={topicStyles.topicArrow} />
              </button>
            ))}
          </nav>

          <div className={topicStyles.supportRow}>
            <button type="button" className={topicStyles.supportLink} onClick={chrome.openHumanHelp}>
              <GuideIcon name="heartHand" size={26} />
              <span>
                You’re not alone. <span className={topicStyles.findHelp}>Find help</span>
              </span>
              <GuideIcon name="next" size={17} />
            </button>
          </div>

          <div className={topicStyles.keepMark}>
            <button type="button" className={topicStyles.saveBadge} onClick={chrome.openSaveOptions}>
              <GuideIcon name="save" size={16} />
              <span>
                {save.status === 'saving'
                  ? 'Saving…'
                  : save.status === 'synced'
                    ? 'Saved on this device'
                    : save.status === 'conflict'
                      ? 'Save conflict'
                      : save.status === 'failed'
                        ? 'Save failed'
                        : 'Save options'}
              </span>
              <GuideIcon name="caret" size={14} />
            </button>
            <span className={topicStyles.keepNotice}>
              {save.status === 'synced'
                ? 'Encrypted copy saved · Closing locks access.'
                : save.deviceChoice === 'shared'
                  ? 'Shared device · This tab only. Closing clears your work.'
                  : 'This tab only · Nothing is saved unless you choose it.'}
            </span>
          </div>

          <div className={topicStyles.resumeLinks}>
            <button
              type="button"
              className={topicStyles.resumeLink}
              {...helpAttr('start-continue')}
              onClick={() => navigate('continue')}
            >
              Open a saved plan
            </button>
            <button
              type="button"
              className={topicStyles.resumeLink}
              {...helpAttr('start-blank-sheet')}
              onClick={() => navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })}
            >
              Blank worksheet
            </button>
            <button
              type="button"
              className={topicStyles.resumeLink}
              {...helpAttr('start-example')}
              onClick={() => navigate('examples')}
            >
              Try an example
            </button>
          </div>
        </div>
      </main>

      <PocketScene hovered={activeHovered} hardshipActive={hardshipActive} className={styles.asideCell} />

      {whereOpen ? (
        <Suspense fallback={null}>
          <LazyWhereToStartDialog
            open={whereOpen}
            planReady={planReady}
            onClose={() => setWhereOpen(false)}
            onNavigate={navigate}
            onOpenHumanHelp={chrome.openHumanHelp}
          />
        </Suspense>
      ) : null}
    </div>
  )
}
