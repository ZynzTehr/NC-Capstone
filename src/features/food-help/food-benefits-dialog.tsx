// src/features/food-help/food-benefits-dialog.tsx
// "Check food help" modal (frame 22-benefits): compares user-confirmed numbers against live reviewed
// California CalFresh 1-person limits from src/packages/content + src/packages/domain/food-help.ts.
import { useState, type ReactElement } from 'react'
import { calfreshLimitsView, foodHelpHintWords as words, rentLine } from '../../content/index'
import { somewhereElse } from '../../content/records/somewhere-else'
import { formatAmount, incomeThisMonth, moneyOnHand, parseMoney, rentThisMonth, type Cents } from '../../domain'
import { GuideDialog } from '../../design/layout/guide-dialog'
import dlg from '../../design/layout/guide-dialog.module.css'
import { GuideIcon } from '../../design/layout/guide-icons'
import spread from '../../design/layout/guide-spread.module.css'
import { CustomSelect } from '../../design/primitives/custom-select'
import { ExternalLink } from '../../design/primitives/external-link'
import { useSession } from '../../app/session-store'
import { todayLocal } from '../../app/today'
import styles from './routes.module.css'

const stateDirLink = somewhereElse.links[0]
const HOUSEHOLD_OPTIONS = [
  { value: 'unsure', label: 'I’m not sure' },
  { value: '1', label: '1 person (just me)' },
  { value: 'more', label: '2 or more people' },
]

const centsToInput = (c: Cents | null): string =>
  c === null ? '' : c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2)

function parseOpt(text: string): { kind: 'blank' } | { kind: 'known'; cents: Cents } | { kind: 'bad' } {
  const t = text.trim()
  if (t === '') return { kind: 'blank' }
  const p = parseMoney(t)
  return p.ok && p.amount.kind === 'known' ? { kind: 'known', cents: p.amount.cents } : { kind: 'bad' }
}

