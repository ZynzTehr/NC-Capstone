// src/design/primitives/eyebrow.tsx
import type { ReactElement, ReactNode } from 'react'
import { useSessionRead } from '../../app/session-context'
import { fictionalTagText } from './eyebrow-words'
import styles from './eyebrow.module.css'

/** The mockup's boxed tag, in capitals. `fictional` marks the tag that labels a fictional example's screen, so a check can
 *  tell it from the tags drawn inside a picture. */
export function Tag(props: { children: ReactNode; fictional?: true }): ReactElement {
  return (
    <span className={styles.tag} data-fictional-tag={props.fictional === true ? '' : undefined}>
      {props.children}
    </span>
  )
}

/** The line over a screen's heading. `step` is the mockup's "Step 1 of 2" or "Step 2 of 2"; the tag appears whenever
 *  the work on the page is a fictional example, so a fictional example is labelled on every screen that shows it. The
 *  shell draws this line over a screen that has no step line of its own, and Enter and the money picture draw it with
 *  theirs. It draws nothing when it has neither. The line is for the screen: on paper the sheet carries its own mark. */
export function Eyebrow(props: { step?: string }): ReactElement | null {
  const { session } = useSessionRead()
  const example = session.fictional
  if (props.step === undefined && example === null) return null
  return (
    <p className={`${styles.eyebrow} screen-only`}>
      {props.step === undefined ? null : <span className={styles.step}>{props.step}</span>}
      {example === null ? null : <Tag fictional>{fictionalTagText(example)}</Tag>}
    </p>
  )
}
