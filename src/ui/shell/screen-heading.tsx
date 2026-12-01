// src/ui/shell/screen-heading.tsx
import type { ReactElement, ReactNode } from 'react'

/** The one level 1 heading of a screen. tabindex -1 lets the shell move focus to it. */
export function ScreenHeading(props: { children: ReactNode }): ReactElement {
  return <h1 tabIndex={-1}>{props.children}</h1>
}