function monthLabel(today: string | null): string | null {
  if (today === null) return null
  return new Date(`${today}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function MoneyRow(props: {
  id: string
  label: string
  hint: string
  value: string
  onChange: (v: string) => void
}): ReactElement {
  return (
    <div className={styles.aidField}>
      <label htmlFor={props.id} className={styles.aidLabel}>
        {props.label}
      </label>
      <div className={styles.aidCashIn}>
        <span aria-hidden="true">$</span>
        <input
          id={props.id}
          type="text"
          inputMode="decimal"
          placeholder="Not sure"
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
        />
      </div>
      <p className={styles.aidHint}>{props.hint}</p>
    </div>
  )
}

export function FoodBenefitsDialog(props: {
  open: boolean
  onClose: () => void
  onOpenWren: () => void
  onOpenCalifornia: () => void
}): ReactElement {
  const { open, onClose, onOpenWren, onOpenCalifornia } = props
  const { session } = useSession()
  const [today] = useState(() => {
    try {
      return todayLocal()
    } catch {
      return null
    }
  })

  const planIncome = incomeThisMonth(session)
  const planMoney = moneyOnHand(session)
  const planRent = rentThisMonth(session)
  const planRentCents = planRent?.kind === 'known' ? planRent.cents : null

  const [household, setHousehold] = useState('unsure')
  const [incomeText, setIncomeText] = useState(() => centsToInput(planIncome))
  const [moneyText, setMoneyText] = useState(() => centsToInput(planMoney))
  const [rentText, setRentText] = useState(() => centsToInput(planRentCents))
  const [checked, setChecked] = useState(false)

  const limitsView = calfreshLimitsView(today)
  const inc = parseOpt(incomeText)
  const hand = parseOpt(moneyText)
  const rent = parseOpt(rentText)

  const renderResult = (): ReactElement | null => {
    if (!checked) return null
    if (inc.kind === 'bad' || hand.kind === 'bad' || rent.kind === 'bad') {
      return <p className={spread.warning}>Enter plain dollar amounts like 120 or 0, or leave unknown boxes blank.</p>
    }
    if (limitsView.kind === 'withdrawn') {
      return (
        <p className={spread.note}>
          Official California CalFresh limits are not shown right now. Ask your county office directly.
        </p>
      )
    }
    if (limitsView.kind === 'stale') {
      return (
        <div className={spread.note}>
          <p>{limitsView.warning}</p>
          {limitsView.sources.map((link) => (
            <ExternalLink key={link.id} link={link} variant="plain" hasSourceIndex={false} compact />
          ))}
        </div>
      )
    }
    if (household === 'more') {
      return (
        <div className={spread.note}>
          <p>
            This guide holds reviewed CalFresh limits for 1 person only. Larger households have higher state limits.
          </p>
          <p>{words.countyDecides}</p>
        </div>
      )
    }
    const { limits } = limitsView
    const incC = inc.kind === 'known' ? inc.cents : null
    const handC = hand.kind === 'known' ? hand.cents : null
    const rentC = rent.kind === 'known' ? rent.cents : null
    const incLine =
      incC === null
        ? words.limitOnly
        : incC < limits.incomeUnderCents
          ? words.incomeUnder
          : 'Your entered gross monthly income is at or over the one-person CalFresh limit ($2,660 before taxes). Some households with deductions can still ask the county to check.'
    const lowCash = handC !== null && handC <= limits.expeditedMoneyAtMostCents
    const fastLine =
      lowCash && incC === null
        ? words.threeDaysIncomeUnknown
        : lowCash && incC !== null && incC < limits.expeditedIncomeUnderCents
          ? words.threeDaysIncomeUnder
          : null
    let rentMsg: string | null = null
    if (handC !== null && rentC !== null && (incC === null || incC < limits.incomeUnderCents)) {
      const total = incC === null ? handC : handC + incC
      if (total < rentC) {
        rentMsg = rentLine(
          incC === null ? 'handOnly' : 'withIncome',
          formatAmount({ kind: 'known', cents: rentC }),
          formatAmount({ kind: 'known', cents: total }),
        )
      }
    }
    return (
      <div className={spread.note}>
        {household === 'unsure' ? <p>{words.oneHousehold}</p> : null}
        <p>{incLine}</p>
        {fastLine === null ? null : <p>{fastLine}</p>}
        {rentMsg === null ? null : <p>{rentMsg}</p>}
        <p>
          <strong>{words.countyDecides}</strong> Possible food benefits are never counted as income in your plan.
        </p>
      </div>
    )
  }

  return (
    <GuideDialog
      open={open}
      title="Check food help"
      titleId="check-food-help-title"
      onClose={onClose}
      onOpenWren={onOpenWren}
    >
      <p className={styles.dialogKicker}>California · CalFresh</p>
      <p className={styles.dialogLead}>
        {`This check won’t send an application.${monthLabel(today) === null ? '' : ` Use your numbers for ${monthLabel(today)}.`} Leave unknown amounts blank. Enter 0 for none.`}
      </p>
      {stateDirLink === undefined ? null : (
        <div className={styles.dialogOtherLink}>
          <ExternalLink
            link={stateDirLink}
            text="Outside California? Find my state’s program"
            variant="plain"
            hasSourceIndex={false}
            compact
          />
        </div>
      )}
      <div className={styles.householdSelect}>
        <CustomSelect
          id="food-household"
          label="How many people are in your household?"
          options={HOUSEHOLD_OPTIONS}
          value={household}
          onChange={(v) => {
            setHousehold(v)
            setChecked(false)
          }}
        />
      </div>
      <details className={styles.dialogFold}>
        <summary>
          <span>Who should I count?</span>
          <GuideIcon name="caret" size={18} />
        </summary>
        <div className={spread.foldBody}>
          <p>Count yourself and anyone living with you who usually buys and makes food together.</p>
        </div>
      </details>
      <MoneyRow
        id="food-income"
        label="Income this month before taxes"
        hint={`Include money received and still expected for everyone.${planIncome === null ? '' : ' Use your plan amount only if it matches your total before taxes.'}`}
        value={incomeText}
        onChange={(v) => {
          setIncomeText(v)
          setChecked(false)
        }}
      />
      <MoneyRow
        id="food-money"
        label="Money you have now"
        hint={`Include everyone’s cash and bank balances. Ask how to count a release card.${planMoney === null ? '' : ' Edit if needed.'}`}
        value={moneyText}
        onChange={(v) => {
          setMoneyText(v)
          setChecked(false)
        }}
      />
      <MoneyRow
        id="food-rent"
        label="Rent or mortgage plus utilities this month"
        hint={`Include bills you already paid.${planRentCents === null ? '' : ' Suggested from your plan.'}`}
        value={rentText}
        onChange={(v) => {
          setRentText(v)
          setChecked(false)
        }}
      />
      {renderResult()}
      <div className={dlg.actions}>
        <button type="button" className={dlg.primary} onClick={() => setChecked(true)}>
          Compare with official limits
        </button>
        <button
          type="button"
          className={dlg.outline}
          onClick={() => {
            onClose()
            onOpenCalifornia()
          }}
        >
          Apply in California
        </button>
      </div>
    </GuideDialog>
  )
}
