// src/features/spending-plan/money-dialogs.tsx
// Thin modal router for the Spending Plan delegating to focused dialog bodies (<= 400 L each).
import { useState, type ReactElement, type RefObject } from 'react'
import type { LocalDate, PayReceiptInput, Session } from '../../domain'
import { dollarsOf, incomeSourceLabel, shortDate, type SpendingPlanData } from '../../domain/spending-plan'
import { GuideDialog } from '../../design/layout/guide-dialog'
import type { Subject } from '../../app/memory'
import type { ScreenId } from '../../app/screen-ids'
import { BillsDialogBody, type BillStatusUpdate } from './bills-dialog'
import { EditLauncherBody, EstimateDialogBody, OptionsDialogBody, TodayBreakdownBody } from './money-info-dialogs'
import { ReceivedDialogBody } from './received-dialog'
import { PayDelayBody, PurchaseTrialBody } from './what-if-dialog'

export type { BillStatusUpdate }

export type MoneyModalKind =
  | 'purchase'
  | 'today'
  | 'estimate'
  | 'options'
  | 'delay'
  | 'edit'
  | 'bills'
  | 'receipt'
  | null

const TITLES: Record<Exclude<MoneyModalKind, null>, string> = {
  purchase: 'What if I buy it?',
  today: 'What can I spend?',
  estimate: 'Calendar estimate',
  options: 'What can I do?',
  delay: 'What if payday is late?',
  bills: 'Review bills',
  receipt: 'Money received',
  edit: 'Update my plan',
}

export function MoneyDialog(props: {
  kind: MoneyModalKind
  dialogRef: RefObject<HTMLDialogElement | null>
  session: Session
  plan: SpendingPlanData
  activeDay: LocalDate
  withPay: boolean
  onToggleWithPay: (next: boolean) => void
  onClose: () => void
  onOpenModal: (kind: Exclude<MoneyModalKind, null>) => void
  onOpenWren: () => void
  onNavigate: (to: ScreenId, subject?: Partial<Subject>) => void
  onAddPurchase: (cents: number, method: 'either' | 'cash' | 'card' | 'bank') => void
  onUpdateBills: (changes: readonly BillStatusUpdate[]) => void
  onRecordReceipt: (input: PayReceiptInput) => boolean
}): ReactElement {
  const {
    kind,
    dialogRef,
    session,
    plan,
    activeDay,
    withPay,
    onToggleWithPay,
    onClose,
    onOpenModal,
    onOpenWren,
    onNavigate,
    onAddPurchase,
    onUpdateBills,
    onRecordReceipt,
  } = props
  const [dirty, setDirty] = useState(false)

  const payContextLine =
    plan.upcomingPay === null
      ? null
      : [
          incomeSourceLabel(plan.upcomingPay.income.source),
          ...(plan.upcomingPay.cents === null ? [] : [dollarsOf(plan.upcomingPay.cents)]),
          ...(plan.upcomingPay.expectedDate === null ? [] : [`Expected ${shortDate(plan.upcomingPay.expectedDate)}`]),
        ].join(' · ')

  const title = kind === null ? TITLES.edit : TITLES[kind]
  const showInlineWren = kind === 'purchase' || kind === 'delay' || kind === 'bills' || kind === 'receipt'
  const handleClose = (): void => {
    setDirty(false)
    onClose()
  }

  return (
    <GuideDialog
      open={kind !== null}
      title={title}
      titleId="money-modal-title"
      dialogRef={dialogRef}
      onClose={handleClose}
      onOpenWren={showInlineWren ? onOpenWren : undefined}
      dirty={dirty}
    >
      {kind === 'purchase' ? (
        <PurchaseTrialBody session={session} plan={plan} onClose={handleClose} onAddPurchase={onAddPurchase} />
      ) : kind === 'today' ? (
        <TodayBreakdownBody session={session} plan={plan} onClose={handleClose} onNavigate={onNavigate} />
      ) : kind === 'estimate' ? (
        <EstimateDialogBody
          session={session}
          plan={plan}
          activeDay={activeDay}
          withPay={withPay}
          onToggleWithPay={onToggleWithPay}
          onClose={handleClose}
          onNavigate={onNavigate}
        />
      ) : kind === 'options' ? (
        <OptionsDialogBody session={session} plan={plan} onClose={handleClose} onNavigate={onNavigate} />
      ) : kind === 'delay' ? (
        <PayDelayBody
          session={session}
          plan={plan}
          payContextLine={payContextLine}
          onClose={handleClose}
          onNavigate={onNavigate}
        />
      ) : kind === 'bills' ? (
        <BillsDialogBody
          session={session}
          plan={plan}
          onDirtyChange={setDirty}
          onUpdateBills={onUpdateBills}
          onClose={handleClose}
        />
      ) : kind === 'receipt' ? (
        <ReceivedDialogBody
          session={session}
          plan={plan}
          payContextLine={payContextLine}
          onDirtyChange={setDirty}
          onRecordReceipt={onRecordReceipt}
          onClose={handleClose}
        />
      ) : kind === 'edit' ? (
        <EditLauncherBody onOpenBills={() => onOpenModal('bills')} onClose={handleClose} onNavigate={onNavigate} />
      ) : null}
    </GuideDialog>
  )
}
