// src/features/resume/save-dialog-shared.tsx
// Shared types, error copy, plan summary, and form primitives for SaveOptionsDialog.
import type { ReactElement } from 'react'
import type { SaveError, VaultHandle } from '../../app/private-save/encrypted-plan'
import modal from '../../design/layout/guide-dialog.module.css'
import { GuideIcon } from '../../design/layout/guide-icons'
import { formatAmount, type LocalDate, type Session } from '../../domain'

export type SaveDialogView =
  | 'device'
  | 'own'
  | 'passphrase'
  | 'existsConflict'
  | 'manage'
  | 'unlock'
  | 'previewRestore'
  | 'confirmDelete'
  | 'shared'
  | 'confirmSwitchShared'

export type UnlockState = 'prompt' | 'notFound' | 'unsupportedVersion' | 'malformed' | 'storageDenied'
export type UnlockedPreview = { session: Session; savedOn: LocalDate; handle: VaultHandle }

const STAY_IN_MEMORY = ' Your work is still open in this tab — keep a paper copy instead.'
const ERROR_COPY: Partial<Record<SaveError, string>> = {
  noCrypto: `This browser does not support encrypted saving here.${STAY_IN_MEMORY}`,
  quotaExceeded: `Browser storage is full, so your encrypted copy could not be saved.${STAY_IN_MEMORY}`,
  storageDenied: `This browser blocked saving to local storage.${STAY_IN_MEMORY}`,
  conflict: 'Another tab changed or deleted the saved copy in this browser. Your current plan is still open in memory.',
  practiceBlocked: 'Practice examples stay in this tab only and are never saved to this browser.',
}

export const errorCopy = (err: SaveError | null): string =>
  (err !== null ? ERROR_COPY[err] : undefined) ?? `Your encrypted copy could not be saved right now.${STAY_IN_MEMORY}`

export function dialogTitleFor(view: SaveDialogView, status: string): string {
  if (view === 'manage') {
    return status === 'saving'
      ? 'Saving…'
      : status === 'synced'
        ? 'Saved on this device'
        : status === 'conflict'
          ? 'Saved copy changed'
          : status === 'failed'
            ? 'Could not save on this device'
            : 'Saving is off'
  }
  const map: Record<Exclude<SaveDialogView, 'manage'>, string> = {
    device: 'Whose device is this?',
    own: 'Save on this device?',
    passphrase: 'Create a passphrase',
    existsConflict: 'A saved plan is already here',
    unlock: 'Open your saved plan',
    previewRestore: 'Review your saved plan',
    confirmDelete: 'Delete saved copy from this browser?',
    shared: 'Shared or borrowed device',
    confirmSwitchShared: 'Switch to a shared device?',
  }
  return map[view]
}

export function summarizePlan(session: Session): string[] {
  const lines: string[] = []
  if (session.plan !== null) lines.push(`Plan starts ${session.plan.start} (${session.plan.lengthDays} days)`)
  if (session.snapshot !== null) {
    lines.push(`Cash: ${formatAmount(session.snapshot.cash)} · Card: ${formatAmount(session.snapshot.card.amount)}`)
  }
  if (session.costs.length > 0) lines.push(`${session.costs.length} ${session.costs.length === 1 ? 'cost' : 'costs'}`)
  const n = (session.income !== null ? 1 : 0) + (session.moreIncome?.length ?? 0)
  if (n > 0) lines.push(`${n} expected pay`)
  return lines.length > 0 ? lines : ['Started plan in memory']
}

export function Row(props: { title: string; sub: string; onClick: () => void }): ReactElement {
  return (
    <button type="button" className={modal.row} onClick={props.onClick}>
      <span>
        <strong>{props.title}</strong>
        <small>{props.sub}</small>
      </span>
      <GuideIcon name="next" size={20} />
    </button>
  )
}

export function Btn(props: {
  kind: 'primary' | 'outline' | 'linkBtn' | 'linkRow'
  label: string
  disabled?: boolean
  arrow?: boolean
  onClick: () => void
}): ReactElement {
  const cls =
    props.kind === 'primary'
      ? modal.primary
      : props.kind === 'outline'
        ? modal.outline
        : props.kind === 'linkRow'
          ? modal.linkRow
          : modal.linkBtn
  return (
    <button type="button" className={cls} disabled={props.disabled} onClick={props.onClick}>
      <span>{props.label}</span>
      {props.arrow === true ? <GuideIcon name="next" size={18} /> : null}
    </button>
  )
}

export function PassInput(props: {
  id: string
  label: string
  autoComplete: 'new-password' | 'current-password'
  value: string
  disabled: boolean
  onChange: (value: string) => void
}): ReactElement {
  return (
    <div className={modal.field}>
      <label htmlFor={props.id} className={modal.fieldLabel}>
        {props.label}
      </label>
      <input
        id={props.id}
        type="password"
        autoComplete={props.autoComplete}
        className={modal.textInput}
        value={props.value}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </div>
  )
}
