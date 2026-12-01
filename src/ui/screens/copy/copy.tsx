// src/ui/screens/copy/copy.tsx
import { useState, type ReactElement } from 'react'
import { toPlainText } from '../../../packages/sheets/index'
import controls from '../../parts/controls.module.css'
import { useMemory } from '../../shell/memory'
import { useSession } from '../../shell/session-store'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import { buildSheet } from '../preview/build-sheet'
import styles from './copy.module.css'

export function Copy(): ReactElement {
  const navigate = useNavigate()
  const subject = useMemory().subject.sheet
  const { session } = useSession()
  const [text] = useState(() => toPlainText(buildSheet(subject, session, true)))
  return (
    <>
      <div className="screen-only">
        <ScreenHeading>Copy by hand</ScreenHeading>
        <p>Copy these lines onto paper. The rest of the sheet can be copied from its preview.</p>
      </div>
      <pre className={styles.text}>{text}</pre>
      <div className="screen-only">
        <button type="button" className={controls.plain} onClick={() => navigate('sheet')}>
          Back to the sheet
        </button>
      </div>
    </>
  )
}
