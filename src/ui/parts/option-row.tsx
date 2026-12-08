// src/ui/parts/option-row.tsx
// A row of option buttons that open their fields below the whole row, one at a time, so the row never breaks. An option that holds information is green
// with a check mark and the hidden words "has answers". It holds no state: the screen owns which option is open.
import type { ReactElement, ReactNode } from 'react'
import { CHECK_MARK, HAS_ANSWERS, NEEDS_CHANGE } from '../screens/guided/guided-words'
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
  /** The line that names the row, such as "Choose everything that applies." */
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
              onClick={() => onOpen(nextOpen(open, option.id))}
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
        <fieldset id={optionPanelId(openOption.id)} className={styles.panel} aria-label={openOption.label}>
          {openOption.panel}
        </fieldset>
      )}
    </fieldset>
  )
}
