// src/features/spending-plan/enter.tsx
// "My Spending Plan" checklist entry spread view.
import type { ReactElement } from 'react'
import { MAX_INCOMES, payRuleWords } from '../../domain'
import { useGuideChrome } from '../../design/layout/guide-chrome'
import { GuideHeader } from '../../design/layout/guide-header'
import { GuideIcon } from '../../design/layout/guide-icons'
import spreadShell from '../../design/layout/guide-spread-shell.module.css'
import spread from '../../design/layout/guide-spread.module.css'
import { Lightroom } from '../../design/layout/lightroom'
import { TopicObject } from '../../design/layout/topic-object'
import { Eyebrow } from '../../design/primitives/eyebrow'
import { errorSummaryClass } from '../../design/primitives/field-error'
import { useFlash } from '../../design/primitives/flash'
import { bankCounted, bankHolds } from '../../design/primitives/forms/bank-draft'
import { COSTS_LINE } from '../../design/primitives/forms/cost-draft'
import { CostsSection } from '../../design/primitives/forms/costs-section'
import { ADD_PAY_ID, PaySection } from '../../design/primitives/forms/pay-section'
import { useWrenHolder } from '../../app/memory'
import { ScreenHeading } from '../../app/screen-heading'
import { todayLocal } from '../../app/today'
import { helpAttr } from '../../design/primitives/targets'
import { AddPayDialog } from './add-pay-dialog'
import { assetsSummary } from './assets-so-far'
import { BalancesSection, hasMoneyValue } from './balances-section'
import { CheckRow } from './check-row'
import { PlanDatesFold, WithdrawalsFold } from './enter-folds'
import styles from './enter.module.css'
import { LiveTallyAside } from './live-tally-aside'
import { PAY_ID, useEnterForm } from './use-enter-form'

export { COSTS_LINE }

