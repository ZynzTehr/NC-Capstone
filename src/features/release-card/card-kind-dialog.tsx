// src/features/release-card/card-kind-dialog.tsx
// "Which kind of card do I have?" comparison modal (Release, Credit, Debit, EBT).
import { useState, type ReactElement } from 'react'
import { GuideArt } from '../../design/layout/guide-art'
import { GuideDialog } from '../../design/layout/guide-dialog'
import dlg from '../../design/layout/guide-dialog.module.css'
import spread from '../../design/layout/guide-spread.module.css'
import shared from './card-guide.module.css'
import styles from './card-kind-dialog.module.css'

const CARD_KINDS: readonly {
  tab: string
  title: string
  label: string
  description: string
  question: string
  tone: 'sun' | 'jean' | 'grass' | 'cloth'
}[] = [
  {
    tab: 'Release',
    title: 'Release card',
    label: 'Your money',
    description: 'The money put on this card is yours. Check the available balance and any fees.',
    question: 'Where can I get my money without a fee?',
    tone: 'sun',
  },
  {
    tab: 'Credit',
    title: 'Credit card',
    label: 'Borrowed money',
    description: 'You pay back what you borrow. Look for the minimum payment and due date on your bill.',
    question: 'What if I can’t pay the minimum this month?',
    tone: 'jean',
  },
  {
    tab: 'Debit',
    title: 'Debit card',
    label: 'Your bank balance',
    description: 'The money comes from a bank or credit union account. Check the available amount before spending.',
    question: 'What happens if I spend more than I have?',
    tone: 'grass',
  },
  {
    tab: 'EBT',
    title: 'Benefits card',
    label: 'Benefits',
    description:
      'Look for “EBT” or the name of your benefits program. Food benefits are for eligible food. Keep them separate from cash.',
    question: 'How do I check my food and cash balances separately?',
    tone: 'cloth',
  },
]

export function CardKindDialog(props: { open: boolean; onClose: () => void; onOpenWren: () => void }): ReactElement {
  const { open, onClose, onOpenWren } = props
  const [cardKindIdx, setCardKindIdx] = useState(0)
  const activeCardKind = CARD_KINDS[cardKindIdx] ?? CARD_KINDS[0]!
  const cardKindClass =
    activeCardKind.tone === 'sun'
      ? styles.demoCardSun
      : activeCardKind.tone === 'jean'
        ? styles.demoCardJean
        : activeCardKind.tone === 'cloth'
          ? styles.demoCardCloth
          : styles.demoCardGrass

  return (
    <GuideDialog
      open={open}
      title="Which kind of card do I have?"
      titleId="card-kind-title"
      onClose={onClose}
      onOpenWren={onOpenWren}
    >
      <div className={dlg.stack}>
        <p className={dlg.copy}>
          A release card holds your money. A lower payment request is for a <strong>credit card bill</strong>.
        </p>
        <div className={styles.cardKindTabs}>
          {CARD_KINDS.map((kind, idx) => (
            <button
              key={kind.tab}
              type="button"
              aria-pressed={cardKindIdx === idx}
              className={cardKindIdx === idx ? `${styles.cardKindTab} ${styles.cardKindTabOn}` : styles.cardKindTab}
              onClick={() => setCardKindIdx(idx)}
            >
              {kind.tab}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <div key={activeCardKind.tab} className={`${styles.demoCard} ${cardKindClass}`} aria-hidden="true">
            <strong className={styles.demoCardTitle}>{activeCardKind.title}</strong>
            <GuideArt name="chip" className={styles.demoCardChip} />
            <span className={styles.demoCardNum}>•••• · •••• · •••• · ••••</span>
            <small className={styles.demoCardTag}>EXAMPLE</small>
          </div>
          <h3 className={styles.demoCardLabel}>{activeCardKind.label}</h3>
          <p className={dlg.copy}>{activeCardKind.description}</p>
          <div className={spread.kicker}>What to ask</div>
          <blockquote className={shared.askQuote}>{activeCardKind.question}</blockquote>
        </div>
        <p className={dlg.small}>
          Examples only. Compare the words on your card or paperwork. Leave your card number and PIN private.
        </p>
        <div className={dlg.actions}>
          <button type="button" className={dlg.primary} onClick={onClose}>
            Back to the guide
          </button>
        </div>
      </div>
    </GuideDialog>
  )
}
