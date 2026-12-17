// src/features/credit/credit.tsx
// Third-build Credit & Identity chapter (frames 26-report, 27-identity, 28-support).
// Interactive readable-text fictional credit report with numbered rows + Wren explanations,
// identity theft example & IdentityTheft.gov handoff, and child support receipt comparison.
import { useCallback, useRef, useState, type ReactElement } from 'react'
import { name } from '../../../app.config'
import { creditChoices, creditReader, creditRoute, type CreditRouteView, type OfficialLink } from '../../content/index'
import { somewhereElse } from '../../content/records/somewhere-else'
import { GuideArt } from '../../design/layout/guide-art'
import { useGuideChrome } from '../../design/layout/guide-chrome'
import { GuideIcon } from '../../design/layout/guide-icons'
import { GuideSpread } from '../../design/layout/guide-spread'
import spread from '../../design/layout/guide-spread.module.css'
import { useSwipe } from '../../design/layout/use-swipe'
import { ExternalLink } from '../../design/primitives/external-link'
import { SourceIndex } from '../../design/primitives/source-index'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { helpAttr } from '../../design/primitives/targets'
import { WrenAvatar } from '../../design/primitives/wren-avatar'
import styles from './credit.module.css'
import { ReaderFallback } from './reader'

type CreditTabId = 'credit-report' | 'credit-debt' | 'credit-identity' | 'credit-protect' | 'credit-support'

const TAB_LABELS: Record<CreditTabId, string> = {
  'credit-report': 'Read a report',
  'credit-debt': 'Unfamiliar debt',
  'credit-identity': 'Identity theft',
  'credit-protect': 'Freeze or fraud alert',
  'credit-support': 'Child support',
}

const SAMPLE_ROWS = [
  {
    id: 'personal',
    label: 'Personal information',
    mono: 'Alex Rivera · 22 Maple St.',
    sub: null,
    wrenHead: 'Check names and addresses',
    wrenText:
      'Credit reports list names and addresses lenders sent in. An old address or spelling slip can be a plain mix-up, not always theft. Note anything you never used.',
    nextLabel: 'How to get my free reports',
    nextRoute: 'credit-report' as const,
  },
  {
    id: 'account',
    label: 'Account',
    mono: 'Pine Bank · Store card ••24',
    sub: 'Opened April 12, 2023',
    wrenHead: 'Do you recognize this account?',
    wrenText:
      'Each account shows the lender, type, and date opened. If you do not remember opening it, pause before paying or calling it yours — find out first whether it is an error or identity theft.',
    nextLabel: 'Steps for an unfamiliar debt',
    nextRoute: 'credit-debt' as const,
  },
  {
    id: 'balance',
    label: 'Balance reported June 30',
    mono: '$86',
    sub: null,
    wrenHead: 'Balances can lag behind today',
    wrenText:
      'A report shows what the lender reported on a past date, not always today’s balance. A credit report is also separate from a credit score, which is a number calculated from your report.',
    nextLabel: 'See credit report words',
    nextRoute: 'credit-report' as const,
  },
  {
    id: 'history',
    label: 'Payment history',
    mono: null,
    sub: null,
    wrenHead: 'What does 30 mean?',
    wrenText:
      'In this example, the March payment was 30 days late. OK means the account was up to date. Check the key on your own report. It may use different marks.',
    nextLabel: 'Ask a bureau to check an error',
    nextRoute: 'credit-debt' as const,
  },
  {
    id: 'inquiry',
    label: 'Inquiry · May 9',
    mono: 'Lake Auto Finance',
    sub: null,
    wrenHead: 'Who looked at your report?',
    wrenText:
      'An inquiry shows a company asked to view your credit file. If you never applied there, check your other accounts and consider a free credit freeze or IdentityTheft.gov.',
    nextLabel: 'Steps if someone used my name',
    nextRoute: 'credit-identity' as const,
  },
] as const

