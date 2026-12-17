// src/features/spending-plan/balances-section.tsx
// "Money I have now" checklist section: cash, release card + access, and checking/savings accounts.
import type { ReactElement } from 'react'
import { cardAccessWords, type CardAccess } from '../../domain'
import type { MoneyDraft } from '../../design/primitives/field-values'
import { bankHolds, type BankName } from '../../design/primitives/forms/bank-draft'
import { BLANK_MONEY } from '../../design/primitives/forms/field-errors'
import { pick } from '../../design/primitives/forms/open-cost-editor'
import { MoneyField } from '../../design/primitives/money-field'
import { StatusChoice } from '../../design/primitives/status-choice'
import { helpAttr } from '../../design/primitives/targets'
import { CheckRow } from './check-row'
import styles from './enter.module.css'
import type { EntryDraft } from './entry-form'

const ACCESS_ORDER: CardAccess[] = ['available', 'unavailable', 'unknown']

export function hasMoneyValue(money: MoneyDraft): boolean {
  return money.choice !== 'typed' || money.text.trim() !== ''
}

export function BalancesSection(props: {
  draft: EntryDraft
  errors: ReadonlyMap<string, string>
  showCash: boolean
  showCard: boolean
  showChecking: boolean
  showSavings: boolean
  onToggleCash: () => void
  onToggleCard: () => void
  onToggleChecking: () => void
  onToggleSavings: () => void
  onChange: (next: EntryDraft, field?: string | string[]) => void
  onChangeBank: (name: BankName, patch: Partial<EntryDraft['bank'][BankName]>, field: string) => void
}): ReactElement {
  const {
    draft,
    errors,
    showCash,
    showCard,
    showChecking,
    showSavings,
    onToggleCash,
    onToggleCard,
    onToggleChecking,
    onToggleSavings,
    onChange,
    onChangeBank,
  } = props

  return (
    <section className={styles.checkGroup} aria-labelledby="group-now" {...helpAttr('enter-money')}>
      <h2 id="group-now" className={styles.groupKicker}>
        Money I have now
      </h2>
      <div className={styles.twoCol}>
        <CheckRow
          id="chk-cash"
          checked={showCash}
          label="Cash"
          hasData={hasMoneyValue(draft.cash)}
          onToggle={onToggleCash}
        />
        <CheckRow
          id="chk-card"
          checked={showCard}
          label="Release card"
          hasData={draft.card.choice !== 'noCard' && hasMoneyValue(draft.card)}
          onToggle={() => {
            if (!showCard && draft.card.choice === 'noCard') {
              onChange({ ...draft, card: BLANK_MONEY }, 'card')
            }
            onToggleCard()
          }}
        />
      </div>

      {showCash ? (
        <div className={styles.revealBox}>
          <MoneyField
            id="cash"
            label="Cash"
            value={draft.cash}
            allowUnknown
            look="stage"
            onChange={(value) => onChange({ ...draft, cash: value }, 'cash')}
            error={errors.get('cash')}
          />
        </div>
      ) : null}

      {showCard ? (
        <div className={styles.revealBox}>
          <MoneyField
            id="card"
            label="Money on my release card"
            value={draft.card}
            allowUnknown
            allowNoCard
            look="stage"
            onChange={(value) => onChange({ ...draft, card: value }, 'card')}
            error={errors.get('card')}
          />
          {draft.card.choice === 'noCard' ? null : (
            <StatusChoice
              id="cardAccess"
              legend="Card access"
              help="enter-card-access"
              helpMark={{ entryId: 'W21', term: 'card access' }}
              hint="Can the card be used today?"
              options={ACCESS_ORDER.map((value) => ({ value, label: cardAccessWords[value] }))}
              value={draft.cardAccess}
              look="segments"
              onChange={(value) => onChange({ ...draft, cardAccess: pick(ACCESS_ORDER, value) }, 'cardAccess')}
              error={errors.get('cardAccess')}
            />
          )}
        </div>
      ) : null}

      <div className={styles.twoCol}>
        <CheckRow
          id="chk-checking"
          checked={showChecking}
          label="Checking"
          labelSuffix=" account"
          hasData={bankHolds(draft.bank.checking)}
          help="enter-bank"
          onToggle={onToggleChecking}
        />
        <CheckRow
          id="chk-savings"
          checked={showSavings}
          label="Savings"
          labelSuffix=" account"
          hasData={bankHolds(draft.bank.savings)}
          onToggle={onToggleSavings}
        />
      </div>

      {(['checking', 'savings'] as const).map((kind) => {
        const visible = kind === 'checking' ? showChecking : showSavings
        if (!visible) return null
        const label = kind === 'checking' ? 'Checking account' : 'Savings account'
        const id = `bank:${kind}:amount`
        return (
          <div key={kind} className={styles.revealBox}>
            <MoneyField
              id={id}
              label={label}
              value={draft.bank[kind].amount}
              allowUnknown
              look="stage"
              onChange={(amount) => onChangeBank(kind, { amount }, id)}
              error={errors.get(id)}
            />
            <label className={styles.countToggle}>
              <input
                type="checkbox"
                checked={draft.bank[kind].counted}
                onChange={(event) => onChangeBank(kind, { counted: event.target.checked }, id)}
              />
              <span>Count this {kind} balance toward my plan</span>
            </label>
          </div>
        )
      })}
    </section>
  )
}
