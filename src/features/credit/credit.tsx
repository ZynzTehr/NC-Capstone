// src/features/credit/credit.tsx
// Credit & Identity chapter orchestrator: tab strip and active topic view inside GuideSpread.
import { useState, type ReactElement } from 'react'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { creditChoices, creditReader, creditRoute } from '../../content/index'
import { useGuideChrome } from '../../design/layout/guide-chrome'
import { GuideIcon } from '../../design/layout/guide-icons'
import { GuideSpread } from '../../design/layout/guide-spread'
import spread from '../../design/layout/guide-spread.module.css'
import { helpAttr } from '../../design/primitives/targets'
import { DebtTab, IdentityTab, ProtectTab, SupportTab } from './credit-tabs'
import styles from './credit.module.css'
import { SampleReportTab } from './sample-report-tab'

type CreditTabId = 'credit-report' | 'credit-debt' | 'credit-identity' | 'credit-protect' | 'credit-support'

const TAB_LABELS: Record<CreditTabId, string> = {
  'credit-report': 'Read a report',
  'credit-debt': 'Unfamiliar debt',
  'credit-identity': 'Identity theft',
  'credit-protect': 'Freeze or fraud alert',
  'credit-support': 'Child support',
}

export function Credit(): ReactElement {
  const navigate = useNavigate()
  const chrome = useGuideChrome()
  const [today] = useState(todayLocal)
  const choices = creditChoices(today)
  const availableTabs = (
    ['credit-report', 'credit-debt', 'credit-identity', 'credit-protect', 'credit-support'] as const
  ).filter((id) => choices.some((choice) => choice.id === id))

  const [tab, setTab] = useState<CreditTabId>(() => availableTabs[0] ?? 'credit-report')
  const [tabChanged, setTabChanged] = useState(false)
  const [idChecks, setIdChecks] = useState<boolean[]>([false, false, false, false])
  const [supportChecks, setSupportChecks] = useState<boolean[]>([false, false, false])

  const chooseTab = (id: CreditTabId): void => {
    if (id !== tab) {
      setTab(id)
      setTabChanged(true)
    }
    if (typeof document !== 'undefined' && document.documentElement.clientWidth >= 900) {
      document.documentElement.scrollTop = 0
    }
  }

  const toggleId = (idx: number): void => setIdChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)))
  const toggleSupport = (idx: number): void => setSupportChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)))
  const openRoute = (route: string, step = 1): void => navigate('credit-route', { credit: { route, step } })

  const chatMotionClass = tabChanged ? `${styles.chatCard} ${styles.practiceLeafTurn}` : styles.chatCard
  const folderMotionClass = tabChanged
    ? `${styles.folderCard} ${styles.folderTurn}`
    : `${styles.folderCard} ${styles.folderPlace}`

  const readerView = creditReader(today)
  const activeRouteView = creditRoute(tab, today)

  return (
    <GuideSpread
      scene="lamp"
      layout="sceneLeft"
      showEyebrow={false}
      chapter={{ topic: 'credit', label: 'Money guide', head: 'Credit &', accent: 'identity.' }}
    >
      <div className={spread.subBar}>
        <button type="button" className={spread.backLink} onClick={() => navigate('start')}>
          <GuideIcon name="prev" size={16} />
          <span>All topics</span>
        </button>
      </div>

      <div
        className={styles.tabStrip}
        role="tablist"
        aria-label="Credit and identity topics"
        {...helpAttr('credit-questions')}
      >
        {availableTabs.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? `${styles.tabBtn} ${styles.tabBtnActive}` : styles.tabBtn}
            onClick={() => chooseTab(id)}
          >
            {TAB_LABELS[id]}
          </button>
        ))}
      </div>

      {tab === 'credit-report' ? (
        <SampleReportTab
          readerView={readerView}
          activeRouteView={activeRouteView}
          tabChanged={tabChanged}
          onOpenRoute={openRoute}
        />
      ) : null}

      {tab === 'credit-debt' ? (
        <DebtTab routeView={activeRouteView} chatMotionClass={chatMotionClass} onOpenRoute={openRoute} />
      ) : null}

      {tab === 'credit-identity' ? (
        <IdentityTab
          routeView={activeRouteView}
          chatMotionClass={chatMotionClass}
          folderMotionClass={folderMotionClass}
          idChecks={idChecks}
          supportChecks={supportChecks}
          onToggleId={toggleId}
          onToggleSupport={toggleSupport}
          onOpenRoute={openRoute}
        />
      ) : null}

      {tab === 'credit-protect' ? (
        <ProtectTab routeView={activeRouteView} chatMotionClass={chatMotionClass} onOpenRoute={openRoute} />
      ) : null}

      {tab === 'credit-support' ? (
        <SupportTab
          routeView={activeRouteView}
          chatMotionClass={chatMotionClass}
          folderMotionClass={folderMotionClass}
          supportChecks={supportChecks}
          onToggleSupport={toggleSupport}
          onOpenRoute={openRoute}
        />
      ) : null}

      <div className={spread.actions}>
        <button type="button" className={spread.linkBtn} onClick={chrome.openHumanHelp}>
          <GuideIcon name="heartHand" size={18} />
          <span>You’re not alone. Find help</span>
        </button>
      </div>
    </GuideSpread>
  )
}
