// src/ui/screens/start/where-to-start-dialog.tsx
// Third-build "Where should I start?" guided entry chooser modal (frame 02-start).
import type { MouseEvent as ReactMouseEvent, ReactElement } from 'react'
import { GuideDialog } from '../../guide/guide-dialog'
import modal from '../../guide/guide-dialog.module.css'
import { GuideIcon } from '../../guide/guide-icons'
import type { ScreenId } from '../../shell/screen-ids'
import styles from './start.module.css'

type Choice = { title: string; subtitle: string; to: ScreenId }

export function WhereToStartDialog(props: {
  open: boolean
  planReady: boolean
  canGuide: boolean
  onClose: () => void
  onNavigate: (to: ScreenId) => void
  onOpenHumanHelp: (event: ReactMouseEvent<HTMLElement>) => void
}): ReactElement {
  const { open, planReady, canGuide, onClose, onNavigate, onOpenHumanHelp } = props
  const choices: Choice[] = [
    { title: 'I need food today', subtitle: 'Find a pantry or a number to call.', to: 'routes' },
    { title: 'I have a card from release', subtitle: 'Check the balance and fees first.', to: 'card-guide' },
    {
      title: 'I need to make my money last',
      subtitle: 'Start with the money you can spend today.',
      to: planReady ? 'picture' : 'enter',
    },
    {
      title: 'I can’t make my card payment',
      subtitle: 'Get ready to call your credit card company.',
      to: 'card-bill',
    },
    { title: 'Someone may have used my name', subtitle: 'See who to contact first.', to: 'credit' },
  ]

  return (
    <GuideDialog open={open} title="Where should I start?" titleId="where-start-title" onClose={onClose}>
      <div className={`${modal.stack} ${styles.whereStack}`}>
        <p className={modal.copy}>Take one step now. You can come back for the rest.</p>
        <div className={modal.rows}>
          {choices.map((choice) => (
            <button
              key={choice.title}
              type="button"
              className={`${modal.row} ${styles.whereRow}`}
              onClick={() => {
                onClose()
                onNavigate(choice.to)
              }}
            >
              <span>
                <strong>{choice.title}</strong>
                <small>{choice.subtitle}</small>
              </span>
              <GuideIcon name="next" size={18} />
            </button>
          ))}
        </div>
        <div className={styles.whereFooter}>
          <button
            type="button"
            className={`${modal.supportBtn} ${styles.whereSupport}`}
            onClick={(event) => {
              onClose()
              onOpenHumanHelp(event)
            }}
          >
            <GuideIcon name="heartHand" size={26} />
            <span>
              You’re not alone. <span className={modal.findHelp}>Find help</span>
            </span>
            <GuideIcon name="next" size={17} />
          </button>
          {canGuide ? (
            <button
              type="button"
              className={`${modal.linkBtn} ${styles.whereGuided}`}
              onClick={() => {
                onClose()
                onNavigate('guided')
              }}
            >
              Walk through step by step
            </button>
          ) : null}
        </div>
      </div>
    </GuideDialog>
  )
}
