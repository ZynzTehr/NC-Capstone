// src/features/sheets-print/sheet-view.tsx
// The only code that draws a sheet, on screen and on paper.
import { useLayoutEffect, useRef, type ReactElement, type ReactNode, type RefObject } from 'react'
import { name } from '../../../app.config'
import {
  describeUnhandled,
  RESUME_SQUARE_CAPTION,
  type Block,
  type Cell,
  type LineValue,
  type NumberedLine,
  type SheetKind,
  type SheetModel,
  type SheetSection,
} from '../../sheets/index'
import { grow } from '../../design/primitives/motion/play'
import { footerText } from '../../design/primitives/footer-text'
import { DaggerFigure, ProjectedAmount } from '../../design/primitives/projected-amount'
import { QrSquare } from '../../design/primitives/qr-square'
import styles from './sheet-view.module.css'

/** A kind this file does not draw is a compile error here, and an error at run time. */
function unreachable(value: never): never {
  throw new Error(`unhandled sheet value: ${describeUnhandled(value)}`)
}

/** A negative amount in a line of words keeps its sign and its figure on one line, at 320 wide with large text too. */
function keepAmounts(text: string): ReactNode[] {
  return text.split(/([−-]\$[\d,.]+)/).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} className={styles.noBreak}>
        {part}
      </span>
    ) : (
      part
    ),
  )
}

function CellView(props: { cell: Cell }): ReactElement {
  const { cell } = props
  switch (cell.kind) {
    case 'text':
      return <span>{keepAmounts(cell.text)}</span>
    case 'money':
      return <ProjectedAmount money={{ figure: cell.figure, lines: cell.lines }} />
    case 'tag':
      return <strong className={styles.tag}>{`[${cell.word}]`}</strong>
    case 'blank':
      return (
        <span className={styles.blank} data-sheet-blank="">
          <span className={styles.hidden}>blank</span>
        </span>
      )
    default:
      return unreachable(cell)
  }
}

/** A tag such as 'Family contribution −$60' keeps its amount whole on one line. */
function TagText(props: { tag: string }): ReactElement {
  const at = props.tag.lastIndexOf(' ')
  const amount = at < 0 ? '' : props.tag.slice(at + 1)
  if (!/^[−-]\$[\d,.]+$/.test(amount)) return <>{props.tag}</>
  return (
    <>
      {props.tag.slice(0, at + 1)}
      <span className={styles.noBreak}>{amount}</span>
    </>
  )
}

function ValueView(props: { value: LineValue }): ReactElement {
  const { value } = props
  return value.label === null ? (
    <div className={styles.valueSolo}>
      <CellView cell={value.cell} />
    </div>
  ) : (
    <div className={styles.valuePair}>
      <span>{value.label}</span>
      <CellView cell={value.cell} />
    </div>
  )
}

function Scroller(props: { label: string; joined?: boolean; whole?: boolean; children: ReactElement }): ReactElement {
  const kept = [styles.scroller, props.joined === true ? styles.joined : '', props.whole === true ? styles.whole : '']
  const classes = kept.join(' ')
  return (
    <section tabIndex={0} aria-label={props.label} className={classes}>
      {props.children}
    </section>
  )
}

function NumberedRow(props: { line: NumberedLine; newValuesColumn: boolean }): ReactElement {
  const { line } = props
  return (
    <tr data-sheet-row="" className={styles.row}>
      <td className={styles.lineNumber}>{line.number}</td>
      <td>
        <strong>{line.label}</strong>
        {line.hint === null ? null : <span className={styles.hint}>{line.hint}</span>}
      </td>
      <td className={styles.values}>
        {line.values.map((value, index) => (
          <ValueView key={index} value={value} />
        ))}
      </td>
      {props.newValuesColumn ? (
        <td>
          <CellView cell={{ kind: 'blank' }} />
        </td>
      ) : null}
    </tr>
  )
}

