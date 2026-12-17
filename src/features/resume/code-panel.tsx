// src/features/resume/code-panel.tsx
// The "Use my code" part of Continue my work: a 6-box-per-line word grid (one numbered box per word, with "Add another line"
// for codes longer than 6 words and auto-expansion once Line 1 checks), a live count, one chip for each line, and the one
// message for the first thing wrong. The words are never put anywhere but this grid: not in an address, a title, storage or
// the history. A message holds numbers and code words only, so a word the person typed is never echoed in one.
import { useState, type ClipboardEvent, type KeyboardEvent, type ReactElement } from 'react'
import { MAX_RESUME_LINES, type Chip, type TypedWord } from '../../domain'
import controls from '../../design/primitives/controls.module.css'
import { errorSummaryClass } from '../../design/primitives/field-error'
import surface from '../../design/primitives/surface.module.css'
import { helpAttr } from '../../design/primitives/targets'
import { slotId, visibleSlotsForRow, type CodeGrid, type GridAnalysis } from './code-grid'
import { codePanelMarks, MAX_CODE_TEXT } from './code-panel-marks'
import { codeWords } from './code-words'
import { ScanPanel } from './scan-panel'
import styles from './code-panel.module.css'

export const CODE_ID = 'code-words'
export const CODE_ERROR_ID = `${CODE_ID}-error`
const HINT_ID = `${CODE_ID}-hint`
const COUNT_ID = `${CODE_ID}-count`

function chipText(chip: Chip): string {
  switch (chip.state) {
    case 'matches':
      return codeWords.chipMatches(chip.line)
    case 'check':
      return codeWords.chipCheck(chip.line)
    case 'short':
      return codeWords.chipShort(chip.line, chip.have, chip.need)
    default:
      return codeWords.chipOpen(chip.line)
  }
}

function Word(props: { word: TypedWord; near: readonly string[] | null }): ReactElement {
  const { word, near } = props
  return (
    <li className={word.listed ? styles.word : `${styles.word} ${styles.unlisted}`}>
      <span className={styles.typed}>{word.text}</span>
      {word.listed ? null : (
        <>
          {' '}
          <strong>{codeWords.notAWord}</strong>
          {near !== null && near.length === 0 ? <span className={styles.none}>{codeWords.noneClose}</span> : null}
        </>
      )}
    </li>
  )
}

function ChipView(props: {
  chip: Chip
  words: readonly TypedWord[]
  nearOf: (word: TypedWord) => readonly string[] | null
}): ReactElement {
  const { chip, words } = props
  const own = words.filter((word) => word.line === chip.line)
  return (
    <li className={`${styles.chip} ${styles[chip.state]}`} data-chip-state={chip.state}>
      <strong className={styles.chipText}>{chipText(chip)}</strong>
      <ul className={styles.chipWords}>
        {own.map((word) => (
          <Word key={word.start} word={word} near={props.nearOf(word)} />
        ))}
      </ul>
    </li>
  )
}