const HISTORY_MONTHS = [
  { month: 'Jan', code: 'OK', late: false },
  { month: 'Feb', code: 'OK', late: false },
  { month: 'Mar', code: '30', late: true },
  { month: 'Apr', code: 'OK', late: false },
  { month: 'May', code: 'OK', late: false },
  { month: 'Jun', code: 'OK', late: false },
] as const

const ID_CHECKS = [
  'Call the company’s fraud department using a number you looked up yourself.',
  'Place a free 1-year fraud alert or credit freeze with the three credit bureaus.',
  'Build your recovery plan at IdentityTheft.gov and save or print a copy.',
  'Write down the date, who you spoke with, and any confirmation number.',
] as const

const SUPPORT_CHECKS: readonly { title: string; detail: string }[] = [
  {
    title: 'Request a payment history',
    detail: 'Ask for dates, amounts and how each payment was applied.',
  },
  {
    title: 'Compare your records',
    detail: 'Match the agency’s entries with receipts and the date on your report.',
  },
  {
    title: 'Ask about differences',
    detail: 'Find out how to request a correction and when to check back.',
  },
]

function linkById(view: CreditRouteView | null, id: string): OfficialLink | null {
  if (view === null) return null
  return view.sourceIndex.find((link) => link.id === id) ?? null
}

