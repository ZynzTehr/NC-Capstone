// src/ui/parts/worksheet-offer.tsx
import type { ReactElement } from 'react'
import {
  assistanceWorksheet,
  printWorksheet,
  worksheetOfferHeading,
  worksheetOfferLine,
} from '../../packages/content/index'
import { useNavigate } from '../shell/shell'
import { todayLocal } from '../shell/today'
import controls from './controls.module.css'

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
