// src/design/primitives/forms/bank-section.tsx
// The two bank accounts: an amount or I don't know, and the choice to count the money toward the plan.
import type { ReactElement } from 'react'
import { bankAccountWords } from '../../../domain'
import { MoneyField, pillClass } from '../money-field'
import { BANK_NAMES, BANK_NOT_COUNTED_NOTE, bankHolds, type BankDrafts, type BankName } from './bank-draft'
import styles from './bank-section.module.css'

export const COUNT_LABEL = 'Count this money toward my plan'
export const leaveBlank = (name: BankName): string => `Leave this blank if I have no ${name} account.`

export type BankFieldsProps = {
  bank: BankDrafts
  errors: ReadonlyMap<string, string>
  onChange: (bank: BankDrafts, field: string) => void
  hint?: boolean
  idPrefix?: string
  inline?: boolean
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