function UnavailableNotice(props: { view: CreditRouteView | null; onOpen?: () => void }): ReactElement {
  const { view, onOpen } = props
  if (view === null) return <p className={spread.warning}>This route is not available right now.</p>
  const stale = 'warning' in view
  return (
    <>
      <p className={spread.warning}>{stale ? view.warning : 'notice' in view ? view.notice : ''}</p>
      {stale && onOpen !== undefined ? (
        <div className={spread.actions}>
          <button type="button" className={spread.outline} onClick={onOpen}>
            <span>See official route sources</span>
            <GuideIcon name="next" size={16} />
          </button>
        </div>
      ) : null}
      <SourceIndex links={view.sourceIndex} />
    </>
  )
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
  const [rowIdx, setRowIdx] = useState<number>(0)
  const [idChecks, setIdChecks] = useState<boolean[]>([false, false, false, false])
  const [supportChecks, setSupportChecks] = useState<boolean[]>([false, false, false])
  const [trayNode, setTrayNode] = useState<HTMLDivElement | null>(null)
  const reportCardRef = useRef<HTMLElement>(null)
  const stepRow = useCallback((delta: -1 | 1) => {
    setRowIdx((i) => Math.max(0, Math.min(SAMPLE_ROWS.length - 1, i + delta)))
  }, [])
  useSwipe(trayNode, tab === 'credit-report', stepRow)

  const chooseTab = (id: CreditTabId): void => {
    if (id !== tab) {
      setTab(id)
      setTabChanged(true)
    }
    if (typeof document !== 'undefined' && document.documentElement.clientWidth >= 900) {
      document.documentElement.scrollTop = 0
    }
  }
  const reportMotionClass = tabChanged ? `${styles.reportCard} ${styles.practiceLeafTurn}` : styles.reportCard
  const chatMotionClass = tabChanged ? `${styles.chatCard} ${styles.practiceLeafTurn}` : styles.chatCard
  const folderMotionClass = tabChanged
    ? `${styles.folderCard} ${styles.folderTurn}`
    : `${styles.folderCard} ${styles.folderPlace}`

  const selectRow = (idx: number): void => {
    setRowIdx(idx)
    requestAnimationFrame(() => {
      reportCardRef.current?.scrollIntoView({ block: 'end' })
    })
  }

  const openRoute = (route: string, step = 1): void => navigate('credit-route', { credit: { route, step } })

  const readerView = creditReader(today)
  const activeRouteView = creditRoute(tab, today)
  const row = SAMPLE_ROWS[rowIdx] ?? SAMPLE_ROWS[3]
  const idTheftLink = linkById(activeRouteView, 'identitytheft-gov')
  const freezeLink = linkById(activeRouteView, 'ftc-freezes-alerts')
  const caSupportLink = linkById(activeRouteView, 'ca-child-support')
  const disputeLink = linkById(activeRouteView, 'cfpb-dispute')
  const timeLimitLink = linkById(activeRouteView, 'cfpb-time-limit')
  const stateDirLink = somewhereElse.links[0]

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
        readerView === null || !('sample' in readerView) ? (
          readerView === null ? null : (
            <>
              <ReaderFallback view={readerView} />
              {'warning' in readerView ? (
                <div className={spread.actions}>
                  <button type="button" className={spread.outline} onClick={() => openRoute('credit-report', 1)}>
                    <span>Get my free credit reports</span>
                    <GuideIcon name="next" size={16} />
                  </button>
                </div>
              ) : null}
            </>
          )
        ) : (
          <>
            <p key="lead-report" className={styles.lead}>
              A credit report shows your accounts and how you’ve paid. Try the example below.
            </p>
            <section
              key="card-report"
              ref={reportCardRef}
              className={reportMotionClass}
              aria-labelledby="sample-report-heading"
            >
              <header className={styles.reportHead}>
                <h2 id="sample-report-heading" className={styles.reportTitle}>
                  Sample credit report
                </h2>
                <span className={styles.exampleStamp}>Example only</span>
              </header>
              <p className={styles.reportHint}>Choose a line. Wren will explain it.</p>
              <ol className={styles.rowList}>
                {SAMPLE_ROWS.map((item, idx) => {
                  const active = idx === rowIdx
                  return (
                    <li key={item.id} className={styles.rowItem}>
                      <button
                        type="button"
                        className={active ? `${styles.rowBtn} ${styles.rowBtnActive}` : styles.rowBtn}
                        aria-pressed={active}
                        onClick={() => selectRow(idx)}
                      >
                        <span className={active ? `${styles.rowNum} ${styles.rowNumActive}` : styles.rowNum}>
                          {idx + 1}
                        </span>
                        <span className={styles.rowBody}>
                          <span className={styles.rowLabel}>{item.label}</span>
                          {item.mono === null ? null : <span className={styles.rowMono}>{item.mono}</span>}
                          {item.sub === null ? null : <span className={styles.rowSub}>{item.sub}</span>}
                          {item.id === 'history' ? (
                            <span className={styles.months}>
                              {HISTORY_MONTHS.map((m) => (
                                <span key={m.month} className={styles.monthCell}>
                                  <span className={styles.monthName}>{m.month}</span>
                                  <span className={m.late ? styles.badgeLate : styles.badgeOk}>
                                    {m.code}
                                    {m.late ? <span className={styles.srOnly}> days late</span> : null}
                                  </span>
                                </span>
                              ))}
                            </span>
                          ) : null}
                        </span>
                        <GuideIcon name="next" size={16} className={styles.rowArrow} />
                      </button>
                    </li>
                  )
                })}
              </ol>

              <div ref={setTrayNode} className={styles.wrenTray}>
                <div className={styles.wrenTop}>
                  <WrenAvatar
                    key={rowIdx}
                    pose={rowIdx === SAMPLE_ROWS.length - 1 ? 'glad' : 'pointing'}
                    className={styles.wrenBird}
                  />
                  <div>
                    <p className={styles.wrenMeta}>{`Wren · ${rowIdx + 1} of ${SAMPLE_ROWS.length}`}</p>
                    <h3 className={styles.wrenHead}>{row.wrenHead}</h3>
                  </div>
                </div>
                <p className={styles.wrenCopy}>{row.wrenText}</p>
                <div className={styles.wrenFoot}>
                  <button
                    type="button"
                    className={spread.linkBtn}
                    onClick={() => selectRow(rowIdx === 0 ? SAMPLE_ROWS.length - 1 : rowIdx - 1)}
                  >
                    <GuideIcon name="prev" size={15} />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    className={styles.nextLineBtn}
                    onClick={() => selectRow((rowIdx + 1) % SAMPLE_ROWS.length)}
                  >
                    <span>{rowIdx < SAMPLE_ROWS.length - 1 ? 'Next line' : 'Start again'}</span>
                    <GuideIcon name={rowIdx < SAMPLE_ROWS.length - 1 ? 'next' : 'turn'} size={16} />
                  </button>
                </div>
              </div>
            </section>

            <p className={styles.muted}>
              Fictional sample only. Keep your own report private — {name} never asks for your account numbers or Social
              Security number.
            </p>
            <div className={spread.actions}>
              <button type="button" className={spread.primary} onClick={() => openRoute('credit-report', 1)}>
                <span>Get my free credit reports</span>
                <GuideIcon name="next" size={18} />
              </button>
              <button type="button" className={spread.linkBtn} onClick={() => openRoute('credit-report', 4)}>
                Credit report words
              </button>
            </div>
            {activeRouteView === null ? null : <SourceIndex links={activeRouteView.sourceIndex} />}
          </>
        )
      ) : null}

      {tab === 'credit-debt' ? (
        activeRouteView === null || !('steps' in activeRouteView) ? (
          <UnavailableNotice view={activeRouteView} onOpen={() => openRoute('credit-debt', 1)} />
        ) : (
          <>
            <p key="lead-debt" className={styles.lead}>
              An unfamiliar debt is not always identity theft and not always a mistake. Find out what it is before you
              reply or pay.
            </p>
            <section key="card-debt" className={chatMotionClass} aria-labelledby="debt-distinguish-heading">
              <h2 id="debt-distinguish-heading" className={spread.slipHead}>
                Mistake, old debt, or identity theft?
              </h2>
              <p>
                A collector may be contacting you about an older balance, a mix-up with someone else’s file, or an
                account opened without your permission.
              </p>
              <p className={styles.caution}>
                The CFPB notes that making a partial payment on an old debt, or saying it is yours, may restart the
                legal time limit in some states. Check the details first.
              </p>
            </section>
            <div className={spread.actions}>
              <button type="button" className={spread.primary} onClick={() => openRoute('credit-debt', 1)}>
                <span>See step-by-step debt guide</span>
                <GuideIcon name="next" size={18} />
              </button>
              {timeLimitLink === null ? null : (
                <ExternalLink link={timeLimitLink} text="Read CFPB guidance on old debts" variant="plain" />
              )}
            </div>
            <SourceIndex links={activeRouteView.sourceIndex} />
          </>
        )
      ) : null}

      {tab === 'credit-identity' ? (
        activeRouteView === null || !('steps' in activeRouteView) ? (
          <UnavailableNotice view={activeRouteView} onOpen={() => openRoute('credit-identity', 1)} />
        ) : (
          <>
            <p key="lead-identity" className={styles.lead}>
              If someone used your information, contact the business and make a recovery plan.
            </p>
            <section key="card-identity" className={chatMotionClass} aria-labelledby="id-theft-example-heading">
              <p className={styles.chatSender}>Example text · Unknown sender</p>
              <blockquote className={styles.chatBubble}>“New card opened in your name. Tap here to cancel.”</blockquote>
              <h2 id="id-theft-example-heading" className={styles.sceneHead}>
                Didn’t open a card?
              </h2>
              <p className={styles.sceneBody}>
                Don’t tap the link or reply. Look up the company’s number yourself. Ask for the fraud department.
              </p>
            </section>

            {idTheftLink === null ? null : (
              <div className={styles.ctaWrap}>
                <ExternalLink link={idTheftLink} text="Make a recovery plan" variant="primary" />
              </div>
            )}
            <p className={styles.infoSmall}>
              IdentityTheft.gov opens in a new tab.
              <br />
              Or report identity theft by phone{' '}
              <span className={styles.phoneLine}>
                <GuideIcon name="phone" size={16} />
                <span>877-438-4338</span>
              </span>
            </p>
            <p className={styles.infoSmall}>
              Keep your report private. {name} won’t ask for your Social Security number.
            </p>
            <section key="folder-support" className={folderMotionClass} aria-labelledby="support-compare-heading">
              <GuideArt name="clip" className={styles.folderClip} />
              <h2 id="support-compare-heading" className={spread.slipHead}>
                Compare the records
              </h2>
              {SUPPORT_CHECKS.map((item, idx) => {
                const on = supportChecks[idx] === true
                return (
                  <label key={item.title} className={spread.checkRow}>
                    <input
                      type="checkbox"
                      className={spread.srCheck}
                      checked={on}
                      onChange={() => setSupportChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)))}
                    />
                    <span
                      className={on ? `${spread.checkBox} ${spread.checkBoxOn}` : spread.checkBox}
                      aria-hidden="true"
                    >
                      {on ? <GuideIcon name="check" size={14} /> : null}
                    </span>
                    <span className={styles.folderCheckBody}>
                      <strong className={on ? styles.checkDone : undefined}>{item.title}</strong>
                      <span className={styles.folderCheckDetail}>{item.detail}</span>
                    </span>
                  </label>
                )
              })}
              <blockquote className={spread.quoteBox}>
                Can you help me match the balance on my credit report to your records?
              </blockquote>
            </section>
            <section key="folder-identity" className={folderMotionClass} aria-labelledby="id-next-steps-heading">
              <GuideArt name="clip" className={styles.folderClip} />
              <h2 id="id-next-steps-heading" className={spread.slipHead}>
                What to do next
              </h2>
              {ID_CHECKS.map((item, idx) => {
                const on = idChecks[idx] === true
                return (
                  <label key={item} className={spread.checkRow}>
                    <input
                      type="checkbox"
                      className={spread.srCheck}
                      checked={on}
                      onChange={() => setIdChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)))}
                    />
                    <span
                      className={on ? `${spread.checkBox} ${spread.checkBoxOn}` : spread.checkBox}
                      aria-hidden="true"
                    >
                      {on ? <GuideIcon name="check" size={14} /> : null}
                    </span>
                    <span className={on ? styles.checkDone : undefined}>{item}</span>
                  </label>
                )
              })}
            </section>
            <div className={spread.actions}>
              <button type="button" className={spread.outline} onClick={() => openRoute('credit-identity', 1)}>
                <span>See all identity theft steps</span>
                <GuideIcon name="next" size={16} />
              </button>
            </div>
            <SourceIndex links={activeRouteView.sourceIndex} />
          </>
        )
      ) : null}

      {tab === 'credit-protect' ? (
        activeRouteView === null || !('steps' in activeRouteView) ? (
          <UnavailableNotice view={activeRouteView} onOpen={() => openRoute('credit-protect', 1)} />
        ) : (
          <>
            <p key="lead-protect" className={styles.lead}>
              You can protect your credit file for free. A freeze and a fraud alert work differently.
            </p>
            <section key="card-protect" className={chatMotionClass} aria-labelledby="freeze-compare-heading">
              <h2 id="freeze-compare-heading" className={spread.slipHead}>
                Free freeze vs. fraud alert
              </h2>
              <p>
                <strong>Credit freeze:</strong> Stops new creditors from seeing your credit file until you lift it. Free
                to place or lift with all three bureaus.
              </p>
              <p>
                <strong>Fraud alert:</strong> Keeps your file open, but tells creditors to take extra steps to confirm
                your identity. An initial alert lasts one year and is free.
              </p>
            </section>
            <div className={spread.actions}>
              {freezeLink === null ? null : (
                <ExternalLink link={freezeLink} text="Read FTC freeze &amp; alert guide" variant="primary" />
              )}
              <button type="button" className={spread.outline} onClick={() => openRoute('credit-protect', 1)}>
                <span>See all protection steps</span>
                <GuideIcon name="next" size={16} />
              </button>
            </div>
            <SourceIndex links={activeRouteView.sourceIndex} />
          </>
        )
      ) : null}

      {tab === 'credit-support' ? (
        activeRouteView === null || !('steps' in activeRouteView) ? (
          <UnavailableNotice view={activeRouteView} onOpen={() => openRoute('credit-support', 1)} />
        ) : (
          <>
            <p key="lead-support" className={styles.lead}>
              If a child support amount looks wrong, compare the agency’s payment history with your receipts.
            </p>
            <section key="card-support" className={chatMotionClass} aria-labelledby="support-example-heading">
              <p className={styles.sceneLabel}>Example · Child support</p>
              <div className={styles.compareGrid}>
                <div className={styles.slipLeft}>
                  <p className={styles.slipTitle}>Your receipt</p>
                  <p className={styles.slipDate}>May 3</p>
                  <p className={styles.slipLine}>
                    Paid <span className={styles.slipAmt}>$80</span>
                  </p>
                </div>
                <div className={styles.slipRight}>
                  <p className={styles.slipTitle}>Agency record</p>
                  <p className={styles.slipDate}>May 3</p>
                  <p className={styles.slipLine}>
                    Listed <span className={styles.slipAmt}>$50</span>
                  </p>
                </div>
              </div>
              <h2 id="support-example-heading" className={styles.sceneHead}>
                The amounts differ by $30.
              </h2>
              <p className={styles.sceneBody}>
                Ask how the $80 was applied. There may be another entry. Keep your receipt.
              </p>
            </section>

            {caSupportLink === null ? null : (
              <div className={styles.ctaWrap}>
                <ExternalLink link={caSupportLink} text="Find my state agency" variant="primary" />
              </div>
            )}
            <p className={styles.infoSmall}>Opens another site in a new tab.</p>
            {disputeLink === null ? null : (
              <div className={styles.disputeWrap}>
                <ExternalLink
                  link={disputeLink}
                  text="How to ask for a correction (file a dispute)"
                  variant="plain"
                  compact
                />
              </div>
            )}
            <p className={styles.infoSmall}>
              Keep your report private. {name} won’t ask for your Social Security number.
            </p>
            <section key="folder-support" className={folderMotionClass} aria-labelledby="support-compare-heading">
              <GuideArt name="clip" className={styles.folderClip} />
              <h2 id="support-compare-heading" className={spread.slipHead}>
                Compare the records
              </h2>
              {SUPPORT_CHECKS.map((item, idx) => {
                const on = supportChecks[idx] === true
                return (
                  <label key={item.title} className={spread.checkRow}>
                    <input
                      type="checkbox"
                      className={spread.srCheck}
                      checked={on}
                      onChange={() => setSupportChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)))}
                    />
                    <span
                      className={on ? `${spread.checkBox} ${spread.checkBoxOn}` : spread.checkBox}
                      aria-hidden="true"
                    >
                      {on ? <GuideIcon name="check" size={14} /> : null}
                    </span>
                    <span className={styles.folderCheckBody}>
                      <strong className={on ? styles.checkDone : undefined}>{item.title}</strong>
                      <span className={styles.folderCheckDetail}>{item.detail}</span>
                    </span>
                  </label>
                )
              })}
              <blockquote className={spread.quoteBox}>
                Can you help me match the balance on my credit report to your records?
              </blockquote>
            </section>
            {stateDirLink === undefined ? null : (
              <div className={styles.disputeWrap}>
                <ExternalLink
                  link={stateDirLink}
                  text="Outside California? Find my state agency directory"
                  variant="plain"
                  compact
                />
              </div>
            )}
            <div className={spread.actions}>
              <button type="button" className={spread.outline} onClick={() => openRoute('credit-support', 1)}>
                <span>See all child support steps</span>
                <GuideIcon name="next" size={16} />
              </button>
            </div>
            <SourceIndex links={activeRouteView.sourceIndex} />
          </>
        )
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