export function CodePanel(props: {
  grid: CodeGrid
  analysis: GridAnalysis
  /** The one message for what was wrong when Read my code was pressed, or null. */
  message: string | null
  onCellChange: (row: number, col: number, value: string) => void
  onCellPaste: (row: number, col: number, pasted: string) => boolean
  onAdvance: (row: number, col: number) => void
  onBack: (row: number, col: number) => void
  onAddLine: () => void
  onRead: () => void
  onClear: () => void
  onSuggest: (word: TypedWord, replacement: string) => void
  /** The words of a square the camera read, which is a code of this site. */
  onScanned: (words: string[]) => void
}): ReactElement {
  const { grid, analysis, message } = props
  const { outcome, words, chips, expected } = analysis
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const marks = outcome.kind === 'unlisted' ? outcome.marks : []
  const { nearByStart, suggestions } = codePanelMarks(words, marks)
  const nearOf = (word: TypedWord): readonly string[] | null => nearByStart.get(word.start) ?? null
  const unlistedSlots = new Set(words.filter((word) => !word.listed).map((word) => `${word.line}-${word.place}`))
  const chipStateByLine = new Map(chips.map((chip) => [chip.line, chip.state]))
  const describedBy = `${HINT_ID} ${COUNT_ID}${message === null ? '' : ` ${CODE_ERROR_ID}`}`
  const canAddLine = grid.rows.length < MAX_RESUME_LINES

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>, row: number, col: number, value: string): void => {
    if (event.key === ' ') {
      event.preventDefault()
      if (value.trim() !== '') props.onAdvance(row, col)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const atExpectedEnd = expected !== null && row === expected.lines - 1 && col === expected.lastWords - 1
      if (atExpectedEnd && value.trim() !== '') {
        props.onRead()
      } else if (value.trim() !== '') {
        props.onAdvance(row, col)
      }
      return
    }
    if (event.key === 'Backspace' && value === '') {
      event.preventDefault()
      props.onBack(row, col)
    }
  }

  const onPaste = (event: ClipboardEvent<HTMLInputElement>, row: number, col: number): void => {
    const pasted = event.clipboardData.getData('text')
    if (props.onCellPaste(row, col, pasted)) event.preventDefault()
  }

  return (
    <section aria-labelledby="continue-code" className={surface.section} data-code-part="">
      <h2 id="continue-code" className={surface.sectionHeading}>
        {codeWords.heading}
      </h2>
      <p>{codeWords.intro}</p>
      <fieldset id={CODE_ID} className={styles.field} {...helpAttr('continue-code')}>
        <legend className={styles.label}>{codeWords.label}</legend>
        <p id={HINT_ID} className={styles.hint}>
          {codeWords.hint}
        </p>
        <ol className={styles.grid} data-code-grid="">
          {grid.rows.map((cells, rowIndex) => {
            const line = rowIndex + 1
            const slotCount = visibleSlotsForRow(grid, rowIndex, expected)
            const lineState = chipStateByLine.get(line)
            return (
              <li key={line} className={styles.gridLine} data-code-row={line}>
                <span
                  className={
                    lineState === 'matches' ? `${styles.gridLineLabel} ${styles.gridLineMatches}` : styles.gridLineLabel
                  }
                >
                  {codeWords.lineHeading(line)}
                </span>
                <div className={styles.slots}>
                  {cells.slice(0, slotCount).map((value, colIndex) => {
                    const place = colIndex + 1
                    const id = slotId(line, place)
                    const isUnlisted = unlistedSlots.has(`${line}-${place}`) && (focusedId !== id || message !== null)
                    const inputClass = isUnlisted ? `${styles.slotInput} ${styles.slotUnlisted}` : styles.slotInput
                    return (
                      <div key={place} className={styles.slot}>
                        <label htmlFor={id} className={styles.slotLabel}>
                          <span className={styles.srOnly}>{codeWords.slotPrefix(line)}</span>
                          {place}
                        </label>
                        <input
                          id={id}
                          type="text"
                          maxLength={MAX_CODE_TEXT}
                          className={inputClass}
                          value={value}
                          autoComplete="off"
                          autoCapitalize="off"
                          autoCorrect="off"
                          spellCheck={false}
                          aria-invalid={isUnlisted || message !== null ? true : undefined}
                          aria-describedby={describedBy}
                          onFocus={() => setFocusedId(id)}
                          onBlur={() => setFocusedId((current) => (current === id ? null : current))}
                          onChange={(event) => props.onCellChange(rowIndex, colIndex, event.target.value)}
                          onKeyDown={(event) => onKeyDown(event, rowIndex, colIndex, value)}
                          onPaste={(event) => onPaste(event, rowIndex, colIndex)}
                        />
                      </div>
                    )
                  })}
                </div>
              </li>
            )
          })}
        </ol>
        {canAddLine ? (
          <div className={styles.addRow}>
            <button type="button" className={controls.plain} onClick={props.onAddLine}>
              {codeWords.addLine}
            </button>
          </div>
        ) : null}
        <p id={COUNT_ID} className={styles.count}>
          {codeWords.count(words.length)}
        </p>
        {message === null ? null : (
          <p id={CODE_ERROR_ID} tabIndex={-1} className={`${styles.message} ${errorSummaryClass}`}>
            {message}
          </p>
        )}
      </fieldset>
      {chips.length === 0 ? null : (
        <ul className={styles.chips} data-code-chips="">
          {chips.map((chip) => (
            <ChipView key={chip.line} chip={chip} words={words} nearOf={nearOf} />
          ))}
        </ul>
      )}
      {suggestions.length === 0 ? null : (
        <fieldset className={styles.suggest}>
          <legend className={styles.legend}>{codeWords.didYouMean}</legend>
          <div className={styles.suggestions}>
            {suggestions.flatMap(({ word, near }) =>
              near.map((candidate) => (
                <button
                  key={`${word.start}-${candidate}`}
                  type="button"
                  className={styles.suggestion}
                  aria-label={codeWords.suggestion(candidate, word.line, word.place)}
                  onClick={() => props.onSuggest(word, candidate)}
                >
                  {candidate}
                </button>
              )),
            )}
          </div>
        </fieldset>
      )}
      <div className={styles.buttons}>
        <button type="button" className={controls.primary} onClick={props.onRead}>
          {codeWords.read}
        </button>
        <button type="button" className={controls.plain} onClick={props.onClear}>
          {codeWords.clear}
        </button>
      </div>
      <ScanPanel onCode={props.onScanned} />
    </section>
  )
}
