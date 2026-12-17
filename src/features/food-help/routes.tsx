// src/features/food-help/routes.tsx
// Third-build Food & Financial Help chapter (frames 21-food, 22-benefits).
// Leads with immediate food today and human help even without a spending plan; keeps all reviewed routes accessible.
import { useState, type ReactElement } from 'react'
import { chooserIntro, foodFinderLink, hardshipTemplate, routes } from '../../content/index'
import { somewhereElse } from '../../content/records/somewhere-else'
import { useGuideChrome } from '../../design/layout/guide-chrome'
import { GuideIcon } from '../../design/layout/guide-icons'
import { GuideSpread } from '../../design/layout/guide-spread'
import spread from '../../design/layout/guide-spread.module.css'
import { ExternalLink } from '../../design/primitives/external-link'
import { WorksheetOffer } from './worksheet-offer'
import { useWrenHolder } from '../../app/memory'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { helpAttr } from '../../design/primitives/targets'
import { FoodBenefitsDialog } from './food-benefits-dialog'
import styles from './routes.module.css'

type HelpTab = 'today' | 'benefits' | 'bills'

const emergencyFoodLink = somewhereElse.links[1]
const stateDirectoryLink = somewhereElse.links[0]

export function Routes(): ReactElement {
  const navigate = useNavigate()
  const chrome = useGuideChrome()
  const wrenHolder = useWrenHolder()
  const [today] = useState(todayLocal)
  const [tab, setTab] = useState<HelpTab>('today')
  const [tabChanged, setTabChanged] = useState(false)
  const [checkOpen, setCheckOpen] = useState(false)

  const chooseTab = (next: HelpTab): void => {
    if (next === tab) return
    setTab(next)
    setTabChanged(true)
  }
  const cardMotionClass = tabChanged
    ? `${styles.foodCard} ${styles.foodCardTurn}`
    : `${styles.foodCard} ${styles.foodCardPlace}`

  const choices = routes(today)
  const hasCalifornia = choices.some((c) => c.id === 'california')
  const hardship = hardshipTemplate(today)
  const billHelpLink = hardship !== null && 'cardLink' in hardship ? hardship.cardLink : null

  return (
    <GuideSpread
      scene="market"
      layout="sceneLeft"
      chapter={{ topic: 'food', label: 'Food & financial help', head: 'Help with', accent: 'essentials.' }}
      after={
        <FoodBenefitsDialog
          open={checkOpen}
          onClose={() => setCheckOpen(false)}
          onOpenWren={() => wrenHolder.setOpen(true)}
          onOpenCounty={() => navigate('food', { place: 'california', county: null })}
        />
      }
    >
      <div className={spread.subBar}>
        <button type="button" className={spread.backLink} onClick={() => navigate('start')}>
          <GuideIcon name="prev" size={16} />
          <span>All topics</span>
        </button>
      </div>

      <div className={styles.foodTabs} role="tablist" aria-label="Help topics">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'today'}
          className={tab === 'today' ? `${styles.foodTab} ${styles.foodTabActive}` : styles.foodTab}
          onClick={() => chooseTab('today')}
        >
          Food today
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'benefits'}
          className={tab === 'benefits' ? `${styles.foodTab} ${styles.foodTabActive}` : styles.foodTab}
          onClick={() => chooseTab('benefits')}
        >
          Food benefits
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bills'}
          className={tab === 'bills' ? `${styles.foodTab} ${styles.foodTabActive}` : styles.foodTab}
          onClick={() => chooseTab('bills')}
        >
          Bill help
        </button>
      </div>

      {tab === 'today' ? (
        <section key="today" className={cardMotionClass} aria-labelledby="food-today-heading">
          <h2 id="food-today-heading" className={styles.cardHead}>
            Where to get food today
          </h2>
          <p className={styles.cardLede}>
            Dial or text{' '}
            <span className={styles.phoneNum}>
              <GuideIcon name="phone" size={16} />
              <span>211</span>
            </span>{' '}
            if available in your area. Or look up a nearby food bank online — no budget or sign-up needed.
          </p>
          <div className={styles.ctaWrap}>
            <ExternalLink
              link={foodFinderLink()}
              text="Find my food bank"
              variant="primary"
              hasSourceIndex={false}
              compact
            />
          </div>

          <details className={styles.cardFold}>
            <summary>
              <span>No phone or ride?</span>
              <GuideIcon name="caret" size={18} />
            </summary>
            <div className={spread.foldBody}>
              <p>
                Ask a public library desk, community center, shelter, or reentry staff member to call 211 or check local
                pantry hours with you. Ask whether a pantry has walk-up hours or mobile distribution near a bus line.
              </p>
            </div>
          </details>

          <p className={styles.askKicker}>Call before you travel</p>
          <blockquote className={styles.callQuote}>
            Where can I pick up food today? What time should I come, and what should I bring?
          </blockquote>

          <details className={styles.cardFold}>
            <summary {...helpAttr('routes-places')}>
              <span>{hasCalifornia ? 'In California? Search by ZIP or county' : 'Choose your state or area'}</span>
              <GuideIcon name="caret" size={18} />
            </summary>
            <div className={spread.foldBody}>
              <p>{chooserIntro}</p>
              <div className={spread.pillTabs}>
                {choices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    className={spread.outline}
                    onClick={() => navigate('food', { place: choice.id, county: null })}
                  >
                    {choice.program === null ? choice.place : `${choice.place} · ${choice.program}`}
                    <GuideIcon name="next" size={16} />
                  </button>
                ))}
              </div>
              <p className={spread.muted}>
                Your ZIP or county choice stays in this tab and is never shared automatically.
              </p>
            </div>
          </details>

          {emergencyFoodLink === undefined ? null : (
            <div className={styles.moreLinkWrap}>
              <ExternalLink
                link={emergencyFoodLink}
                text="More ways to get emergency food"
                variant="plain"
                hasSourceIndex={false}
                compact
              />
            </div>
          )}
        </section>
      ) : null}

      {tab === 'benefits' ? (
        <section key="benefits" className={cardMotionClass} aria-labelledby="food-benefits-heading">
          <h2 id="food-benefits-heading" className={styles.cardHead}>
            {hasCalifornia ? 'Monthly food benefits (SNAP / CalFresh)' : 'Monthly food benefits (SNAP)'}
          </h2>
          <p className={styles.cardLede}>
            Food benefits help pay for groceries each month. Only the county or state agency decides who gets benefits
            and how fast help starts — applying is free.
          </p>
          <div className={spread.pillTabs}>
            <button type="button" className={spread.primary} onClick={() => setCheckOpen(true)}>
              <span>Check food help</span>
              <GuideIcon name="next" size={18} />
            </button>
            {hasCalifornia ? (
              <button
                type="button"
                className={spread.outline}
                onClick={() => navigate('food', { place: 'california', county: null })}
              >
                <span>California county lookup</span>
              </button>
            ) : null}
          </div>
          {stateDirectoryLink === undefined ? null : (
            <div>
              <ExternalLink
                link={stateDirectoryLink}
                text={hasCalifornia ? 'Outside California? Find my state’s program' : 'Find my state’s program'}
                variant="plain"
                hasSourceIndex={false}
                compact
              />
            </div>
          )}

          <details className={styles.cardFold}>
            <summary>
              <span>What proof you may be asked for</span>
              <GuideIcon name="caret" size={18} />
            </summary>
            <div className={spread.foldBody}>
              <ul>
                <li>Identity (an ID, release paperwork, or another document the county accepts)</li>
                <li>Where you are staying (or let the county know if you do not have a fixed address)</li>
                <li>Recent pay stubs or income details, if you have income</li>
                <li>Rent and utility amounts, if you pay them</li>
              </ul>
              <p>
                <strong>Missing papers?</strong> You can still start an application. Tell the worker what you do not
                have yet and ask what backup proof they accept. Never upload documents on this site.
              </p>
            </div>
          </details>

          <div {...helpAttr('routes-places')}>
            <WorksheetOffer />
          </div>
        </section>
      ) : null}

      {tab === 'bills' ? (
        <section key="bills" className={cardMotionClass} aria-labelledby="bill-help-heading">
          <h2 id="bill-help-heading" className={styles.cardHead}>
            Help with bills and talking with someone
          </h2>
          <p className={styles.cardLede}>
            If a credit card bill, utility, or rent payment will run short, reach out early. You can prepare a credit
            card call script here or contact local human help.
          </p>
          <div className={spread.pillTabs} {...helpAttr('routes-places')}>
            <button type="button" className={spread.primary} onClick={() => navigate('card-bill')}>
              <span>Lower my credit card payment</span>
              <GuideIcon name="next" size={18} />
            </button>
            <button type="button" className={spread.outline} onClick={chrome.openHumanHelp}>
              <GuideIcon name="heartHand" size={18} />
              <span>You’re not alone (211 &amp; people)</span>
            </button>
          </div>
          {billHelpLink === null ? null : (
            <div>
              <ExternalLink
                link={billHelpLink}
                text="CFPB: What to do if you can’t pay a bill"
                variant="plain"
                hasSourceIndex={false}
                compact
              />
            </div>
          )}
          <p>
            <button type="button" className={spread.linkBtn} onClick={() => navigate('record')}>
              Record a call or outside action
            </button>
          </p>
        </section>
      ) : null}

      <div className={spread.actions}>
        <button type="button" className={spread.linkBtn} onClick={chrome.openHumanHelp}>
          <GuideIcon name="heartHand" size={18} />
          <span>People who can help (211)</span>
        </button>
        {hasCalifornia ? (
          <button
            type="button"
            className={spread.linkBtn}
            onClick={() => navigate('food', { place: 'california', county: null })}
          >
            California county steps
          </button>
        ) : null}
      </div>
    </GuideSpread>
  )
}
