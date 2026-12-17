// src/design/primitives/motion/motion-dialog.tsx
// The Motion setting (ticket 62): the browser's own modal dialog, opened by the foot's Motion button, as About and limits
// is. A choice of Automatic, Full, Light or Still, and a status line that says which level is in force and why. A dialog
// never animates out: it closes at once, by Escape or by Close. Its text is in the page only while it is open.
import { useLayoutEffect, useRef, type ReactElement, type RefObject } from 'react'
import controls from '../controls.module.css'
import { TopScrollbar } from '../../layout/top-scrollbar'
import styles from './motion-dialog.module.css'
import { useMotionLevel } from './motion-provider'
import { CHOICES, CLOSE_LABEL, DEVICE_NOTE, HEADING, INTRO, LAST_LINE, LEGEND, statusLine } from './motion-words'

export function MotionDialog(props: {
  open: boolean
  dialogRef: RefObject<HTMLDialogElement | null>
  onClose: () => void
}): ReactElement {
  const { open, dialogRef, onClose } = props
  const { level, reason, choice, setChoice, reduceOn } = useMotionLevel()
  const bodyRef = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open, dialogRef])
  return (
    <dialog
      ref={dialogRef}
      className={`screen-only ${styles.dialog}`}
      aria-labelledby="motion-heading"
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
    >
      {open ? (
        <>
          <div className={styles.head}>
            <h2 id="motion-heading">{HEADING}</h2>
            <button type="button" className={controls.choice} onClick={() => dialogRef.current?.close()}>
              {CLOSE_LABEL}
            </button>
          </div>
          <TopScrollbar targetRef={bodyRef} variant="modal" />
          <section ref={bodyRef} className={styles.body} aria-labelledby="motion-heading" tabIndex={0}>
            <p className={styles.intro}>{INTRO}</p>
            <fieldset className={styles.group}>
              <legend className={styles.legend}>{LEGEND}</legend>
              {CHOICES.map((entry) => {
                const off = reduceOn && (entry.value === 'full' || entry.value === 'light')
                const described = off ? `motion-hint-${entry.value} motion-device-note` : `motion-hint-${entry.value}`
                return (
                  <div key={entry.value} className={styles.option}>
                    <label className={styles.label}>
                      <input
                        type="radio"
                        className={styles.radio}
                        name="motion-choice"
                        value={entry.value}
                        checked={choice === entry.value}
                        disabled={off}
                        aria-describedby={described}
                        onChange={() => setChoice(entry.value)}
                      />
                      {entry.label}
                    </label>
                    <span id={`motion-hint-${entry.value}`} className={styles.hint}>
                      {entry.hint}
                    </span>
                  </div>
                )
              })}
            </fieldset>
            {reduceOn ? (
              <p id="motion-device-note" className={styles.note}>
                {DEVICE_NOTE}
              </p>
            ) : null}
            <output className={styles.status}>{statusLine(level, reason)}</output>
            <p className={styles.last}>{LAST_LINE}</p>
          </section>
        </>
      ) : null}
    </dialog>
  )
}