export function Enter(): ReactElement {
  const wrenHolder = useWrenHolder()
  const chrome = useGuideChrome()
  const f = useEnterForm()
  const { draft, session } = f

  const tally = assetsSummary(
    !f.showCard && !hasMoneyValue(draft.card) ? { ...draft, card: { text: '', choice: 'noCard' } } : draft,
    session,
  )
  const hasNoMoney =
    !hasMoneyValue(draft.cash) &&
    (!f.showCard || !hasMoneyValue(draft.card)) &&
    !bankHolds(draft.bank.checking) &&
    !bankHolds(draft.bank.savings) &&
    draft.costs.length === 0
  const usableFigure = tally.usable === null ? 'Not entered' : tally.usable.figure
  const usableFlash = useFlash(usableFigure)
  const hasAnyExpensesOpen = f.showDaily || f.showBills || f.showCardBill || draft.costs.length > 0
  const hasExistingPlan = session.snapshot !== null && session.plan !== null

  return (
    <div className={spreadShell.spread}>
      <div className={`${spreadShell.paperLayer} surface-paper`} aria-hidden="true" />

      <div className={`${spreadShell.headerCell} ${styles.entryHeaderCell}`}>
        <div className={styles.mobileBanner} aria-hidden="true">
          <Lightroom scene="table" focal="top" scrim="default" wasTable />
          <span className={styles.mobileBannerScrim} />
        </div>
        <GuideHeader variant="paper" askSlotRef={chrome.setAskSlot} showWrenSlot={chrome.showWren} />
      </div>

      <main id="main" className={`${spreadShell.mainCell} ${styles.entryMainCell}`}>
        <div className={`${spread.subBar} ${styles.entrySubBar}`}>
          <button type="button" className={spread.backLink} onClick={() => f.navigate('start')}>
            <GuideIcon name="prev" size={16} />
            <span>All topics</span>
          </button>
          <button type="button" className={spread.backLink} onClick={chrome.openSaveOptions}>
            <GuideIcon name="save" size={16} />
            <span>Save options</span>
            <GuideIcon name="caret" size={14} />
          </button>
        </div>

        <Eyebrow />

        <div className={spread.chapterTag}>
          <TopicObject id="money" size="tag" />
          <span className={spread.chapterLabel}>Plan my money</span>
        </div>

        <ScreenHeading className={`${spread.headline} ${styles.entryHeadline}`}>
          My spending <em className={spread.headlineAccent}>plan.</em>
        </ScreenHeading>

        <p className={`${spread.lede} ${styles.entryLede}`}>
          Check what you have. If you don’t know a balance, choose “Not sure.” Enter 0 only if you know it’s zero.
        </p>

        <output className={`${styles.summary} ${errorSummaryClass}`}>{f.summary}</output>

        <BalancesSection
          draft={draft}
          errors={f.errors}
          showCash={f.showCash}
          showCard={f.showCard}
          showChecking={f.showChecking}
          showSavings={f.showSavings}
          onToggleCash={() => f.setShowCash((now) => !now)}
          onToggleCard={() => f.setShowCard((now) => !now)}
          onToggleChecking={() => f.setShowChecking((now) => !now)}
          onToggleSavings={() => f.setShowSavings((now) => !now)}
          onChange={f.change}
          onChangeBank={f.changeBank}
        />

        <section className={styles.checkGroup} aria-labelledby="group-in">
          <h2 id="group-in" className={styles.groupKicker}>
            Money coming in
          </h2>
          <CheckRow
            id="chk-pay"
            checked={f.showPay}
            label="Expected pay"
            hint="Paychecks or benefits"
            hasData={draft.incomes.length > 0}
            onToggle={() => f.setShowPay((now) => !now)}
          />
          {f.showPay ? (
            <div id={PAY_ID} tabIndex={-1} className={styles.revealBox} {...helpAttr('enter-pay')}>
              <div className={styles.payHead}>
                <p className={styles.smallNote}>{payRuleWords.lead}</p>
                {draft.incomes.length < MAX_INCOMES ? (
                  <button
                    type="button"
                    id={draft.incomes.length === 0 ? ADD_PAY_ID : undefined}
                    className={styles.addBtn}
                    onClick={() => f.setAddPayOpen(true)}
                  >
                    + Add expected pay
                  </button>
                ) : null}
              </div>
              {draft.incomes.length > 0 ? (
                <PaySection
                  incomes={draft.incomes}
                  plan={f.plan}
                  errors={f.errors}
                  onAdd={f.addPay}
                  onRemove={f.removePay}
                  onChange={f.changeIncome}
                  look="stage"
                />
              ) : null}
            </div>
          ) : null}
        </section>

        <section className={styles.checkGroup} aria-labelledby="group-out">
          <h2 id="group-out" className={styles.groupKicker}>
            Expenses
          </h2>
          <CheckRow
            id="chk-daily"
            checked={f.showDaily}
            label="Daily costs"
            hint="Meals, rides"
            hasData={draft.costs.some((c) => c.when === 'daily')}
            onToggle={() => {
              if (!f.showDaily && !draft.costs.some((c) => c.when === 'daily')) f.addCost('daily')
              f.setShowDaily((now) => !now)
            }}
          />
          <CheckRow
            id="chk-bills"
            checked={f.showBills}
            label="Bills & other expenses"
            hint="Rent, phone, one-time costs"
            hasData={draft.costs.some((c) => c.when !== 'daily' && c.kind !== 'currentCardMinimum')}
            help={hasAnyExpensesOpen ? undefined : 'enter-add-cost'}
            onToggle={() => f.setShowBills((now) => !now)}
          />
          <CheckRow
            id="chk-card-bill"
            checked={f.showCardBill}
            label="Credit card minimum"
            hasData={draft.costs.some((c) => c.kind === 'currentCardMinimum')}
            onToggle={() => {
              if (!f.showCardBill && !draft.costs.some((c) => c.kind === 'currentCardMinimum')) f.addCost('cardMinimum')
              f.setShowCardBill((now) => !now)
            }}
          />

          {hasAnyExpensesOpen ? (
            <div className={styles.revealBox}>
              <CostsSection
                costs={draft.costs}
                plan={f.plan}
                errors={f.errors}
                open={f.openCost}
                onOpen={f.openRow}
                onClose={f.closeRow}
                onChange={f.changeCost}
                onRemove={f.removeCost}
                onAdd={() => f.addCost()}
                adding={f.adding}
                cardUsable={f.cardUsable}
                bankCounted={bankCounted(draft.bank)}
                locked={f.locked}
                onOpenRequest={(costId) => f.navigate('card-bill', { costId })}
                look="stage"
              />
              {f.choosing ? <output className={styles.status}>{f.status}</output> : null}
            </div>
          ) : null}
        </section>

        <PlanDatesFold
          draft={draft}
          session={session}
          plan={f.plan}
          end={f.end}
          datesOpen={f.datesOpen}
          errors={f.errors}
          onToggleOpen={f.setDatesOpen}
          onChange={f.change}
        />

        <WithdrawalsFold
          draft={draft}
          savedDraft={f.savedDraft}
          session={session}
          plan={f.plan}
          asOf={f.asOf}
          asOfValid={f.asOfValid}
          noteOpen={f.noteOpen}
          errors={f.errors}
          notCounted={f.notCounted}
          onToggleOpen={f.setNoteOpen}
          onChangeTime={(value) => f.change({ ...draft, time: value }, 'time')}
          onSetWithdrawalOn={f.setWithdrawalOn}
          onChangeWithdrawal={f.changeWithdrawal}
          onRemoveWithdrawal={f.removeWithdrawal}
          onAddWithdrawal={f.addWithdrawal}
        />

        <div className={spread.actions}>
          <button type="button" className={spread.primary} onClick={f.review}>
            <span>See my spending plan</span>
            <GuideIcon name="next" size={18} />
          </button>
          {hasExistingPlan ? (
            <button
              type="button"
              className={spread.linkBtn}
              onClick={() => {
                f.entry.drop()
                f.navigate('picture')
              }}
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              className={spread.linkBtn}
              onClick={() => f.navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })}
            >
              Blank worksheet
            </button>
          )}
        </div>
      </main>

      <LiveTallyAside
        draft={draft}
        showCard={f.showCard}
        asOf={f.asOf}
        asOfValid={f.asOfValid}
        tally={tally}
        usableFigure={usableFigure}
        usableFlash={usableFlash}
        hasNoMoney={hasNoMoney}
        tallyInfoOpen={f.tallyInfoOpen}
        onToggleInfo={() => f.setTallyInfoOpen((now) => !now)}
      />

      <AddPayDialog
        open={f.addPayOpen}
        plan={f.plan}
        asOf={f.asOfValid ? f.asOf : todayLocal()}
        bankCounted={bankCounted(draft.bank)}
        onClose={() => f.setAddPayOpen(false)}
        onOpenWren={() => wrenHolder.setOpen(true)}
        onAdd={(incomeDraft) => {
          if (draft.incomes.length >= MAX_INCOMES) return
          f.change({ ...draft, incomes: [...draft.incomes, incomeDraft] })
          f.setShowPay(true)
        }}
      />
    </div>
  )
}
