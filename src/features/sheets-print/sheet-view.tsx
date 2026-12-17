// src/features/sheets-print/sheet-view.tsx
// The only code that draws a sheet, on screen and on paper.
import { useLayoutEffect, useRef, type ReactElement, type ReactNode, type RefObject } from 'react'
import { name } from '../../../app.config'
import { footerText } from '../../design/primitives/footer-text'
import { grow } from '../../design/primitives/motion/play'
import { ProjectedAmount } from '../../design/primitives/projected-amount'
import { QrSquare } from '../../design/primitives/qr-square'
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
import { SheetCalendarTable } from './sheet-calendar'
import code from './sheet-code.module.css'
import styles from './sheet-view.module.css'
import compact from './sheet-compact.module.css'

function unreachable(value: never): never {
  throw new Error(`unhandled sheet value: ${describeUnhandled(value)}`)
}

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
  return (
    <section tabIndex={0} aria-label={props.label} className={kept.join(' ')}>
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
        <div className={styles.fields} data-sheet-fields="">
          {block.heading === null ? null : <h3 className={styles.blockHeading}>{block.heading}</h3>}
          {block.rows.map((row, index) => (
            <div
              key={`${index}-${row.label}`}
              data-sheet-row=""
              data-sheet-field=""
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
          <SheetCalendarTable block={block} renderCell={(cell) => <CellView cell={cell} />} />
        </Scroller>
      )
    case 'writeIn':
      return (
        <div className={styles.writeIn} data-sheet-write-in="">
          <p className={styles.writeInLabel}>{block.label}</p>
          {Array.from({ length: block.lines }, (_, index) => (
            <div key={index} data-sheet-row="" data-sheet-ruled="" className={styles.ruled} />
          ))}
        </div>
      )
    case 'checklist':
      return (
        <ul className={styles.checklist}>
          {block.items.map((item, index) => (
            <li key={`${index}-${item}`} data-sheet-row="" className={styles.item}>
              <span className={styles.box} data-sheet-box="" />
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
          <ol className={code.codeLines} data-sheet-code="">
            {block.lines.map((words, index) => (
              <li key={index} data-sheet-row="" className={`${styles.row} ${code.codeLine}`}>
                <span className={code.codeNumber}>{index + 1}</span>
                {words.map((word, place) => (
                  <span key={place} className={code.codeWord}>
                    {word}{' '}
                  </span>
                ))}
              </li>
            ))}
          </ol>
          <div data-sheet-row="" className={code.codeSquare}>
            <QrSquare text={block.square} caption={RESUME_SQUARE_CAPTION} />
          </div>
        </>
      )
    default:
      return unreachable(block)
  }
}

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
      className={`${styles.section} ${section.boxed ? styles.boxed : ''} ${section.id === 'resumeCode' ? code.codeSection : ''} ${breaksBetweenRows(section.id, props.kind) || (!props.filled && section.id === 'returnBlock') ? styles.breaks : ''}`}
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
  const settled = useRef(false)
  useLayoutEffect(() => {
    settled.current = true
  }, [])
  return (
    <div
      className={`${styles.sheet} ${sheet.kind === 'creditRoute' ? compact.route : ''} ${sheet.kind === 'hardshipRequest' ? compact.hardship : ''}`}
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
                {footerText(sheet.footer)}
              </div>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
