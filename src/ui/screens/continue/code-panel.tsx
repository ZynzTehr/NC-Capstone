// src/ui/screens/continue/code-panel.tsx
// The "Use my code" part of Continue my work (ticket 60, stage B): a box for the words, a live count, one chip for each line, and
// the one message for the first thing wrong. The words are never put anywhere but this box: not in an address, a title, storage or
// the history. A message holds numbers and code words only, so a word the person typed is never echoed in one.
import type { ReactElement } from 'react'
import { WORDS_PER_LINE, type Analysis, type Chip, type TypedWord } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { errorSummaryClass } from '../../parts/field-error'
import surface from '../../parts/surface.module.css'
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
  const own = words.slice((chip.line - 1) * WORDS_PER_LINE, chip.line * WORDS_PER_LINE)
  return (
    <li className={`${styles.chip} ${styles[chip.state]}`} data-chip-state={chip.state}>
      <strong className={styles.chipText}>{chipText(chip)}</strong>
      <ul className={styles.chipWords}>
        {own.map((word, at) => (
          <Word key={at} word={word} near={props.nearOf(word)} />
        ))}
      </ul>
    </li>
  )
}

export function CodePanel(props: {
  text: string
  analysis: Analysis
  /** The one message for what was wrong when Read my code was pressed, or null. */
  message: string | null
  onChange: (text: string) => void
  onRead: () => void
  onClear: () => void
  onSuggest: (word: TypedWord, replacement: string) => void
  /** The words of a square the camera read, which is a code of this site. */
  onScanned: (words: string[]) => void
}): ReactElement {
  const { text, analysis, message } = props
  const { outcome, words, chips } = analysis
  const marks = outcome.kind === 'unlisted' ? outcome.marks : []
  const nearOf = (word: TypedWord): readonly string[] | null =>
    marks.find((mark) => mark.start === word.start)?.near ?? null
  const suggestions = marks.flatMap((mark) => {
    const word = words.find((entry) => entry.start === mark.start)
    return word === undefined || mark.near === null || mark.near.length === 0 ? [] : [{ word, near: mark.near }]
  })
  return (
    <section aria-labelledby="continue-code" className={surface.section} data-code-part="">
      <h2 id="continue-code" className={surface.sectionHeading}>
        {codeWords.heading}
      </h2>
      <p>{codeWords.intro}</p>
      <div className={styles.field}>
        <label htmlFor={CODE_ID} className={styles.label}>
          {codeWords.label}
        </label>
        <p id={HINT_ID} className={styles.hint}>
          {codeWords.hint}
        </p>
        <textarea
          id={CODE_ID}
          rows={6}
          className={styles.box}
          value={text}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={message === null ? undefined : true}
          aria-describedby={`${HINT_ID} ${COUNT_ID}${message === null ? '' : ` ${CODE_ERROR_ID}`}`}
          onChange={(event) => props.onChange(event.target.value)}
        />
        <p id={COUNT_ID} className={styles.count}>
          {codeWords.count(words.length)}
        </p>
        {message === null ? null : (
          <p id={CODE_ERROR_ID} tabIndex={-1} className={`${styles.message} ${errorSummaryClass}`}>
            {message}
          </p>
        )}
      </div>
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
