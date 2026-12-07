// src/ui/shell/frame.tsx
import { useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { name } from '../../../app.config'
import { isEmptySession } from '../../packages/domain'
import { AboutDialog } from '../screens/about/about'
import controls from '../parts/controls.module.css'
import { Eyebrow } from '../parts/eyebrow'
import { nameRepeats } from '../parts/name-repeats'
import styles from './frame.module.css'
import { useEntryDraft, useMemory, type Memory, type Subject } from './memory'
import { useNavigate, useScreen } from './shell'
import { screens, type ScreenId } from './screens'
import { currentTab, tabTarget, visibleTabs } from './tabs'

type FootAction = { label: string; to: ScreenId; subject?: Partial<Subject>; needsWork?: true }

/** The links of the foot after "About and limits", which opens the dialog, in the mockup's order. "Blank sheet to print" follows them: the mockup never drew it. */
const footActions: FootAction[] = [
  { label: 'Clear my work', to: 'clear', needsWork: true },
  { label: 'Blank sheet to print', to: 'sheet', subject: { sheet: { kind: 'blankWeekSheet', ref: null } } },
]

/** The foot's two fixed lines: the bold one, and the demonstration line at the right. The same words are in the plain
 *  page that index.html holds for a browser without scripts. */
const SAVED_LINE = 'Nothing is saved. Reloading clears it.'
const DEMONSTRATION_LINE = 'Demonstration build, fictional examples, not yet reviewed for public use'

/** An action is shown when its screen can show what the action would put in memory. */
function shown(action: FootAction, memory: Memory): boolean {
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
  const actions = error ? [] : footActions.filter((action) => shown(action, memory))
  // About and limits is a dialog over the screen the person is on, from every screen and the error screen. Closing it
  // puts focus back on the control that opened it, whether or not the browser does.
  const [aboutOpen, setAboutOpen] = useState(false)
  const aboutDialog = useRef<HTMLDialogElement>(null)
  const aboutOpener = useRef<HTMLElement | null>(null)
  // A blocked screen offers Clear my work too, so the two buttons take their positions.
  useLayoutEffect(() => nameRepeats('Clear my work'))
  const def = error ? undefined : screens[screen]
  const guided = !error && screen === 'guided' ? ` ${styles.guided}` : ''
  const picture = !error && screen === 'picture' ? ` ${styles.picture}` : ''
  return (
    <>
      <div className={`${styles.top} screen-only`}>
        <div className={styles.bar}>
          <header className={styles.banner}>
            <span className={styles.brand}>
              <Logo />
              {name}
            </span>
          </header>
          {error ? null : <Tabs />}
        </div>
      </div>
      <div className={`${styles.column}${guided}${picture}`}>
        <main className={def?.wide === true ? undefined : styles.measure}>
          {memory.session.fictional === null ||
          screen === 'sheet' ||
          screen === 'week-sheet' ||
          screen === 'copy' ? null : (
            <p className="print-only">FICTIONAL</p>
          )}
          {def?.eyebrow === true ? null : <Eyebrow />}
          {props.children}
        </main>
      </div>
      <footer className={`${styles.foot} screen-only`}>
        <div className={styles.bar}>
          <span className={styles.saved}>{SAVED_LINE}</span>
          <button
            type="button"
            className={controls.plain}
            onClick={(event) => {
              aboutOpener.current = event.currentTarget
              // The text is in the page before the dialog is shown, so focus lands on Close; a dialog the browser has just
              // closed, whose "close" has not reached the page yet, is shown again here.
              flushSync(() => setAboutOpen(true))
              if (aboutDialog.current !== null && !aboutDialog.current.open) aboutDialog.current.showModal()
            }}
          >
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
          <span id="demonstration-notice" className={styles.demonstration}>
            {DEMONSTRATION_LINE}
          </span>
        </div>
      </footer>
      <AboutDialog
        open={aboutOpen}
        dialogRef={aboutDialog}
        onClose={() => {
          setAboutOpen(false)
          const opener = aboutOpener.current
          aboutOpener.current = null
          // The browser reports "close" a moment after it closes the dialog: by then it may have put focus back, and the
          // person may have moved on. Focus returns only when it is on nothing, or still in the closed dialog.
          const active = document.activeElement
          const lost = active === null || active === document.body || aboutDialog.current?.contains(active) === true
          if (opener !== null && opener.isConnected && lost) opener.focus()
        }}
      />
    </>
  )
}
