// src/features/spending-plan/live-tally-aside.tsx
// Angled serrated live available money receipt and pencil art in the right desk column of Enter.
import type { ReactElement } from 'react'
import { shortDate } from '../../domain/spending-plan'
import { GuideArt } from '../../design/layout/guide-art'
import spreadShell from '../../design/layout/guide-spread-shell.module.css'
import { Lightroom } from '../../design/layout/lightroom'
import { todayLocal } from '../../app/today'
import { helpAttr } from '../../design/primitives/targets'
import type { AssetsSummary } from './assets-so-far'
import type { EntryDraft } from './entry-form'
import styles from './live-tally-aside.module.css'

export function LiveTallyAside(props: {
  draft: EntryDraft
  showCard: boolean
  asOf: string
  asOfValid: boolean
  tally: AssetsSummary
  usableFigure: string
  usableFlash: string
  hasNoMoney: boolean
  tallyInfoOpen: boolean
  onToggleInfo: () => void
}): ReactElement {
  const {
    draft,
    showCard,
    asOf,
    asOfValid,
    tally,
    usableFigure,
    usableFlash,
    hasNoMoney,
    tallyInfoOpen,
    onToggleInfo,
  } = props

  return (
    <aside
      className={`${spreadShell.sceneCell} ${styles.deskCell}`}
      aria-label="Live available money tally"
      data-side-column=""
    >
      <Lightroom scene="table" scrim="portrait" playLight wasTable />
      <div className={styles.tallyBoard} data-scene-table="">
        <div className={`${styles.receiptCard} surface-receipt`} {...helpAttr('enter-assets')}>
          <div className={styles.receiptInner}>
            <div className={styles.receiptHead}>
              <span className={styles.receiptDate}>
                Available on {asOfValid ? shortDate(asOf) : shortDate(todayLocal())}
              </span>
              <button type="button" className={styles.receiptWhy} aria-expanded={tallyInfoOpen} onClick={onToggleInfo}>
                How is this added up?
              </button>
            </div>
            <p className={`${styles.receiptFigure} ${usableFlash}`} data-usable-figure="">
              {usableFigure}
            </p>
            <p className={styles.receiptSub}>
              {hasNoMoney ? 'Start with the money you can spend today.' : tally.costs}
            </p>
            {showCard && draft.card.choice !== 'noCard' && draft.cardAccess !== 'available' ? (
              <p className={styles.receiptExclusion}>
                {draft.cardAccess === 'unavailable'
                  ? 'Release card not included — unavailable funds aren’t counted in usable money.'
                  : 'Release card not included yet — choose Available once you confirm you can use it.'}
              </p>
            ) : null}
            {tallyInfoOpen ? (
              <>
                <dl className={styles.receiptBreakdown}>
                  <div>
                    <dt>Cash</dt>
                    <dd>{tally.cash}</dd>
                  </div>
                  <div>
                    <dt>Release card</dt>
                    <dd>{tally.cardAccess === null ? tally.card : `${tally.card} (${tally.cardAccess})`}</dd>
                  </div>
                  {tally.bank.map((account) => (
                    <div key={account.label}>
                      <dt>{account.label}</dt>
                      <dd>{account.value}</dd>
                    </div>
                  ))}
                </dl>
                {tally.legend.map((line) => (
                  <p key={line} className={styles.receiptNote}>
                    {line}
                  </p>
                ))}
              </>
            ) : null}
          </div>
        </div>
      </div>
      <div className={styles.pencilLayer} aria-hidden="true">
        <GuideArt name="pencil" className={styles.pencilArt} />
      </div>
    </aside>
  )
}
