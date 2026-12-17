// src/features/sheets-print/sheet-calendar.tsx
// Printable and on-screen monthly calendar table block for SheetView.
import type { ReactElement } from 'react'
import { DaggerFigure } from '../../design/primitives/projected-amount'
import type { Block, Cell } from '../../sheets/index'
import cal from './sheet-calendar.module.css'

type CalendarBlock = Extract<Block, { kind: 'calendar' }>

function TagText(props: { tag: string }): ReactElement {
  const at = props.tag.lastIndexOf(' ')
  const amount = at < 0 ? '' : props.tag.slice(at + 1)
  if (!/^[−-]\$[\d,.]+$/.test(amount)) return <>{props.tag}</>
  return (
    <>
      {props.tag.slice(0, at + 1)}
      <span className={cal.noBreak}>{amount}</span>
    </>
  )
}

export function SheetCalendarTable(props: {
  block: CalendarBlock
  renderCell: (cell: Cell) => ReactElement
}): ReactElement {
  const { block, renderCell } = props
  return (
    <table className={cal.calTable}>
      <caption className={cal.caption}>
        {block.caption}
        {block.legend.map((line) => (
          <span key={line} className={cal.calLegend} data-legend="">
            {line}
          </span>
        ))}
      </caption>
      <thead className={cal.head}>
        <tr>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <th key={day} scope="col">
              {day}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {block.weeks.map((week, weekIndex) => (
          <tr key={weekIndex} data-sheet-row="" className={cal.calRow}>
            {week.map((day, dayIndex) => {
              const short = day.figure !== null && day.figure.kind === 'money' && day.figure.figure.startsWith('−')
              const first = day.tags.includes('First short day')
              return (
                <td
                  key={dayIndex}
                  data-cell-short={short ? '' : undefined}
                  className={`${cal.calCell} ${short ? cal.calShort : ''} ${first ? cal.calFirst : ''}`}
                >
                  {day.date === null ? null : <span className={cal.calDate}>{day.date}</span>}
                  {day.oneOff.length === 0 ? null : (
                    <span className={cal.calOneOff} data-cal-one-off="">
                      {day.oneOff.map((tag) => (
                        <span key={tag} className={cal.calTag}>
                          <TagText tag={tag} />
                        </span>
                      ))}
                    </span>
                  )}
                  {day.figure === null ? null : day.figure.kind === 'money' ? (
                    <DaggerFigure money={{ figure: day.figure.figure, lines: day.figure.lines }} />
                  ) : (
                    renderCell(day.figure)
                  )}
                  {day.tags.map((tag) => (
                    <span key={tag} className={cal.calTag}>
                      <TagText tag={tag} />
                    </span>
                  ))}
                  {day.actualLine ? (
                    <span className={cal.calActual}>
                      Actual:
                      <span className={cal.calLine} data-sheet-blank="" />
                    </span>
                  ) : null}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
