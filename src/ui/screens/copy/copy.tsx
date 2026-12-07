// src/ui/screens/copy/copy.tsx
import { useState, type ReactElement } from 'react'
import { toCopyText } from '../../../packages/sheets/index'
import controls from '../../parts/controls.module.css'
import { useMemory } from '../../shell/memory'
import { useSession } from '../../shell/session-store'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import { buildSheet } from '../preview/build-sheet'
import styles from './copy.module.css'

/** The copied text with each dollar figure in a span that never breaks, so no figure splits across two lines. The
 *  words of the text are unchanged. */
function Lines(props: { text: string }): ReactElement {
  const parts = props.text.split(/([−-]?\$[\d,]+(?:\.\d+)?)/)
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <span key={`${index}-${part}`} className={styles.figure}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  )
}

export function Copy(): ReactElement {
  const navigate = useNavigate()
  const subject = useMemory().subject.sheet
  const { session } = useSession()
  const [copy] = useState(() => {
    const sheet = buildSheet(subject, session, true)
    return { text: toCopyText(sheet), fictional: sheet.fictional }
  })
  return (
    <>
      <div className="screen-only">
        <ScreenHeading>Copy by hand</ScreenHeading>
        <p>Copy these lines onto paper. The rest of the sheet can be copied from its preview.</p>
      </div>
      {copy.fictional ? (
        // The header group repeats on every printed page, so each page of copied example values says so.
        <table role="presentation" className={styles.wrapper}>
          <thead className={styles.fictionalHead}>
            <tr>
              <td>FICTIONAL</td>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <pre className={styles.text}>
                  <Lines text={copy.text} />
                </pre>
              </td>
            </tr>
          </tbody>
        </table>
      ) : (
        <pre className={styles.text}>
          <Lines text={copy.text} />
        </pre>
      )}
      <div className="screen-only">
        <button
          type="button"
          className={controls.plain}
          onClick={() => navigate(subject !== null && subject.kind === 'weekSheet' ? 'week-sheet' : 'sheet')}
        >
          Back to the sheet
        </button>
      </div>
    </>
  )
}
