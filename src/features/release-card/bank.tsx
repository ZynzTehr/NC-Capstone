// src/features/release-card/bank.tsx
// Third-build Bank Accounts spread (frame 07-bank).
// Tilted yellow/sprout cost quiz, practical document/denial accordions, clipped "At the bank" checklist, and reviewed bank sources.
import { useState, type ReactElement } from 'react'
import { name } from '../../../app.config'
import { bankTitle, cardGuide } from '../../content/index'
import { GuideArt } from '../../design/layout/guide-art'
import { useGuideChrome } from '../../design/layout/guide-chrome'
import { GuideHeader } from '../../design/layout/guide-header'
import { GuideIcon } from '../../design/layout/guide-icons'
import { GuideSpread } from '../../design/layout/guide-spread'
import spreadShell from '../../design/layout/guide-spread-shell.module.css'
import spread from '../../design/layout/guide-spread.module.css'
import { Lightroom } from '../../design/layout/lightroom'
import { TopicObject } from '../../design/layout/topic-object'
import { Eyebrow } from '../../design/primitives/eyebrow'
import { ExternalLink } from '../../design/primitives/external-link'
import { SourceIndex } from '../../design/primitives/source-index'
import { ScreenHeading } from '../../app/screen-heading'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import bankStyles from './bank.module.css'
import styles from './card-lessons.module.css'

const BANK_CHECKLIST: readonly { id: string; title: string; question: string }[] = [
  { id: 'monthly', title: 'Monthly fee', question: 'What do I pay each month? Is there a way to avoid that fee?' },
  {
    id: 'opening',
    title: 'Money needed to open an account',
    question: 'How much do I need to start? Is there a minimum to keep in the account?',
  },
  {
    id: 'access',
    title: 'Access to money',
    question: 'Where can I use an ATM without a fee? How long before a deposited check is available?',
  },
  {
    id: 'overdraft',
    title: 'If I don’t have enough money',
    question: 'Will you turn down the payment or cover it and charge me an overdraft fee? Can I turn that off?',
  },
  {
    id: 'bring',
    title: 'What to bring',
    question: 'Which IDs or other documents can I use? What if I don’t have a permanent address or phone?',
  },
  {
    id: 'insurance',
    title: 'Deposit insurance',
    question: 'Is the money in this account federally insured? Who protects it if the bank closes?',
  },
]

