// src/features/credit/credit-tabs.tsx
// Tab views for Unfamiliar debt, Identity theft, Freeze or fraud alert, and Child support.
import type { ReactElement } from 'react'
import { name } from '../../../app.config'
import type { CreditRouteView, OfficialLink } from '../../content/index'
import { somewhereElse } from '../../content/records/somewhere-else'
import { GuideArt } from '../../design/layout/guide-art'
import { GuideIcon } from '../../design/layout/guide-icons'
import spread from '../../design/layout/guide-spread.module.css'
import { ExternalLink } from '../../design/primitives/external-link'
import { SourceIndex } from '../../design/primitives/source-index'
import styles from './credit.module.css'

const ID_CHECKS = [
  'Call the company’s fraud department using a number you looked up yourself.',
  'Place a free 1-year fraud alert or credit freeze with the three credit bureaus.',
  'Build your recovery plan at IdentityTheft.gov and save or print a copy.',
  'Write down the date, who you spoke with, and any confirmation number.',
] as const

const SUPPORT_CHECKS: readonly { title: string; detail: string }[] = [
  { title: 'Request a payment history', detail: 'Ask for dates, amounts and how each payment was applied.' },
  {
    title: 'Compare your records',
    detail: 'Match the agency’s entries with receipts and the date on your report.',
  },
  { title: 'Ask about differences', detail: 'Find out how to request a correction and when to check back.' },
]

function linkById(routeView: CreditRouteView | null, id: string): OfficialLink | null {
  if (routeView === null) return null
  return routeView.sourceIndex.find((link) => link.id === id) ?? null
}

function UnavailableNotice(props: { routeView: CreditRouteView | null; onOpen?: () => void }): ReactElement {
  const { routeView, onOpen } = props
  if (routeView === null) return <p className={spread.warning}>This route is not available right now.</p>
  const stale = 'warning' in routeView
  return (
    <>
      <p className={spread.warning}>{stale ? routeView.warning : 'notice' in routeView ? routeView.notice : ''}</p>
      {stale && onOpen !== undefined ? (
        <div className={spread.actions}>
          <button type="button" className={spread.outline} onClick={onOpen}>
            <span>See official route sources</span>
            <GuideIcon name="next" size={16} />
          </button>
        </div>
      ) : null}
      <SourceIndex links={routeView.sourceIndex} />
    </>
  )
}

function SupportCompareFolder(props: {
  folderMotionClass: string
  checks: readonly boolean[]
  onToggle: (idx: number) => void
}): ReactElement {
  const { folderMotionClass, checks, onToggle } = props
  return (
    <section key="folder-support" className={folderMotionClass} aria-labelledby="support-compare-heading">
      <GuideArt name="clip" className={styles.folderClip} />
      <h2 id="support-compare-heading" className={spread.slipHead}>
        Compare the records
      </h2>
      {SUPPORT_CHECKS.map((item, idx) => {
        const on = checks[idx] === true
        return (
          <label key={item.title} className={spread.checkRow}>
            <input type="checkbox" className={spread.srCheck} checked={on} onChange={() => onToggle(idx)} />
            <span className={on ? `${spread.checkBox} ${spread.checkBoxOn}` : spread.checkBox} aria-hidden="true">
              {on ? <GuideIcon name="check" size={14} /> : null}
            </span>
            <span className={styles.folderCheckBody}>
              <strong className={on ? styles.checkDone : undefined}>{item.title}</strong>
              <span className={styles.folderCheckDetail}>{item.detail}</span>
            </span>
          </label>
        )
      })}
      <blockquote className={spread.quoteBox}>
        Can you help me match the balance on my credit report to your records?
      </blockquote>
    </section>
  )
}

export function DebtTab(props: {
  routeView: CreditRouteView | null
  chatMotionClass: string | undefined
  onOpenRoute: (route: string, step?: number) => void
}): ReactElement {
  const { routeView, chatMotionClass, onOpenRoute } = props
  if (routeView === null || !('steps' in routeView)) {
    return <UnavailableNotice routeView={routeView} onOpen={() => onOpenRoute('credit-debt', 1)} />
  }
  const timeLimitLink = linkById(routeView, 'cfpb-time-limit')
  return (
    <>
      <p key="lead-debt" className={styles.lead}>
        An unfamiliar debt is not always identity theft and not always a mistake. Find out what it is before you reply
        or pay.
      </p>
      <section key="card-debt" className={chatMotionClass} aria-labelledby="debt-distinguish-heading">
        <h2 id="debt-distinguish-heading" className={spread.slipHead}>
          Mistake, old debt, or identity theft?
        </h2>
        <p>
          A collector may be contacting you about an older balance, a mix-up with someone else’s file, or an account
          opened without your permission.
        </p>
        <p className={styles.caution}>
          The CFPB notes that making a partial payment on an old debt, or saying it is yours, may restart the legal time
          limit in some states. Check the details first.
        </p>
      </section>
      <div className={spread.actions}>
        <button type="button" className={spread.primary} onClick={() => onOpenRoute('credit-debt', 1)}>
          <span>See step-by-step debt guide</span>
          <GuideIcon name="next" size={18} />
        </button>
        {timeLimitLink === null ? null : (
          <ExternalLink link={timeLimitLink} text="Read CFPB guidance on old debts" variant="plain" />
        )}
      </div>
      <SourceIndex links={routeView.sourceIndex} />
    </>
  )
}

