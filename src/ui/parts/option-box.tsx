// src/ui/parts/option-box.tsx
// A checkbox drawn as a large boxed row. Chosen: a 3 pixel Ink border and the word Selected, with the checkbox itself
// checked. Its accessible name is its label. The fields it opens sit below it, only while it is chosen.
import type { ReactElement, ReactNode } from 'react'
import styles from './option-box.module.css'

export type OptionBoxProps = {
  id: string
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  /** The word shown inside a chosen box. It is hidden from a screen reader, which reads the checkbox state once. */
  selectedWord: string
  /** The fields this box opens. Drawn below the row while it is chosen. */
  children?: ReactNode
}

export function OptionBox(props: OptionBoxProps): ReactElement {
  const { id, label, checked, onChange, selectedWord, children } = props
  return (
    <div className={styles.item} data-option-box={id}>
      <label className={checked ? `${styles.row} ${styles.chosen}` : styles.row}>
        <input
          id={id}
          type="checkbox"
          className={styles.box}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className={styles.text}>{label}</span>
        {checked ? (
          <span className={styles.selected} aria-hidden="true">
            {selectedWord}
          </span>
        ) : null}
      </label>
      {checked && children !== undefined ? <div className={styles.fields}>{children}</div> : null}
    </div>
  )
}
