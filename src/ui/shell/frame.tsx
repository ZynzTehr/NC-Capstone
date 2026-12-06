// src/ui/shell/frame.tsx
import { useLayoutEffect, type ReactElement, type ReactNode } from 'react'
import { name } from '../../../app.config'
import { isEmptySession } from '../../packages/domain'
import controls from '../parts/controls.module.css'
import { nameRepeats } from '../parts/name-repeats'
import styles from './frame.module.css'
import { useMemory, type Memory, type Subject } from './memory'
import { useNavigate, useScreen } from './shell'
import { screens, type ScreenId } from './screens'

type FootAction = { label: string; to: ScreenId; subject?: Partial<Subject>; needsWork?: true }

const footActions: FootAction[] = [
  { label: 'Clear my work', to: 'clear', needsWork: true },
  { label: 'Blank sheet to print', to: 'sheet', subject: { sheet: { kind: 'blankWeekSheet', ref: null } } },
  { label: 'About and limits', to: 'about' },
]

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

/** The site header, the main region and the foot. The error screen leaves the foot out. */
export function Frame(props: { children: ReactNode; foot: boolean }): ReactElement {
  const memory = useMemory()
  const navigate = useNavigate()
  const screen = useScreen()
  const actions = props.foot ? footActions.filter((action) => shown(action, memory)) : []
  // A blocked screen offers Clear my work too, so the two buttons take their positions.
  useLayoutEffect(() => nameRepeats('Clear my work'))
  const wide = screen === 'guided' ? ` ${styles.wide}` : ''
  return (
    <>
      <header className={`${styles.top} screen-only`}>
        <div className={`${styles.bar}${wide}`}>
          <span className={styles.brand}>
            <Logo />
            {name}
          </span>
          {memory.session.fictional === null ? null : (
            <>
              {' '}
              <span className={styles.tag}>FICTIONAL</span>
            </>
          )}
        </div>
      </header>
      <div className={`${styles.column}${wide}`} data-wide={screen === 'guided' ? '' : undefined}>
        <main>
          {memory.session.fictional === null || screen === 'sheet' || screen === 'copy' ? null : (
            <p className="print-only">FICTIONAL</p>
          )}
          {props.children}
        </main>
      </div>
      {actions.length > 0 ? (
        <footer className={`${styles.foot} screen-only`}>
          <div className={`${styles.bar}${wide}`}>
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
          </div>
        </footer>
      ) : null}
    </>
  )
}
