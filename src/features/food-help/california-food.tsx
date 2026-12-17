// src/features/food-help/california-food.tsx
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import {
  chipChose,
  chipZip,
  chipZipChose,
  chooseAnotherPlace,
  countyChoices,
  countyView,
  printFoodChecklist,
  route,
  severalGroupName,
  severalHeading,
  severalLine,
  unknownHeading,
  unknownLine,
  zipTableSource,
  type OfficialLink,
} from '../../content/index'
import { GuideIcon } from '../../design/layout/guide-icons'
import { GuideSpread } from '../../design/layout/guide-spread'
import spread from '../../design/layout/guide-spread.module.css'
import controls from '../../design/primitives/controls.module.css'
import { SourceIndex } from '../../design/primitives/source-index'
import surface from '../../design/primitives/surface.module.css'
import { WorksheetOffer } from './worksheet-offer'
import { useMemory } from '../../app/memory'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { recordWords } from '../../design/primitives/forms/record-words'
import styles from './california-food.module.css'
import { CountyCard, StateNotice } from './county-card'
import { FoodNow } from './food-now'
import { ZipForm } from './zip-form'
import {
  askAnother,
  chooseAmong,
  chooseFromList,
  pressShow,
  startSearch,
  statusLine,
  typeZip,
  type Shown,
} from './zip-search'

function onceEach(links: OfficialLink[]): OfficialLink[] {
  const seen = new Set<string>()
  return links.filter((link) => {
    if (seen.has(link.url)) return false
    seen.add(link.url)
    return true
  })
}

function chipOf(shown: Extract<Shown, { kind: 'card' }>): string | null {
  switch (shown.how) {
    case 'zip':
      return chipZip.replaceAll('{zip}', shown.zip)
    case 'list':
      return chipChose
    case 'choice':
      return chipZipChose.replaceAll('{zip}', shown.zip)
    default:
      return null
  }
}

export function CaliforniaFood(): ReactElement {
  const navigate = useNavigate()
  const county = useMemory().subject.county
  const [today] = useState(todayLocal)
  const [search, setSearch] = useState(() => startSearch(county))
  const state = route('california', today)
  const choices = useMemo(() => countyChoices(), [])
  const resultRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLButtonElement>(null)
  const zipRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (search.focus.target === 'result') resultRef.current?.querySelector<HTMLElement>('h2')?.focus()
    if (search.focus.target === 'list') listRef.current?.focus()
    if (search.focus.target === 'zip') zipRef.current?.focus()
  }, [search.focus])

  if (state === null) throw new Error('the statewide record is missing')
  const nameOf = (id: string): string => choices.find((choice) => choice.id === id)?.name ?? id
  const { shown } = search
  const view = shown.kind === 'card' ? countyView(shown.county, today) : null
  const showingCard = shown.kind === 'card' && view !== null

  return (
    <GuideSpread
      scene="market"
      layout="sceneLeft"
      chapter={{ topic: 'food', label: 'California · CalFresh', head: 'Start food', accent: 'assistance.' }}
    >
      <div className={spread.subBar}>
        <button type="button" className={spread.backLink} onClick={() => navigate('routes')}>
          <GuideIcon name="prev" size={16} />
          <span>{chooseAnotherPlace}</span>
        </button>
      </div>
      {'intro' in state ? <p className={styles.purpose}>{state.intro[0]}</p> : null}
      <ZipForm
        zip={search.zip}
        error={search.error}
        list={search.list}
        choices={choices}
        listRef={(node) => {
          listRef.current = node
        }}
        zipRef={zipRef}
        onType={(text) => setSearch((current) => typeZip(current, text))}
        onShow={() => setSearch((current) => pressShow(current))}
        onList={(id) => setSearch((current) => chooseFromList(current, id))}
      />
      <output className={styles.visuallyHidden}>{statusLine(shown, nameOf)}</output>
      <div ref={resultRef} className={styles.result}>
        {shown.kind === 'several' ? (
          <div className={`${surface.inkCard} ${styles.noticeCard} screen-only`}>
            <fieldset className={styles.notice}>
              <legend className={styles.legend}>
                <h2 tabIndex={-1}>{severalHeading}</h2>
              </legend>
              <p>{severalLine.replaceAll('{zip}', shown.zip)}</p>
              <fieldset className={styles.noticeButtons}>
                <legend className={styles.visuallyHidden}>{severalGroupName}</legend>
                {shown.counties.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={controls.choice}
                    onClick={() => setSearch((current) => chooseAmong(current, id))}
                  >
                    {nameOf(id)}
                  </button>
                ))}
              </fieldset>
            </fieldset>
          </div>
        ) : null}
        {shown.kind === 'unknown' ? (
          <div className={`${surface.inkCard} ${styles.noticeCard} screen-only`}>
            <h2 tabIndex={-1}>{unknownHeading.replaceAll('{zip}', shown.zip)}</h2>
            <p>{unknownLine}</p>
          </div>
        ) : null}
        {shown.kind === 'card' && view !== null ? (
          <CountyCard
            name={nameOf(shown.county)}
            county={view}
            state={state}
            chip={chipOf(shown)}
            onAnother={() => setSearch((current) => askAnother(current))}
            onPrint={() => navigate('sheet', { sheet: { kind: 'routeCard', ref: shown.county } })}
          />
        ) : null}
      </div>
      {'foodNow' in state ? (
        <>
          <WorksheetOffer />
          <FoodNow foodNow={state.foodNow} />
        </>
      ) : (
        <>
          {showingCard ? null : <StateNotice state={state} level={2} />}
          <WorksheetOffer />
        </>
      )}
      <div className={styles.extras}>
        {'foodNow' in state ? (
          <button
            type="button"
            className={controls.plain}
            onClick={() => navigate('sheet', { sheet: { kind: 'foodNowChecklist', ref: 'california' } })}
          >
            {printFoodChecklist}
          </button>
        ) : null}
        <button type="button" className={controls.plain} onClick={() => navigate('record')}>
          {recordWords.title}
        </button>
      </div>
      <SourceIndex
        links={onceEach([...(view === null ? [] : view.sourceIndex), ...state.sourceIndex, zipTableSource.link])}
      />
    </GuideSpread>
  )
}
