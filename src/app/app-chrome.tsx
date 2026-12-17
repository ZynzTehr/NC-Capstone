// src/app/app-chrome.tsx
// Unified application chrome: shared GuideChromeContext, PaperPage wrapper for non-spread screens,
// shared footer, dialogs (About, Motion, HumanHelp, SaveOptions), and Wren boundary.
import { Suspense, useLayoutEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react'
import { isEmptySession } from '../domain/session'
import { GuideChromeContext } from '../design/layout/guide-chrome'
import { PaperPage } from '../design/layout/paper-page'
import { useMotionLevel } from '../design/primitives/motion/motion-provider'
import { footLabel } from '../design/primitives/motion/motion-words'
import controls from '../design/primitives/controls.module.css'
import { nameRepeats } from '../design/primitives/name-repeats'
import { TopScrollbar } from '../design/layout/top-scrollbar'
import { usePrivateSave } from './private-save/private-save-context'
import { helpAttr } from '../design/primitives/help-attr'
import { Wren, WrenBoundary } from '../features/wren/wren'
import { wrenShown } from '../features/wren/wren-shown'
import styles from './app-chrome.module.css'
import { DEMONSTRATION_LINE } from './demonstration-line'
import { useDraftHeld, useMemory, type Memory, type Subject } from './memory'
import { ModalOpenContext, useModalDialog } from './modal-dialog'
import {
  LazyAboutDialog,
  LazyHumanHelpDialog,
  LazyMotionDialog,
  LazySaveOptionsDialog,
  screens,
  type ScreenId,
} from './screens'
import { useNavigate, useScreen } from './shell'

type FootAction = {
  label: string
  to: ScreenId
  subject?: Partial<Subject>
  needsWork?: true
  notOn?: readonly ScreenId[]
}

const footActions: FootAction[] = [
  { label: 'Clear my work', to: 'clear', needsWork: true },
  {
    label: 'Blank sheet to print',
    to: 'sheet',
    subject: { sheet: { kind: 'blankWeekSheet', ref: null } },
    notOn: ['start', 'enter', 'picture', 'week-sheet'],
  },
]

const SAVED_LINE = 'We keep your plan in this tab unless you choose to save an encrypted copy on your own device.'

function shown(action: FootAction, memory: Memory, screen: ScreenId, draftHeld: boolean): boolean {
  if (action.notOn?.includes(screen) === true) return false
  const def = screens[action.to]
  if (action.needsWork === true && isEmptySession(memory.session) && !draftHeld) return false
  return def !== undefined && def.canShow({ ...memory, subject: { ...memory.subject, ...action.subject } })
}

export function AppChrome(props: { children: ReactNode; error?: true }): ReactElement {
  const memory = useMemory()
  const draftHeld = useDraftHeld()
  const navigate = useNavigate()
  const screen = useScreen()
  const error = props.error === true
  const actions = error ? [] : footActions.filter((action) => shown(action, memory, screen, draftHeld))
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
  const helper = wrenShown(screen, error)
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
  useLayoutEffect(() => nameRepeats('Clear my work'))
  const def = error ? undefined : screens[screen]
  const spread = !error && def?.spread === true
  const withHelper = helper ? ` ${styles.withHelper}` : ''
  const fictional = memory.session.fictional !== null
  const plain = screen === 'sheet' || screen === 'week-sheet' || screen === 'copy'
  const modalOpen = about.open || motion.open || humanHelp.open || saveOptions.open

  const pageBody = spread ? (
    props.children
  ) : (
    <PaperPage
      wide={!error && def?.wide === true}
      eyebrow={error || def?.eyebrow !== true}
      error={error}
      showClear={screen === 'clear' ? false : undefined}
    >
      {props.children}
    </PaperPage>
  )

  return (
    <ModalOpenContext value={modalOpen}>
      <GuideChromeContext value={guideChrome}>
        <TopScrollbar variant="page" />
        <div className={`${styles.shellBody}${withHelper}`}>
          {plain ? (
            pageBody
          ) : (
            <table role="presentation" className={styles.run}>
              <thead className={styles.runHead}>
                <tr>
                  <td>{fictional ? <p className="print-only">FICTIONAL</p> : null}</td>
                </tr>
              </thead>
              <tbody className={styles.runBody}>
                <tr>
                  <td className={styles.runCell}>{pageBody}</td>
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
        {about.open ? (
          <Suspense fallback={null}>
            <LazyAboutDialog
              open={about.open}
              dialogRef={about.dialogRef}
              onClose={about.onClose}
              renderWren={
                helper
                  ? (slot, title) => (
                      <WrenBoundary>
                        <Wren inside={{ dialog: about.dialogRef, title }} bar={slot} />
                      </WrenBoundary>
                    )
                  : undefined
              }
            />
          </Suspense>
        ) : null}
        {motion.open ? (
          <Suspense fallback={null}>
            <LazyMotionDialog open={motion.open} dialogRef={motion.dialogRef} onClose={motion.onClose} />
          </Suspense>
        ) : null}
        {humanHelp.open ? (
          <Suspense fallback={null}>
            <LazyHumanHelpDialog open={humanHelp.open} dialogRef={humanHelp.dialogRef} onClose={humanHelp.onClose} />
          </Suspense>
        ) : null}
        {saveOptions.open ? (
          <Suspense fallback={null}>
            <LazySaveOptionsDialog
              open={saveOptions.open}
              dialogRef={saveOptions.dialogRef}
              onClose={saveOptions.onClose}
            />
          </Suspense>
        ) : null}
        {helper && !about.open ? (
          <WrenBoundary>
            <Wren bar={askSlot} />
          </WrenBoundary>
        ) : null}
      </GuideChromeContext>
    </ModalOpenContext>
  )
}
