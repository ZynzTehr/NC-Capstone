// src/ui/screens/food/zip-form.tsx
import type { ReactElement, Ref } from 'react'
import {
  countyListFirst,
  countyListLabel,
  zipFieldError,
  zipFieldHint,
  zipFieldLabel,
  zipShowButton,
} from '../../../packages/content/index'
import controls from '../../parts/controls.module.css'
import { describedBy } from '../../parts/describe-ids'
import surface from '../../parts/surface.module.css'
import fields from '../../parts/text-field.module.css'
import styles from './california-food.module.css'
import { helpAttr } from '../../wren/targets'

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
  listRef: Ref<HTMLSelectElement>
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
        <label htmlFor={LIST} className={fields.label}>
          {countyListLabel}
        </label>
        <select
          id={LIST}
          ref={listRef}
          className={`${fields.input} ${styles.select}`}
          value={list}
          onChange={(event) => onList(event.target.value)}
        >
          <option value="">{countyListFirst}</option>
          {choices.map((choice) => (
            <option key={choice.id} value={choice.id}>
              {choice.name}
            </option>
          ))}
        </select>
      </div>
    </form>
  )
}
