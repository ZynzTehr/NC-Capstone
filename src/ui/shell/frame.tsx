// src/ui/shell/frame.tsx
import { useLayoutEffect, useState, type ReactElement, type ReactNode } from 'react'
import { name } from '../../../app.config'
import { isEmptySession } from '../../packages/domain'
import { MotionDialog } from '../motion/motion-dialog'
import { useMotionLevel } from '../motion/motion-provider'
import { footLabel } from '../motion/motion-words'
import { AboutDialog } from '../screens/about/about'
import { helpAttr } from '../wren/targets'
import { Wren, WrenBoundary } from '../wren/wren'
import { wrenShown } from '../wren/wren-shown'
import controls from '../parts/controls.module.css'
import { Eyebrow } from '../parts/eyebrow'
import { nameRepeats } from '../parts/name-repeats'
import styles from './frame.module.css'
import { DEMONSTRATION_LINE } from './demonstration-line'
import { useLandingOpen } from './landing-gate'
import { useModalDialog } from './modal-dialog'
import { useEntryDraft, useMemory, type Memory, type Subject } from './memory'
import { useNavigate, useScreen } from './shell'
import { screens, type ScreenId } from './screens'
import { currentTab, tabTarget, visibleTabs } from './tabs'

type FootAction = {
  label: string
  to: ScreenId
  subject?: Partial<Subject>
  needsWork?: true
  /** Screens that have their own button for the same thing, so the foot leaves the link out there (ticket 61, stage 3b, U2 A). */
  notOn?: readonly ScreenId[]
}

/** The links of the foot after "About and limits", which opens the dialog, in the mockup's order. "Blank sheet to print" follows them: the mockup never drew it. */
const footActions: FootAction[] = [
  { label: 'Clear my work', to: 'clear', needsWork: true },
  {
    label: 'Blank sheet to print',
    to: 'sheet',
    subject: { sheet: { kind: 'blankWeekSheet', ref: null } },
    notOn: ['start', 'enter', 'picture', 'week-sheet'],
  },
]

/** The foot's two fixed lines: the bold one, and the demonstration line at the right (its words are in
 *  demonstration-line.ts, which the opening page reads too). The same words are in the plain page that index.html holds for
 *  a browser without scripts. */
const SAVED_LINE = 'Nothing is saved. Reloading clears it.'

/** An action is shown when its screen can show what the action would put in memory. */
function shown(action: FootAction, memory: Memory, screen: ScreenId): boolean {
  if (action.notOn?.includes(screen) === true) return false
  const def = screens[action.to]
  if (action.needsWork === true && isEmptySession(memory.session)) return false
  return def !== undefined && def.canShow({ ...memory, subject: { ...memory.subject, ...action.subject } })
}

/** The mark beside the name: a sheet with three lines and a dotted pencil line. Its colours are in the stylesheet. */
function Logo(): ReactElement {
  return (
    <svg className={styles.logo} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect className={styles.logoSheet} x="5" y="3" width="22" height="26" rx="3" />
      <path className={styles.logoLines} d="M10 11h12M10 16h12M10 21h7" />
      <path className={styles.logoTrail} d="M20 24c3-1 5-4 5-7" />
    </svg>
  )
}

/** The tabs of the top bar, in a nav element beside the banner. A tab whose screen cannot show is left out, and the
 *  tab of the current screen, or of the screen it opens from, is marked as the current page. */
function Tabs(): ReactElement {
  const memory = useMemory()
  const navigate = useNavigate()
  const screen = useScreen()
  const enterDraft = useEntryDraft()
  const current = currentTab(screen)
  const tabs = visibleTabs(memory, screens, enterDraft.read() !== null)
  return (
    <nav aria-label="Screens" className={styles.tabs}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={styles.tab}
          aria-current={tab.id === current ? 'page' : undefined}
          {...(tab.id === 'food' ? helpAttr('tab-food') : tab.id === 'week-sheet' ? helpAttr('tab-week-sheet') : {})}
          onClick={() => navigate(tabTarget(tab.id, memory.session, screens, enterDraft.read() !== null, screen))}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  )
}

/** The top bar, the main region and the foot. Every screen has the wide frame from 64em: the bar, the screen's column and
 *  the foot share one left edge. A screen that is one column keeps its boxes at the measure, left aligned in that frame.
 *  The error screen leaves out the tabs and the foot's links, and keeps the single column. */
