// src/ui/screens/enter/bank-section.tsx
// The two bank accounts: an amount or I don't know, and the choice to count the money toward the plan. Enter, Update from
// today, Continue my work and the guided start show it with the same words.
import type { ReactElement } from 'react'
import { bankAccountWords } from '../../../packages/domain'
import { MoneyField, pillClass } from '../../parts/money-field'
import { BANK_NAMES, BANK_NOT_COUNTED_NOTE, bankHolds, type BankDrafts, type BankName } from './entry-form'
import styles from './bank-section.module.css'

/** N7. The tick's visible text. */
export const COUNT_LABEL = 'Count this money toward my plan'
/** N4. The hint under each amount. */
export const leaveBlank = (name: BankName): string => `Leave this blank if I have no ${name} account.`

export type BankFieldsProps = {
  bank: BankDrafts
  errors: ReadonlyMap<string, string>
  /** `field` is the key of the amount field, `bank:checking` or `bank:savings`, whose shown error goes away. */
  onChange: (bank: BankDrafts, field: string) => void
  /** False where the line that says to leave an account blank is not shown. */
  hint?: boolean
  /** The start of each amount field's id and error key: `g:` on the guided start. */
  idPrefix?: string
  /** From a width of 64em each amount box and its tick sit on one line, as on the guided start. */
  inline?: boolean
  /** Enter's look of the redesign mockup (ticket 55): the $ before each amount and the ticks as pills. */
  look?: 'stage' | 'panel'
}

export function BankFields(props: BankFieldsProps): ReactElement {
  const { bank, errors, onChange, hint, idPrefix = '', inline, look } = props
  return (
    <>
      {BANK_NAMES.map((name) => {
        const account = bank[name]
        const field = `${idPrefix}bank:${name}`
        return (
          <div key={name} className={styles.account}>
            <MoneyField
              id={field}
              label={bankAccountWords[name]}
              {...(hint === false ? {} : { hint: leaveBlank(name) })}
              value={account.amount}
              allowUnknown
              {...(inline === true ? { inline: true } : {})}
              {...(look === undefined ? {} : { look })}
              onChange={(amount) => onChange({ ...bank, [name]: { ...account, amount } }, field)}
              error={errors.get(field)}
            />
            <label className={look === 'stage' ? `${styles.option} ${pillClass}` : styles.option}>
              <input
                type="checkbox"
                className={styles.box}
                aria-label={`${COUNT_LABEL}, ${name}`}
                checked={account.counted}
                onChange={(event) =>
                  onChange({ ...bank, [name]: { ...account, counted: event.target.checked } }, field)
                }
              />
              <span>{COUNT_LABEL}</span>
            </label>
            {bankHolds(account) && !account.counted ? <p className={styles.note}>{BANK_NOT_COUNTED_NOTE}</p> : null}
          </div>
        )
      })}
    </>
  )
}
