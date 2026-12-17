// src/features/food-help/zip-form.tsx
import type { ReactElement, Ref } from 'react'
import {
  countyListFirst,
  countyListLabel,
  zipFieldError,
  zipFieldHint,
  zipFieldLabel,
  zipShowButton,
} from '../../content/index'
import controls from '../../design/primitives/controls.module.css'
import { CustomSelect } from '../../design/primitives/custom-select'
import { describedBy } from '../../design/primitives/describe-ids'
import surface from '../../design/primitives/surface.module.css'
import fields from '../../design/primitives/text-field.module.css'
import styles from './california-food.module.css'
import { helpAttr } from '../../design/primitives/targets'

const BOX = 'zip-code'
const LIST = 'county-list'

/** The ZIP box, its button and the county list. A form with no address, no method and no field name, so a native submit
 *  would carry nothing. The values are the screen's own React state and nothing else. */
export function ZipForm(props: {
  zip: string
  error: boolean
  list: string
  choices: { id: string; name: string }[]
  onType: (text: string) => void
  onShow: () => void
  onList: (id: string) => void
  listRef: (node: HTMLButtonElement | null) => void
  zipRef: Ref<HTMLInputElement>
}): ReactElement {
  const { zip, error, list, choices, onType, onShow, onList, listRef, zipRef } = props
  const errorText = error ? zipFieldError : undefined
  return (
    <form
      className={`${surface.inkCard} ${styles.form} screen-only`}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onShow()
      }}
    >
      <div className={styles.zipRow}>
        <div className={`${fields.field} ${styles.zipField}`} {...helpAttr('food-zip')}>
          <label htmlFor={BOX} className={fields.label}>
            {zipFieldLabel}
          </label>
          <input
            id={BOX}
            ref={zipRef}
            type="text"
            className={`${fields.input} ${styles.zip}`}
            inputMode="numeric"
            pattern="[0-9]{5}"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            value={zip}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(BOX, zipFieldHint, errorText)}
            onChange={(event) => onType(event.target.value)}
          />
          <p id={`${BOX}-hint`} className={fields.hint}>
            {zipFieldHint}
          </p>
          {errorText === undefined ? null : (
            <p id={`${BOX}-error`} className={fields.error}>
              {errorText}
            </p>
          )}
        </div>
        <button type="submit" className={controls.primary}>
          {zipShowButton}
        </button>
      </div>
      <div className={`${fields.field} ${styles.listField}`}>
        <CustomSelect
          id={LIST}
          onTriggerNode={listRef}
          label={countyListLabel}
          options={[{ value: '', label: countyListFirst }, ...choices.map((c) => ({ value: c.id, label: c.name }))]}
          value={list}
          onChange={onList}
        />
      </div>
    </form>
  )
}
