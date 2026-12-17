// src/features/credit/sample-report-tab.tsx
// Interactive fictional credit report tab with numbered rows, swipe support, and Wren explanations.
import { useCallback, useRef, useState, type ReactElement } from 'react'
import { name } from '../../../app.config'
import type { CreditReaderView, CreditRouteView } from '../../content/index'
import { GuideIcon } from '../../design/layout/guide-icons'
import spread from '../../design/layout/guide-spread.module.css'
import { useSwipe } from '../../design/layout/use-swipe'
import { SourceIndex } from '../../design/primitives/source-index'
import { WrenAvatar } from '../../design/primitives/wren-avatar'
import styles from './credit.module.css'
import { ReaderFallback } from './reader'
import report from './sample-report-tab.module.css'

const SAMPLE_ROWS = [
  {
    id: 'personal',
    label: 'Personal information',
    mono: 'Alex Rivera · 22 Maple St.',
    sub: null,
    wrenHead: 'Check names and addresses',
    wrenText:
      'Credit reports list names and addresses lenders sent in. An old address or spelling slip can be a plain mix-up, not always theft. Note anything you never used.',
  },
  {
    id: 'account',
    label: 'Account',
    mono: 'Pine Bank · Store card ••24',
    sub: 'Opened April 12, 2023',
    wrenHead: 'Do you recognize this account?',
    wrenText:
      'Each account shows the lender, type, and date opened. If you do not remember opening it, pause before paying or calling it yours — find out first whether it is an error or identity theft.',
  },
  {
    id: 'balance',
    label: 'Balance reported June 30',
    mono: '$86',
    sub: null,
    wrenHead: 'Balances can lag behind today',
    wrenText:
      'A report shows what the lender reported on a past date, not always today’s balance. A credit report is also separate from a credit score, which is a number calculated from your report.',
  },
  {
    id: 'history',
    label: 'Payment history',
    mono: null,
    sub: null,
    wrenHead: 'What does 30 mean?',
    wrenText:
      'In this example, the March payment was 30 days late. OK means the account was up to date. Check the key on your own report. It may use different marks.',
  },
  {
    id: 'inquiry',
    label: 'Inquiry · May 9',
    mono: 'Lake Auto Finance',
    sub: null,
    wrenHead: 'Who looked at your report?',
    wrenText:
      'An inquiry shows a company asked to view your credit file. If you never applied there, check your other accounts and consider a free credit freeze or IdentityTheft.gov.',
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

export function SampleReportTab(props: {
  readerView: CreditReaderView | null
  activeRouteView: CreditRouteView | null
  tabChanged: boolean
  onOpenRoute: (route: string, step?: number) => void
}): ReactElement | null {
  const { readerView, activeRouteView, tabChanged, onOpenRoute } = props
  const [rowIdx, setRowIdx] = useState<number>(0)
  const [trayNode, setTrayNode] = useState<HTMLDivElement | null>(null)
  const reportCardRef = useRef<HTMLElement>(null)

  const stepRow = useCallback((delta: -1 | 1) => {
    setRowIdx((i) => Math.max(0, Math.min(SAMPLE_ROWS.length - 1, i + delta)))
  }, [])
  useSwipe(trayNode, true, stepRow)

  const selectRow = (idx: number): void => {
    setRowIdx(idx)
    requestAnimationFrame(() => {
      reportCardRef.current?.scrollIntoView({ block: 'end' })
    })
  }

  if (readerView === null || !('sample' in readerView)) {
    if (readerView === null) return null
    return (
      <>
        <ReaderFallback view={readerView} />
        {'warning' in readerView ? (
          <div className={spread.actions}>
            <button type="button" className={spread.outline} onClick={() => onOpenRoute('credit-report', 1)}>
              <span>Get my free credit reports</span>
              <GuideIcon name="next" size={16} />
            </button>
          </div>
        ) : null}
      </>
    )
  }

  const row = SAMPLE_ROWS[rowIdx] ?? SAMPLE_ROWS[3]
  const reportMotionClass = tabChanged ? `${report.reportCard} ${report.practiceLeafTurn}` : report.reportCard

  return (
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
        <header className={report.reportHead}>
          <h2 id="sample-report-heading" className={report.reportTitle}>
            Sample credit report
          </h2>
          <span className={report.exampleStamp}>Example only</span>
        </header>
        <p className={report.reportHint}>Choose a line. Wren will explain it.</p>
        <ol className={report.rowList}>
          {SAMPLE_ROWS.map((item, idx) => {
            const active = idx === rowIdx
            return (
              <li key={item.id} className={report.rowItem}>
                <button
                  type="button"
                  className={active ? `${report.rowBtn} ${report.rowBtnActive}` : report.rowBtn}
                  aria-pressed={active}
                  onClick={() => selectRow(idx)}
                >
                  <span className={active ? `${report.rowNum} ${report.rowNumActive}` : report.rowNum}>{idx + 1}</span>
                  <span className={report.rowBody}>
                    <span className={report.rowLabel}>{item.label}</span>
                    {item.mono === null ? null : <span className={report.rowMono}>{item.mono}</span>}
                    {item.sub === null ? null : <span className={report.rowSub}>{item.sub}</span>}
                    {item.id === 'history' ? (
                      <span className={report.months}>
                        {HISTORY_MONTHS.map((m) => (
                          <span key={m.month} className={report.monthCell}>
                            <span className={report.monthName}>{m.month}</span>
                            <span className={m.late ? report.badgeLate : report.badgeOk}>
                              {m.code}
                              {m.late ? <span className={report.srOnly}> days late</span> : null}
                            </span>
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </span>
                  <GuideIcon name="next" size={16} className={report.rowArrow} />
                </button>
              </li>
            )
          })}
        </ol>

        <div ref={setTrayNode} className={report.wrenTray}>
          <div className={report.wrenTop}>
            <WrenAvatar
              key={rowIdx}
              pose={rowIdx === SAMPLE_ROWS.length - 1 ? 'glad' : 'pointing'}
              className={report.wrenBird}
            />
            <div>
              <p className={report.wrenMeta}>{`Wren · ${rowIdx + 1} of ${SAMPLE_ROWS.length}`}</p>
              <h3 className={report.wrenHead}>{row.wrenHead}</h3>
            </div>
          </div>
          <p className={report.wrenCopy}>{row.wrenText}</p>
          <div className={report.wrenFoot}>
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
              className={report.nextLineBtn}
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
        <button type="button" className={spread.primary} onClick={() => onOpenRoute('credit-report', 1)}>
          <span>Get my free credit reports</span>
          <GuideIcon name="next" size={18} />
        </button>
        <button type="button" className={spread.linkBtn} onClick={() => onOpenRoute('credit-report', 4)}>
          Credit report words
        </button>
      </div>
      {activeRouteView === null ? null : <SourceIndex links={activeRouteView.sourceIndex} />}
    </>
  )
}
