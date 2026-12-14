// src/ui/shell/frame.tsx
import { useLayoutEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react'
import { name } from '../../../app.config'
import { isEmptySession } from '../../packages/domain'
import { GuidePreloader } from '../guide/guide-art'
import { GuideChromeContext } from '../guide/guide-chrome'
import { useGuideFonts } from '../guide/guide-fonts'
import { PocketMark } from '../guide/guide-icons'
import { HumanHelpDialog } from '../guide/human-help-dialog'
import { SaveOptionsDialog } from '../guide/save-options-dialog'
import { MotionDialog } from '../motion/motion-dialog'
import { usePrivateSave } from '../private-save/private-save-context'
import { useMotionLevel } from '../motion/motion-provider'
import { footLabel } from '../motion/motion-words'
import { AboutDialog } from '../screens/about/about'
import { helpAttr } from '../wren/targets'
import { Wren, WrenBoundary } from '../wren/wren'
import { wrenShown } from '../wren/wren-shown'
import controls from '../parts/controls.module.css'
import { Eyebrow } from '../parts/eyebrow'
import { nameRepeats } from '../parts/name-repeats'
import { TopScrollbar } from '../parts/top-scrollbar'
import styles from './frame.module.css'
import { DEMONSTRATION_LINE } from './demonstration-line'
import { useLandingOpen } from './landing-gate'
import { ModalOpenContext, useModalDialog } from './modal-dialog'
import { useDraftHeld, useEntryDraft, useMemory, type Memory, type Subject } from './memory'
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

/** The foot's privacy status line when no encrypted browser copy is active. */
const SAVED_LINE = 'We keep your plan in this tab unless you choose to save an encrypted copy on your own device.'

/** An action is shown when its screen can show what the action would put in memory. */
function shown(action: FootAction, memory: Memory, screen: ScreenId, draftHeld: boolean): boolean {
  if (action.notOn?.includes(screen) === true) return false
  const def = screens[action.to]
  if (action.needsWork === true && isEmptySession(memory.session) && !draftHeld) return false
  return def !== undefined && def.canShow({ ...memory, subject: { ...memory.subject, ...action.subject } })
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
  const draftHeld = useDraftHeld()
  const navigate = useNavigate()
  const screen = useScreen()
  const error = props.error === true
  const actions = error ? [] : footActions.filter((action) => shown(action, memory, screen, draftHeld))
  // About and limits and Motion are dialogs over the screen the person is on, from every screen and the error screen.
  // Closing one puts focus back on the control that opened it, whether or not the browser does.
  const about = useModalDialog()
  const motion = useModalDialog()
  const humanHelp = useModalDialog()
  const saveOptions = useModalDialog()
  const { level } = useMotionLevel()
  const save = usePrivateSave()
  const savedFootLine =
    save.status === 'saving'
      ? 'Saving encrypted copy on this device…'
      : save.status === 'synced'
        ? 'Saved on this device (encrypted). Closing this tab locks access.'
        : SAVED_LINE
  // Wren, the helper in the corner, is drawn on every screen but not while the opening page is open and not on the error screen.
  const landingOpen = useLandingOpen()
  const helper = wrenShown(screen, landingOpen, error)
  // Load guide fonts and preload the fixed /guide/ art set once the opening film ends.
  useGuideFonts(!landingOpen)
  const [askSlot, setAskSlot] = useState<HTMLElement | null>(null)
  const guideChrome = useMemo(
    () => ({
      setAskSlot,
      showWren: helper,
      openHumanHelp: humanHelp.show,
      openSaveOptions: saveOptions.show,
    }),
    [helper, humanHelp.show, saveOptions.show],
  )
  // A blocked screen offers Clear my work too, so the two buttons take their positions.
  useLayoutEffect(() => nameRepeats('Clear my work'))
  const def = error ? undefined : screens[screen]
  const spread = !error && def?.spread === true
  const guided = !error && screen === 'guided' ? ` ${styles.guided}` : ''
  const picture = !error && screen === 'picture' ? ` ${styles.picture}` : ''
  const withHelper = helper ? ` ${styles.withHelper}` : ''
  const fictional = memory.session.fictional !== null
  const plain = screen === 'sheet' || screen === 'week-sheet' || screen === 'copy'
  const modalOpen = about.open || motion.open || humanHelp.open || saveOptions.open
  const mainRegion = spread ? (
    <ModalOpenContext value={modalOpen}>{props.children}</ModalOpenContext>
  ) : (
    <main className={def?.wide === true ? undefined : styles.measure}>
      {def?.eyebrow === true ? null : <Eyebrow />}
      <ModalOpenContext value={modalOpen}>{props.children}</ModalOpenContext>
    </main>
  )
  return (
    <GuideChromeContext value={guideChrome}>
      {landingOpen ? null : (
        <>
          <GuidePreloader />
          <TopScrollbar variant="page" />
        </>
      )}
      {spread ? null : (
        <div className={`${styles.top} screen-only`} data-frame="top">
          <div className={styles.bar}>
            <header className={styles.banner}>
              <span className={styles.brand}>
                <PocketMark className={styles.brandMark} />
                <span>{name}</span>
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
      )}
      <div className={spread ? styles.spreadColumn : `${styles.column}${guided}${picture}${withHelper}`}>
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
      <footer className={`${styles.foot} screen-only`} data-frame="foot">
        <div className={styles.bar}>
          <span className={styles.saved} {...helpAttr('foot-saved')}>
            {savedFootLine}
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
      <HumanHelpDialog open={humanHelp.open} dialogRef={humanHelp.dialogRef} onClose={humanHelp.onClose} />
      <SaveOptionsDialog open={saveOptions.open} dialogRef={saveOptions.dialogRef} onClose={saveOptions.onClose} />
      {helper && !about.open ? (
        <WrenBoundary>
          <Wren bar={askSlot} />
        </WrenBoundary>
      ) : null}
    </GuideChromeContext>
  )
}
