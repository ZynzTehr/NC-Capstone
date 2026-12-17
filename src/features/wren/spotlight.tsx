// src/features/wren/spotlight.tsx
// The spotlight (ticket 58, decision 10): a veil that takes the click, a ring round the target whose large soft shadow dims the
// rest of the page, and a card with the drawing pointing, one line and two buttons. It is drawn only while it runs. The page
// behind it is not made inert and not hidden from assistive technology. The card is a group named for what it does.
import { useRef, type ReactElement } from 'react'
import type { TargetId } from '../../design/primitives/targets'
import { useSpotlight } from './use-spotlight'
import { WrenAvatar } from '../../design/primitives/wren-avatar'
import msg from './wren-messages.module.css'
import styles from './wren-spotlight.module.css'
import { cardName, cardWords } from './wren-words'

const LINE_ID = 'wren-spot-line'

export function Spotlight(props: {
  pointAt: TargetId
  callout: string
  smooth: boolean
  onEnd: () => void
  /** Where the target is looked for: the page, or the About dialog Wren is drawn inside. */
  scope?: ParentNode
}): ReactElement {
  const { pointAt: target, callout, smooth, onEnd, scope } = props
  const veilRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLFieldSetElement>(null)
  const gotRef = useRef<HTMLButtonElement>(null)
  const spot = useSpotlight({ target, smooth, onEnd, scope, parts: { veilRef, ringRef, cardRef, gotRef } })
  return (
    <>
      <div ref={veilRef} className={`${styles.veil} screen-only`} data-wren="veil" />
      <div ref={ringRef} className={`${styles.ring} screen-only`} data-wren="ring" />
      <fieldset
        ref={cardRef}
        className={`${styles.spot} screen-only`}
        aria-label={cardName}
        data-wren="card"
        {...spot.hold}
      >
        <div className={styles.face}>
          <WrenAvatar pose="pointing" />
        </div>
        <div className={styles.spotBody}>
          <p id={LINE_ID} className={styles.say}>
            {callout}
          </p>
          <div className={styles.spotButtons}>
            <button
              ref={gotRef}
              type="button"
              className={`${msg.small} ${msg.solid}`}
              aria-describedby={LINE_ID}
              onClick={onEnd}
            >
              {cardWords.gotIt}
            </button>
            <button type="button" className={msg.small} onClick={spot.keep}>
              {cardWords.keepLit}
            </button>
          </div>
          <p className={styles.countdown}>{spot.kept ? cardWords.kept : cardWords.ends}</p>
        </div>
      </fieldset>
    </>
  )
}
