// src/features/resume/continue.tsx
// The Continue my work screen: encrypted-device handoff, return-code reader, numbered sheet entry, and rebuilt figures.
import type { ReactElement } from 'react'
import { canContinue } from '../../app/can-continue'
import { useContinueDraft } from '../../app/memory'
import { ScreenHeading } from '../../app/screen-heading'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { useGuideChrome } from '../../design/layout/guide-chrome'
import controls from '../../design/primitives/controls.module.css'
import { errorSummaryClass } from '../../design/primitives/field-error'
import enter from '../../design/primitives/surface.module.css'
import { CodePanel } from './code-panel'
import { codeWords } from './code-words'
import { ContinueFormSections } from './continue-sections'
import { continueWords } from './continue-words'
import continueStyles from './continue.module.css'
import { ResultView } from './result'
import { useContinueForm } from './use-continue-form'

function Blocked(): ReactElement {
  const navigate = useNavigate()
  const chrome = useGuideChrome()
  return (
    <div className={continueStyles.measure}>
      <ScreenHeading>{continueWords.heading}</ScreenHeading>
      <p>{continueWords.blocked}</p>
      <button type="button" className={controls.plain} onClick={chrome.openSaveOptions}>
        Open an encrypted plan from this device
      </button>
      <button type="button" className={controls.plain} onClick={() => navigate('clear')}>
        {continueWords.clearWork}
      </button>
      <button type="button" className={controls.plain} onClick={() => navigate('start')}>
        {continueWords.backToStart}
      </button>
    </div>
  )
}

function ContinueForm(): ReactElement {
  const navigate = useNavigate()
  const chrome = useGuideChrome()
  const form = useContinueForm()

  if (form.shown !== null) {
    const base = form.shown.replay.result.ok ? form.shown.replay.result.session : null
    return (
      <div className={continueStyles.measure}>
        <ScreenHeading>{continueWords.heading}</ScreenHeading>
        <ResultView
          session={form.session}
          rebuilt={base ?? form.session}
          plan={form.shown.plan}
          countedOn={form.shown.values.countedOn}
          questions={form.shown.questions}
          answers={form.shown.answers}
          onAnswer={form.answer}
          heading={form.shown.fromCode ? codeWords.resultHeading : continueWords.resultHeading}
          prompt={form.shown.fromCode ? codeWords.prompt : continueWords.prompt}
          note={form.shown.fromCode && form.shown.fictional !== null ? codeWords.fictional : undefined}
        />
        <output className={enter.summary}>{form.summary}</output>
        <button type="button" className={controls.primary} onClick={() => navigate('picture')}>
          {continueWords.showPicture}
        </button>
        <button type="button" className={controls.plain} onClick={form.resetShown}>
          {form.shown.fromCode ? codeWords.another : continueWords.change}
        </button>
      </div>
    )
  }

  return (
    <>
      <ScreenHeading>{continueWords.heading}</ScreenHeading>
      <section aria-labelledby="continue-device-heading" className={enter.section}>
        <h2 id="continue-device-heading" className={enter.sectionHeading}>
          Open a plan saved on this device
        </h2>
        <p>
          If you chose to save an encrypted copy in this browser on your own device, you can look for it and unlock it
          with your passphrase. Nothing is checked until you ask.
        </p>
        <button type="button" className={controls.plain} onClick={chrome.openSaveOptions}>
          Open from this device
        </button>
      </section>
      <CodePanel
        grid={form.codeGrid}
        analysis={form.analysis}
        message={form.codeProblem}
        onCellChange={form.updateCell}
        onCellPaste={form.pasteCell}
        onAdvance={form.advanceCell}
        onBack={form.backCell}
        onAddLine={form.appendLine}
        onRead={form.readTheCode}
        onClear={form.clearCode}
        onSuggest={form.useSuggestion}
        onScanned={form.scanned}
      />
      <div className={continueStyles.measure}>
        <p>{continueWords.intro1}</p>
        <p>{continueWords.intro2}</p>
        <p>{continueWords.intro3}</p>
        <ContinueFormSections form={form} />
        <output className={`${enter.summary} ${errorSummaryClass}`}>{form.summary}</output>
        <button type="button" className={controls.primary} onClick={form.press}>
          {continueWords.rebuild}
        </button>
        <button type="button" className={controls.plain} onClick={() => navigate('start')}>
          {continueWords.backToStart}
        </button>
      </div>
    </>
  )
}

export function ContinueScreen(): ReactElement {
  const { session } = useSession()
  const holder = useContinueDraft()
  return canContinue(session, holder.read()) ? <ContinueForm /> : <Blocked />
}
