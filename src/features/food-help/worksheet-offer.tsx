// src/features/food-help/worksheet-offer.tsx
import type { ReactElement } from 'react'
import { assistanceWorksheet, printWorksheet, worksheetOfferHeading, worksheetOfferLine } from '../../content/index'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import controls from '../../design/primitives/controls.module.css'

export function WorksheetOffer(): ReactElement | null {
  const navigate = useNavigate()
  if (assistanceWorksheet(todayLocal()) === null) return null
  return (
    <section>
      <h2>{worksheetOfferHeading}</h2>
      <p>{worksheetOfferLine}</p>
      <button
        type="button"
        className={controls.plain}
        onClick={() => navigate('sheet', { sheet: { kind: 'assistanceWorksheet', ref: null } })}
      >
        {printWorksheet}
      </button>
    </section>
  )
}