export function Frame(props: { children: ReactNode; error?: true }): ReactElement {
  const memory = useMemory()
  const navigate = useNavigate()
  const screen = useScreen()
  const error = props.error === true
  const actions = error ? [] : footActions.filter((action) => shown(action, memory, screen))
  // About and limits and Motion are dialogs over the screen the person is on, from every screen and the error screen.
  // Closing one puts focus back on the control that opened it, whether or not the browser does.
  const about = useModalDialog()
  const motion = useModalDialog()
  const { level } = useMotionLevel()
  // Wren, the helper in the corner, is drawn on every screen but not while the opening page is open and not on the error screen.
  const landingOpen = useLandingOpen()
  const helper = wrenShown(screen, landingOpen, error)
  // Below 40em Ask Wren is a button in the top bar, after the screen tabs, and the dock is not drawn (ticket 61, stage 3a, D3). The
  // slot is its place in the bar; Wren draws the button into it, so the page order is the Tab order.
  const [askSlot, setAskSlot] = useState<HTMLElement | null>(null)
  // A blocked screen offers Clear my work too, so the two buttons take their positions.
  useLayoutEffect(() => nameRepeats('Clear my work'))
  const def = error ? undefined : screens[screen]
  const guided = !error && screen === 'guided' ? ` ${styles.guided}` : ''
  const picture = !error && screen === 'picture' ? ` ${styles.picture}` : ''
  const withHelper = helper ? ` ${styles.withHelper}` : ''
  // A fictional example's screens print FICTIONAL on every page (authored-content rule 5). A real table header is repeated on every
  // printed page by every browser that prints tables, which a page margin box is not, so the screens that print as a picture sit in a
  // presentation table whose header holds the line. The table is around `main`, not inside it, so the motion rules that read
  // `main > *` and the order of the page are unchanged; on screen every part of it is a plain block. The choice depends on the
  // screen only, never on whether the session is fictional, so the tree does not change when the Clear screen empties the session.
  // The sheets, the week sheet and the copy-by-hand screen print their own pages and have no line.
  const fictional = memory.session.fictional !== null
  const plain = screen === 'sheet' || screen === 'week-sheet' || screen === 'copy'
  const mainRegion = (
    <main className={def?.wide === true ? undefined : styles.measure}>
      {def?.eyebrow === true ? null : <Eyebrow />}
      {props.children}
    </main>
  )
  return (
    <>
      <div className={`${styles.top} screen-only`} data-frame="top">
        <div className={styles.bar}>
          <header className={styles.banner}>
            <span className={styles.brand}>
              <Logo />
              {name}
            </span>
          </header>
          {error ? null : (
            <div className={styles.barEnd}>
              <Tabs />
              {helper ? <span ref={setAskSlot} className={styles.askSlot} /> : null}
            </div>
          )}
        </div>
      </div>
      <div className={`${styles.column}${guided}${picture}${withHelper}`}>
        {plain ? (
          mainRegion
        ) : (
          <table role="presentation" className={styles.run}>
            <thead className={styles.runHead}>
              <tr>
                <td>{fictional ? <p className="print-only">FICTIONAL</p> : null}</td>
              </tr>
            </thead>
            <tbody className={styles.runBody}>
              <tr>
                <td className={styles.runCell}>{mainRegion}</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
      <footer className={`${styles.foot} screen-only${helper ? ` ${styles.footHelper}` : ''}`} data-frame="foot">
        <div className={styles.bar}>
          <span className={styles.saved} {...helpAttr('foot-saved')}>
            {SAVED_LINE}
          </span>
          <button type="button" className={controls.plain} onClick={about.show}>
            About and limits
          </button>
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              className={controls.plain}
              onClick={() => navigate(action.to, action.subject)}
            >
              {action.label}
            </button>
          ))}
          <button type="button" className={controls.plain} onClick={motion.show}>
            {footLabel(level)}
          </button>
          <span id="demonstration-notice" className={styles.demonstration}>
            {DEMONSTRATION_LINE}
          </span>
        </div>
      </footer>
      <AboutDialog open={about.open} dialogRef={about.dialogRef} onClose={about.onClose} wren={helper} />
      <MotionDialog open={motion.open} dialogRef={motion.dialogRef} onClose={motion.onClose} />
      {helper && !about.open ? (
        <WrenBoundary>
          <Wren bar={askSlot} />
        </WrenBoundary>
      ) : null}
    </>
  )
}