function BlockView(props: { block: Block; heading: string; filled: boolean }): ReactElement {
  const { block } = props
  switch (block.kind) {
    case 'paragraph':
      return <p className={styles.paragraph}>{block.text}</p>
    case 'fields':
      return (
        <div className={styles.fields}>
          {block.heading === null ? null : <h3 className={styles.blockHeading}>{block.heading}</h3>}
          {block.rows.map((row, index) => (
            <div
              key={`${index}-${row.label}`}
              data-sheet-row=""
              className={`${styles.row} ${styles.field} ${row.cell.kind === 'blank' ? styles.fieldBlank : ''}`}
            >
              <div>
                <strong>{row.label}</strong>
                {row.hint === null ? null : <span className={styles.hint}>{row.hint}</span>}
              </div>
              <div>
                <CellView cell={row.cell} />
              </div>
            </div>
          ))}
        </div>
      )
    case 'numbered':
      return (
        <Scroller label={`${props.heading}, the lines to copy`} joined={props.filled}>
          <table className={styles.table}>
            <thead className={styles.head}>
              <tr>
                <th scope="col">Line</th>
                <th scope="col">What to write</th>
                <th scope="col">Value</th>
                {block.newValuesColumn ? <th scope="col">New value</th> : null}
              </tr>
            </thead>
            <tbody>
              {block.lines.map((line, index) => (
                <NumberedRow key={`${index}-${line.number}`} line={line} newValuesColumn={block.newValuesColumn} />
              ))}
            </tbody>
          </table>
        </Scroller>
      )
    case 'table':
      return (
        <Scroller label={block.caption}>
          <table className={styles.table}>
            <caption className={styles.caption}>{block.caption}</caption>
            <thead className={styles.head}>
              <tr>
                {block.columns.map((column, index) => (
                  <th key={`${index}-${column}`} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex} data-sheet-row="" className={styles.row}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex}>
                      <CellView cell={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Scroller>
      )
    case 'calendar':
      return (
        <Scroller label={block.caption} whole>
          <table className={styles.calTable}>
            <caption className={styles.caption}>
              {block.caption}
              {block.legend.map((line) => (
                <span key={line} className={styles.calLegend} data-legend="">
                  {line}
                </span>
              ))}
            </caption>
            <thead className={styles.head}>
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
                <tr key={weekIndex} data-sheet-row="" className={styles.calRow}>
                  {week.map((day, dayIndex) => {
                    const short =
                      day.figure !== null && day.figure.kind === 'money' && day.figure.figure.startsWith('−')
                    const first = day.tags.includes('First short day')
                    return (
                      <td
                        key={dayIndex}
                        data-cell-short={short ? '' : undefined}
                        className={`${styles.calCell} ${short ? styles.calShort : ''} ${first ? styles.calFirst : ''}`}
                      >
                        {day.date === null ? null : <span className={styles.calDate}>{day.date}</span>}
                        {day.oneOff.length === 0 ? null : (
                          <span className={styles.calOneOff} data-cal-one-off="">
                            {day.oneOff.map((tag) => (
                              <span key={tag} className={styles.calTag}>
                                <TagText tag={tag} />
                              </span>
                            ))}
                          </span>
                        )}
                        {day.figure === null ? null : day.figure.kind === 'money' ? (
                          <DaggerFigure money={{ figure: day.figure.figure, lines: day.figure.lines }} />
                        ) : (
                          <CellView cell={day.figure} />
                        )}
                        {day.tags.map((tag) => (
                          <span key={tag} className={styles.calTag}>
                            <TagText tag={tag} />
                          </span>
                        ))}
                        {day.actualLine ? (
                          <span className={styles.calActual}>
                            Actual:
                            <span className={styles.calLine} data-sheet-blank="" />
                          </span>
                        ) : null}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Scroller>
      )
    case 'writeIn':
      return (
        <div className={styles.writeIn}>
          <p className={styles.writeInLabel}>{block.label}</p>
          {Array.from({ length: block.lines }, (_, index) => (
            <div key={index} data-sheet-row="" className={styles.ruled} />
          ))}
        </div>
      )
    case 'checklist':
      return (
        <ul className={styles.checklist}>
          {block.items.map((item, index) => (
            <li key={`${index}-${item}`} data-sheet-row="" className={styles.item}>
              <span className={styles.box} />
              {item}
            </li>
          ))}
        </ul>
      )
    case 'source':
      return (
        <p className={styles.paragraph}>
          <strong>{block.label}</strong>
          <span className={styles.hint}>{block.url}</span>
        </p>
      )
    case 'code':
      return (
        <>
          <ol className={styles.codeLines} data-sheet-code="">
            {block.lines.map((words, index) => (
              <li key={index} data-sheet-row="" className={`${styles.row} ${styles.codeLine}`}>
                <span className={styles.codeNumber}>{index + 1}</span>
                {words.map((word, place) => (
                  <span key={place} className={styles.codeWord}>
                    {word}{' '}
                  </span>
                ))}
              </li>
            ))}
          </ol>
          {/* The same code as a square, after the words and never split from its caption (stage D, R19). */}
          <div data-sheet-row="" className={styles.codeSquare}>
            <QrSquare text={block.square} caption={RESUME_SQUARE_CAPTION} />
          </div>
        </>
      )
    default:
      return unreachable(block)
  }
}

/** The sections that may break between rows: the calendar/costs section, the credit unsure table, the ways of a food route card
 *  (not the static assistance worksheet's ways section, which stays whole), the two guide sections and each card example section. */
function breaksBetweenRows(id: string, kind: SheetKind): boolean {
  return (
    id === 'costs' ||
    id === 'unsure' ||
    (id === 'ways' && kind === 'routeCard') ||
    id === 'balanceReturnQuestions' ||
    id === 'bankingQuestions' ||
    id.startsWith('example-')
  )
}

/** The blocks of the ways to apply, one run for each way: a name on its own, then its lines, its caution and its source. A way is
 *  kept on one page when it fits one. */
function wayGroups(blocks: Block[]): Block[][] {
  const groups: Block[][] = []
  for (const block of blocks) {
    const opensWay = block.kind === 'fields' && block.heading !== null && block.rows.length === 0
    const last = groups.at(-1)
    if (opensWay || last === undefined) groups.push([block])
    else last.push(block)
  }
  return groups
}

function SectionView(props: {
  section: SheetSection
  kind: SheetKind
  filled: boolean
  settled: RefObject<boolean>
}): ReactElement {
  const { section } = props
  const headingId = `sheet-${section.id}`
  const box = useRef<HTMLElement>(null)
  // A part that arrives after the sheet is on the page grows into place (ticket 62, stage 3). Its mount is after the sheet's own.
  useLayoutEffect(() => {
    if (props.settled.current && box.current !== null) void grow(box.current)
  }, [props.settled])
  const view = (block: Block, index: number): ReactElement => (
    <BlockView key={`${index}-${block.kind}`} block={block} heading={section.heading} filled={props.filled} />
  )
  return (
    <section
      ref={box}
      aria-labelledby={headingId}
      data-sheet-section=""
      className={`${styles.section} ${section.boxed ? styles.boxed : ''} ${section.id === 'resumeCode' ? styles.codeSection : ''} ${breaksBetweenRows(section.id, props.kind) || (!props.filled && section.id === 'returnBlock') ? styles.breaks : ''}`}
    >
      <h2 id={headingId} className={styles.heading}>
        {section.heading}
      </h2>
      {props.kind === 'routeCard' && section.id === 'ways'
        ? wayGroups(section.blocks).map((group, at) => (
            <div key={at} data-sheet-way="" className={styles.way}>
              {group.map(view)}
            </div>
          ))
        : section.blocks.map(view)}
    </section>
  )
}

export function SheetView(props: { sheet: SheetModel }): ReactElement {
  const { sheet } = props
  const { footer } = sheet
  // A part that is ticked on after the sheet is on the page grows into place on the paper (ticket 62, stage 3); the parts a sheet
  // arrives with do not, and taking one off is at once. The sheet's text and print are as they were.
  const settled = useRef(false)
  useLayoutEffect(() => {
    settled.current = true
  }, [])
  return (
    <div
      className={`${styles.sheet} ${sheet.kind === 'creditRoute' ? styles.route : ''} ${sheet.kind === 'hardshipRequest' ? styles.hardship : ''}`}
    >
      <div data-sheet-strip="" className={styles.strip}>
        {[name, sheet.title, ...(sheet.fictional ? ['FICTIONAL'] : [])].join(' · ')}
      </div>
      <table role="presentation" className={styles.wrapper}>
        <thead className={styles.wrapperHead}>
          <tr>
            <td aria-hidden="true" className={styles.spacerTop} />
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              {sheet.sections.map((section) => (
                <SectionView
                  key={section.id}
                  section={section}
                  kind={sheet.kind}
                  filled={sheet.kind !== 'blankWeekSheet'}
                  settled={settled}
                />
              ))}
            </td>
          </tr>
        </tbody>
        <tfoot className={styles.wrapperFoot}>
          <tr>
            <td className={styles.footerCell}>
              <div data-sheet-footer="" className={styles.footer}>
                {footerText(footer)}
              </div>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
