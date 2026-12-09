// src/ui/parts/option-row.tsx
// A row of option buttons that open their fields below the whole row, one at a time, so the row never breaks. An option that holds information is green
// with a check mark and the hidden words "has answers". It holds no state: the screen owns which option is open.
import { useLayoutEffect, useRef, type ReactElement, type ReactNode } from 'react'
import { CHECK_MARK, HAS_ANSWERS, NEEDS_CHANGE } from '../screens/guided/guided-words'
import { grow } from '../motion/play'
import { helpAttr, type TargetId } from '../wren/targets'
import styles from './option-row.module.css'

export type OptionSpec = {
  id: string
  label: string
  /** True when the option's fields hold any entered information. */
  answered: boolean
  /** True when a control in the option is in error. The button says so in words, even while its panel is closed. */
  error?: boolean
  /** The id Wren points at, set on the option's button (ticket 58). */
  help?: TargetId
  /** The fields the option opens. Rendered only while the option is open. */
  panel: ReactNode
}

export type OptionRowProps = {
  /** The line that names the row, such as "Pick each one that applies, then fill it in." */
  legend: string
  options: OptionSpec[]
  /** The id of the open option, or null when none is open. */
  open: string | null
  onOpen: (id: string | null) => void
  /** The id of the step heading. The group is named by the heading and then its legend, so a person who arrives on the first
   *  option still hears which question it answers. */
  labelledBy?: string
  /** The id of the paragraph between the step heading and the row, when the step has one. The group is described by it, so a
   *  person who lands on the first option still hears it. */
  describedBy?: string
}

/** The option open after `pressed` is pressed: it opens, any other closes, and pressing the open one closes it. */
export function nextOpen(open: string | null, pressed: string): string | null {
  return open === pressed ? null : pressed
}
export const optionButtonId = (id: string): string => `g:option:${id}`
export const optionPanelId = (id: string): string => `g:panel:${id}`
/** The id of the legend of the row. A screen shows one row at a time. */
export const OPTION_ROW_LEGEND_ID = 'g:option-row-legend'

export function OptionRow(props: OptionRowProps): ReactElement {
  const { legend, options, open, onOpen, labelledBy, describedBy } = props
  const openOption = options.find((option) => option.id === open)
  // A panel that a press has opened grows to its height (ticket 62, stage 3). A panel that is on the page when a step arrives, that
  // an error opens, or that holds a field in error when it is pressed open is not grown: the step arrives with its own motion, an
  // error shows at once, and the screen scrolls that field into view at once, so the panel must not still be changing size.
  // Closing is at once.
  const panel = useRef<HTMLFieldSetElement>(null)
  const pressed = useRef<string | null>(null)
  const flagged = openOption?.error === true
  useLayoutEffect(() => {
    const press = pressed.current
    pressed.current = null
    if (open !== null && press === open && !flagged && panel.current !== null) void grow(panel.current)
  }, [open, flagged])
  return (
    <fieldset
      className={styles.group}
      aria-labelledby={labelledBy === undefined ? undefined : `${labelledBy} ${OPTION_ROW_LEGEND_ID}`}
      aria-describedby={describedBy}
    >
      <legend id={OPTION_ROW_LEGEND_ID} className={styles.legend}>
        {legend}
      </legend>
      <div className={styles.row}>
        {options.map((option) => {
          const classes = option.answered ? `${styles.option} ${styles.answered}` : styles.option
          const isOpen = option.id === open
          return (
            <button
              key={option.id}
              type="button"
              id={optionButtonId(option.id)}
              className={classes}
              aria-expanded={isOpen}
              aria-controls={isOpen ? optionPanelId(option.id) : undefined}
              onClick={() => {
                pressed.current = option.id
                onOpen(nextOpen(open, option.id))
              }}
              {...(option.help === undefined ? {} : helpAttr(option.help))}
            >
              <span className={styles.main}>
                {option.label}
                {option.answered ? (
                  <>
                    <span className={styles.check} aria-hidden="true">
                      {CHECK_MARK}
                    </span>
                    <span className={styles.hidden}> {HAS_ANSWERS}</span>
                  </>
                ) : null}
              </span>
              {option.error === true ? <span className={styles.flag}> {NEEDS_CHANGE}</span> : null}
            </button>
          )
        })}
      </div>
      {openOption === undefined ? null : (
        <fieldset ref={panel} id={optionPanelId(openOption.id)} className={styles.panel} aria-label={openOption.label}>
          {openOption.panel}
        </fieldset>
      )}
    </fieldset>
  )
}