export function IdentityTab(props: {
  routeView: CreditRouteView | null
  chatMotionClass: string | undefined
  folderMotionClass: string
  idChecks: readonly boolean[]
  supportChecks: readonly boolean[]
  onToggleId: (idx: number) => void
  onToggleSupport: (idx: number) => void
  onOpenRoute: (route: string, step?: number) => void
}): ReactElement {
  const {
    routeView,
    chatMotionClass,
    folderMotionClass,
    idChecks,
    supportChecks,
    onToggleId,
    onToggleSupport,
    onOpenRoute,
  } = props
  if (routeView === null || !('steps' in routeView)) {
    return <UnavailableNotice routeView={routeView} onOpen={() => onOpenRoute('credit-identity', 1)} />
  }
  const idTheftLink = linkById(routeView, 'identitytheft-gov')
  return (
    <>
      <p key="lead-identity" className={styles.lead}>
        If someone used your information, contact the business and make a recovery plan.
      </p>
      <section key="card-identity" className={chatMotionClass} aria-labelledby="id-theft-example-heading">
        <p className={styles.chatSender}>Example text · Unknown sender</p>
        <blockquote className={styles.chatBubble}>“New card opened in your name. Tap here to cancel.”</blockquote>
        <h2 id="id-theft-example-heading" className={styles.sceneHead}>
          Didn’t open a card?
        </h2>
        <p className={styles.sceneBody}>
          Don’t tap the link or reply. Look up the company’s number yourself. Ask for the fraud department.
        </p>
      </section>
      {idTheftLink === null ? null : (
        <div className={styles.ctaWrap}>
          <ExternalLink link={idTheftLink} text="Make a recovery plan" variant="primary" />
        </div>
      )}
      <p className={styles.infoSmall}>
        IdentityTheft.gov opens in a new tab.
        <br />
        Or report identity theft by phone{' '}
        <span className={styles.phoneLine}>
          <GuideIcon name="phone" size={16} />
          <span>877-438-4338</span>
        </span>
      </p>
      <p className={styles.infoSmall}>Keep your report private. {name} won’t ask for your Social Security number.</p>
      <SupportCompareFolder folderMotionClass={folderMotionClass} checks={supportChecks} onToggle={onToggleSupport} />
      <section key="folder-identity" className={folderMotionClass} aria-labelledby="id-next-steps-heading">
        <GuideArt name="clip" className={styles.folderClip} />
        <h2 id="id-next-steps-heading" className={spread.slipHead}>
          What to do next
        </h2>
        {ID_CHECKS.map((item, idx) => {
          const on = idChecks[idx] === true
          return (
            <label key={item} className={spread.checkRow}>
              <input type="checkbox" className={spread.srCheck} checked={on} onChange={() => onToggleId(idx)} />
              <span className={on ? `${spread.checkBox} ${spread.checkBoxOn}` : spread.checkBox} aria-hidden="true">
                {on ? <GuideIcon name="check" size={14} /> : null}
              </span>
              <span className={on ? styles.checkDone : undefined}>{item}</span>
            </label>
          )
        })}
      </section>
      <div className={spread.actions}>
        <button type="button" className={spread.outline} onClick={() => onOpenRoute('credit-identity', 1)}>
          <span>See all identity theft steps</span>
          <GuideIcon name="next" size={16} />
        </button>
      </div>
      <SourceIndex links={routeView.sourceIndex} />
    </>
  )
}

