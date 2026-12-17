// src/design/primitives/forms/costs-section.tsx
// The costs list and row controls, shared by Enter and Continue my work.
import type { ReactElement } from 'react'
import type { CostId, PlanWindow } from '../../../domain'
import { growIn } from '../motion/play'
import { helpAttr } from '../targets'
import controls from '../controls.module.css'
import { distinctNames } from '../distinct-names'
import {
  costNeedsPocket,
  costOneLine,
  costSummary,
  NO_POCKET_BADGE,
  PERMITTED_ORDER,
  type CostDraft,
  type CostLockKind,
} from './cost-draft'
import styles from './costs-section.module.css'
import {
  DAY_OF_MONTH_HINT,
  DAY_OF_MONTH_LABEL,
  ENTER_WHEN_ORDER,
  LOCK_WORDS,
  OpenCostEditor,
  pick,
  WHEN_ORDER,
  WHEN_WORDS,
} from './open-cost-editor'

export { DAY_OF_MONTH_HINT, DAY_OF_MONTH_LABEL, ENTER_WHEN_ORDER, PERMITTED_ORDER, pick, WHEN_ORDER, WHEN_WORDS }

/** The id of the Add a cost button. Focus returns to it when a row is removed. */
export const ADD_ID = 'add-cost'

function lockOf(cost: CostDraft, locked: ReadonlyMap<CostId, CostLockKind>): CostLockKind | null {
  return cost.id === null ? null : (locked.get(cost.id) ?? null)
}

function nameOf(cost: CostDraft): string {
  return cost.label.trim() === '' ? 'New cost' : cost.label
}

export type CostsSectionProps = {
  costs: CostDraft[]
  plan: PlanWindow | null
  errors: Map<string, string>
  open: string[]
  onOpen: (key: string) => void
  onClose: (key: string) => void
  onChange: (cost: CostDraft, clear: string[]) => void
  onRemove: (key: string) => void
  onAdd: () => void
  cardUsable: boolean
  bankCounted: boolean
  locked: ReadonlyMap<CostId, CostLockKind>
  onOpenRequest: (costId: CostId) => void
  dayOfMonthField?: boolean
  firstLine?: number
  look?: 'stage'
  adding?: string | null
}

export function CostsSection(props: CostsSectionProps): ReactElement {
  const {
    costs,
    plan,
    errors,
    open,
    onOpen,
    onClose,
    onChange,
    onRemove,
    onAdd,
    cardUsable,
    bankCounted,
    locked,
    onOpenRequest,
  } = props
  const { firstLine, look, adding = null } = props
  const stage = look === 'stage'
  const rows = distinctNames(costs.map(nameOf))
  const openKeys = costs.filter((cost) => open.includes(cost.key)).map((cost) => cost.key)
  const openRows = distinctNames(openKeys.map(() => 'Cost'))
  const openBoxNames = new Map(openKeys.map((key, index) => [key, openRows[index] ?? 'Cost']))
  const firstOpen = costs.find((cost) => open.includes(cost.key))?.key

  return (
    <>
      {costs.length === 0 ? null : (
        <ul className={look === undefined ? styles.costList : `${styles.costList} ${styles.ruled}`}>
          {costs.map((cost, index) => {
            const lock = lockOf(cost, locked)
            const rowName = rows[index] ?? nameOf(cost)
            const isOpen = open.includes(cost.key)
            const isAdding = stage && isOpen && adding === cost.key
            const boxName = isOpen ? (openBoxNames.get(cost.key) ?? 'Cost') : 'Cost'
            const edit = isOpen ? (
              <OpenCostEditor
                cost={cost}
                plan={plan}
                errors={errors}
                onChange={onChange}
                onClose={() => onClose(cost.key)}
                cardUsable={cardUsable}
                bankCounted={bankCounted}
                lock={lockOf(cost, locked)}
                onOpenRequest={() => cost.id !== null && onOpenRequest(cost.id)}
                boxName={boxName}
                dayOfMonthField={props.dayOfMonthField === true}
                look={look}
                adding={isAdding}
                pointer={stage && cost.key === firstOpen}
                openName={lock === null ? '' : LOCK_WORDS[lock].openName(rowName)}
              />
            ) : null
            if (isAdding || (!stage && isOpen)) {
              return (
                <li key={cost.key} ref={isAdding ? growIn : undefined} className={styles.costItem}>
                  {edit}
                </li>
              )
            }
            const describedId = `c:${cost.key}:long`
            const withLong = stage && costSummary(cost, plan) !== costOneLine(cost, plan)
            return (
              <li key={cost.key} className={`${styles.costItem} ${isOpen ? styles.openRow : ''}`}>
                <div className={styles.head}>
                  {stage ? (
                    <span className={styles.nameLine}>
                      <strong className={styles.costName}>{nameOf(cost)}</strong>
                      {costNeedsPocket(cost, plan) ? <span className={styles.badge}>{NO_POCKET_BADGE}</span> : null}
                    </span>
                  ) : (
                    <strong className={styles.costName}>
                      {firstLine === undefined ? nameOf(cost) : `Line ${firstLine + index}: ${nameOf(cost)}`}
                    </strong>
                  )}
                  <p className={styles.costWords}>{stage ? costOneLine(cost, plan) : costSummary(cost, plan)}</p>
                  {withLong ? (
                    <p id={describedId} hidden>
                      {costSummary(cost, plan)}
                    </p>
                  ) : null}
                  {lock === null ? null : <p className={styles.costWords}>{LOCK_WORDS[lock].note}</p>}
                  <div className={styles.costActions}>
                    <button
                      type="button"
                      id={`c:${cost.key}:change`}
                      className={controls.plain}
                      aria-label={`Change ${rowName}`}
                      aria-expanded={stage ? isOpen : undefined}
                      aria-describedby={withLong ? describedId : undefined}
                      onClick={() => (stage && isOpen ? onClose(cost.key) : onOpen(cost.key))}
                    >
                      Change
                    </button>
                    {lock === null ? (
                      <button
                        type="button"
                        className={controls.plain}
                        aria-label={`Remove ${rowName}`}
                        onClick={() => onRemove(cost.key)}
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={controls.plain}
                        aria-label={LOCK_WORDS[lock].openName(rowName)}
                        onClick={() => cost.id !== null && onOpenRequest(cost.id)}
                      >
                        {LOCK_WORDS[lock].open}
                      </button>
                    )}
                  </div>
                </div>
                {edit}
              </li>
            )
          })}
        </ul>
      )}
      <button
        type="button"
        id={ADD_ID}
        className={look === undefined ? controls.plain : controls.choice}
        {...(stage ? helpAttr('enter-add-cost') : {})}
        onClick={onAdd}
      >
        Add a cost
      </button>
    </>
  )
}