export function Bank(): ReactElement {
  const navigate = useNavigate()
  const chrome = useGuideChrome()
  const guide = cardGuide(todayLocal())
  const [quizPick, setQuizPick] = useState<'monthly' | 'perUse' | null>(null)
  const [checked, setChecked] = useState<Record<string, boolean>>({})

  if (guide === null || !('defaultQuestion' in guide)) {
    return (
      <GuideSpread scene="table" scrim="portrait">
        <ScreenHeading className={spread.headline}>{bankTitle}</ScreenHeading>
        {guide === null ? (
          <p className={styles.copy}>This banking guide is temporarily unavailable while its sources are reviewed.</p>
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

  const checklistAside = (
    <div className={`${bankStyles.bankSheet} surface-paper`}>
      <GuideArt name="clip" className={bankStyles.sheetClip} />
      <div className={bankStyles.sheetInner}>
        <h2 className={styles.subHeading}>At the bank</h2>
        <p className={styles.copy}>Check off each question as you ask it.</p>
        {BANK_CHECKLIST.map((item) => {
          const isOn = checked[item.id] === true
          const inputId = `bank-chk-${item.id}`
          return (
            <label key={item.id} htmlFor={inputId} className={bankStyles.bankCheckRow}>
              <input
                id={inputId}
                type="checkbox"
                checked={isOn}
                className={bankStyles.srCheck}
                onChange={() => setChecked((prev) => ({ ...prev, [item.id]: !isOn }))}
              />
              <span
                className={isOn ? `${bankStyles.checkBox} ${bankStyles.checkBoxOn}` : bankStyles.checkBox}
                aria-hidden="true"
              >
                {isOn ? <GuideIcon name="check" size={14} /> : null}
              </span>
              <span
                className={isOn ? `${bankStyles.bankCheckText} ${bankStyles.bankCheckDone}` : bankStyles.bankCheckText}
              >
                <strong>{item.title}</strong>
                <span>{item.question}</span>
              </span>
            </label>
          )
        })}
        <button
          type="button"
          className={bankStyles.printLink}
          onClick={() => navigate('sheet', { sheet: { kind: 'cardGuide', ref: 'bank' } })}
        >
          <GuideIcon name="print" size={18} />
          <span>Print my checklist</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className={spreadShell.spread}>
      <div className={`${spreadShell.paperLayer} surface-paper`} aria-hidden="true" />

      <div className={spreadShell.headerCell}>
        <GuideHeader variant="paper" showAllTopics askSlotRef={chrome.setAskSlot} showWrenSlot={chrome.showWren} />
      </div>

      <main id="main" className={spreadShell.mainCell}>
        <Eyebrow />
        <div className={spread.subBar}>
          <button type="button" className={spread.backLink} onClick={() => navigate('card-guide')}>
            <GuideIcon name="prev" size={16} />
            <span>Release card</span>
          </button>
        </div>

        <div className={spread.chapterTag}>
          <TopicObject id="release" size="tag" />
          <span className={spread.chapterLabel}>Bank accounts</span>
        </div>

        <ScreenHeading className={spread.headline}>
          Before you <em className={spread.headlineAccent}>open one.</em>
        </ScreenHeading>

        <p className={spread.lede}>
          You can use {name} without a bank account. If you want one, compare fees and ask what documents you need.
        </p>

        {guide.warning === null ? null : <p className={styles.warning}>{guide.warning}</p>}

        <section className={`${bankStyles.quizCard} surface-yellow`} aria-labelledby="bank-quiz-heading">
          <GuideArt name="sprout" className={bankStyles.sproutArt} />
          <div className={bankStyles.quizInner}>
            <h2 id="bank-quiz-heading" className={`${styles.subHeading} ${bankStyles.quizHeading}`}>
              Compare the cost
            </h2>
            <p className={styles.copy}>
              One account charges $5 every month. Another charges $2 each time you use an ATM. Which costs less for four
              withdrawals a month?
            </p>
            <div className={bankStyles.quizBtns}>
              <button
                type="button"
                aria-pressed={quizPick === 'monthly'}
                className={
                  quizPick === 'monthly' ? `${bankStyles.quizBtn} ${bankStyles.quizBtnOn}` : bankStyles.quizBtn
                }
                onClick={() => setQuizPick('monthly')}
              >
                $5 monthly
              </button>
              <button
                type="button"
                aria-pressed={quizPick === 'perUse'}
                className={quizPick === 'perUse' ? `${bankStyles.quizBtn} ${bankStyles.quizBtnOn}` : bankStyles.quizBtn}
                onClick={() => setQuizPick('perUse')}
              >
                $2 per use
              </button>
            </div>
            <output aria-live="polite">
              {quizPick === 'monthly' ? (
                <p key="monthly" className={bankStyles.quizFeedback}>
                  Right — $5 monthly costs less than 4 × $2 ($8). If you only withdraw twice ($4), per-use costs less.
                  Practice only — nothing is added to your plan.
                </p>
              ) : quizPick === 'perUse' ? (
                <p key="perUse" className={bankStyles.quizFeedback}>
                  Four withdrawals at $2 each comes to $8 — $3 more than the $5 monthly fee. Count how often you’ll
                  actually pull cash before picking.
                </p>
              ) : null}
            </output>
          </div>
        </section>

        <details className={styles.fold}>
          <summary className={styles.foldSummary}>
            <span>What might I need?</span>
            <GuideIcon name="caret" size={16} />
          </summary>
          <div className={styles.foldBody}>
            {guide.bank.intro.map((line) => (
              <p key={line} className={styles.copy}>
                {line}
              </p>
            ))}
            <p className={styles.copy}>
              Most banks ask for a government ID, Social Security number or ITIN, and proof of address. Call ahead to
              confirm which release papers or alternative IDs they accept.
            </p>
          </div>
        </details>

        <details className={styles.fold}>
          <summary className={styles.foldSummary}>
            <span>What if they turned me down?</span>
            <GuideIcon name="caret" size={16} />
          </summary>
          <div className={styles.foldBody}>
            {guide.bank.notes.map((line) => (
              <p key={line} className={styles.copy}>
                {line}
              </p>
            ))}
            <p className={styles.copy}>
              Ask about “second-chance” checking or Bank On certified accounts with no overdraft fees. You can also
              check local credit unions.
            </p>
            {guide.bank.links.map((link) => (
              <div key={link.id}>
                <ExternalLink link={link} variant="plain" />
              </div>
            ))}
          </div>
        </details>

        <details className={styles.fold}>
          <summary className={styles.foldSummary}>
            <span>{guide.head.checkedLine}</span>
            <GuideIcon name="caret" size={16} />
          </summary>
          <div className={styles.foldBody}>
            <SourceIndex links={guide.bank.links} />
          </div>
        </details>
      </main>

      <aside
        className={`${spreadShell.sceneCell} ${bankStyles.bankAside}`}
        aria-label="Questions to ask at the bank"
        data-side-column=""
      >
        <Lightroom scene="table" scrim="portrait" playLight />
        {checklistAside}
      </aside>
    </div>
  )
}