export function ProtectTab(props: {
  routeView: CreditRouteView | null
  chatMotionClass: string | undefined
  onOpenRoute: (route: string, step?: number) => void
}): ReactElement {
  const { routeView, chatMotionClass, onOpenRoute } = props
  if (routeView === null || !('steps' in routeView)) {
    return <UnavailableNotice routeView={routeView} onOpen={() => onOpenRoute('credit-protect', 1)} />
  }
  const freezeLink = linkById(routeView, 'ftc-freezes-alerts')
  return (
    <>
      <p key="lead-protect" className={styles.lead}>
        You can protect your credit file for free. A freeze and a fraud alert work differently.
      </p>
      <section key="card-protect" className={chatMotionClass} aria-labelledby="freeze-compare-heading">
        <h2 id="freeze-compare-heading" className={spread.slipHead}>
          Free freeze vs. fraud alert
        </h2>
        <p>
          <strong>Credit freeze:</strong> Stops new creditors from seeing your credit file until you lift it. Free to
          place or lift with all three bureaus.
        </p>
        <p>
          <strong>Fraud alert:</strong> Keeps your file open, but tells creditors to take extra steps to confirm your
          identity. An initial alert lasts one year and is free.
        </p>
      </section>
      <div className={spread.actions}>
        {freezeLink === null ? null : (
          <ExternalLink link={freezeLink} text="Read FTC freeze &amp; alert guide" variant="primary" />
        )}
        <button type="button" className={spread.outline} onClick={() => onOpenRoute('credit-protect', 1)}>
          <span>See all protection steps</span>
          <GuideIcon name="next" size={16} />
        </button>
      </div>
      <SourceIndex links={routeView.sourceIndex} />
    </>
  )
}

export function SupportTab(props: {
  routeView: CreditRouteView | null
  chatMotionClass: string | undefined
  folderMotionClass: string
  supportChecks: readonly boolean[]
  onToggleSupport: (idx: number) => void
  onOpenRoute: (route: string, step?: number) => void
}): ReactElement {
  const { routeView, chatMotionClass, folderMotionClass, supportChecks, onToggleSupport, onOpenRoute } = props
  if (routeView === null || !('steps' in routeView)) {
    return <UnavailableNotice routeView={routeView} onOpen={() => onOpenRoute('credit-support', 1)} />
  }
  const caSupportLink = linkById(routeView, 'ca-child-support')
  const disputeLink = linkById(routeView, 'cfpb-dispute')
  const stateDirLink = somewhereElse.links[0]
  return (
    <>
      <p key="lead-support" className={styles.lead}>
        If a child support amount looks wrong, compare the agency’s payment history with your receipts.
      </p>
      <section key="card-support" className={chatMotionClass} aria-labelledby="support-example-heading">
        <p className={styles.sceneLabel}>Example · Child support</p>
        <div className={styles.compareGrid}>
          <div className={styles.slipLeft}>
            <p className={styles.slipTitle}>Your receipt</p>
            <p className={styles.slipDate}>May 3</p>
            <p className={styles.slipLine}>
              Paid <span className={styles.slipAmt}>$80</span>
            </p>
          </div>
          <div className={styles.slipRight}>
            <p className={styles.slipTitle}>Agency record</p>
            <p className={styles.slipDate}>May 3</p>
            <p className={styles.slipLine}>
              Listed <span className={styles.slipAmt}>$50</span>
            </p>
          </div>
        </div>
        <h2 id="support-example-heading" className={styles.sceneHead}>
          The amounts differ by $30.
        </h2>
        <p className={styles.sceneBody}>Ask how the $80 was applied. There may be another entry. Keep your receipt.</p>
      </section>
      {caSupportLink === null ? null : (
        <div className={styles.ctaWrap}>
          <ExternalLink link={caSupportLink} text="Find my state agency" variant="primary" />
        </div>
      )}
      <p className={styles.infoSmall}>Opens another site in a new tab.</p>
      {disputeLink === null ? null : (
        <div className={styles.disputeWrap}>
          <ExternalLink
            link={disputeLink}
            text="How to ask for a correction (file a dispute)"
            variant="plain"
            compact
          />
        </div>
      )}
      <p className={styles.infoSmall}>Keep your report private. {name} won’t ask for your Social Security number.</p>
      <SupportCompareFolder folderMotionClass={folderMotionClass} checks={supportChecks} onToggle={onToggleSupport} />
      {stateDirLink === undefined ? null : (
        <div className={styles.disputeWrap}>
          <ExternalLink
            link={stateDirLink}
            text="Outside California? Find my state agency directory"
            variant="plain"
            compact
          />
        </div>
      )}
      <div className={spread.actions}>
        <button type="button" className={spread.outline} onClick={() => onOpenRoute('credit-support', 1)}>
          <span>See all child support steps</span>
          <GuideIcon name="next" size={16} />
        </button>
      </div>
      <SourceIndex links={routeView.sourceIndex} />
    </>
  )
}
