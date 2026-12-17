// src/app/screen-heading.tsx
import type { ReactElement, ReactNode } from 'react'
import { helpAttr } from '../design/primitives/help-attr'

/** The one level 1 heading of a screen. tabindex -1 lets the shell move focus to it. `className` lets a screen hide the
 *  heading from the eye while it stays the screen's name for assistive technology. */
export function ScreenHeading(props: { children: ReactNode; className?: string }): ReactElement {
  return (
    <h1 tabIndex={-1} className={props.className} {...helpAttr('screen-heading')}>
      {props.children}
    </h1>
  )
}
