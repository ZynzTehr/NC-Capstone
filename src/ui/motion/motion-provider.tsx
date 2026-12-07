// src/ui/motion/motion-provider.tsx
// The motion level for the whole page (ticket 62). It holds the person's choice in memory only (a reload puts it back to
// Automatic), reads the device's reduce-motion setting live, and puts the level on the page's root element as
// `data-motion`, which every motion rule in the stylesheets is written under. It reads no `navigator` and stores nothing.
import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from 'react'
import { allowsHeavy, chooseLevel, type Inputs, type MotionChoice, type MotionLevel, type Reason } from './motion-level'
import { readReduce, watchReduce } from './reduce-setting'

/** What a screen or a feature may know about motion, and no raw hint. A feature that wants to fetch a moving picture reads
 *  `heavyAllowed` and nothing else. The landing page reads `level`. */
export type MotionValue = {
  level: MotionLevel
  reason: Reason
  choice: MotionChoice
  setChoice: (choice: MotionChoice) => void
  reduceOn: boolean
  heavyAllowed: boolean
}

const MotionContext = createContext<MotionValue | null>(null)

/** The motion level in force, the person's choice and the setter. Throws outside the provider, like the shell's hooks. */
export function useMotionLevel(): MotionValue {
  const value = useContext(MotionContext)
  if (value === null) throw new Error('MotionProvider is missing')
  return value
}

/** Stage 1 reads only the device's setting. The hints a browser may add are null until a later stage reads them. */
const noHints = { saveData: null, effectiveType: null, memoryGb: null, cores: null, probeMs: null } as const

/** Jumps every running animation of the page to its end. A change of level calls this, so a screen already in view is
 *  not faded or inked in a second time by the new level's rules. A running animation is left at its end state. */
function finishAnimations(): void {
  for (const animation of document.getAnimations()) {
    try {
      animation.finish()
    } catch {
      // An animation with no end cannot be finished, and there is nothing to replay in it.
    }
  }
}

export function MotionProvider(props: { children: ReactNode }): ReactElement {
  const [choice, setChoice] = useState<MotionChoice>('auto')
  const reduce = useSyncExternalStore(watchReduce, readReduce)
  const value = useMemo<MotionValue>(() => {
    const inputs: Inputs = { reduce, choice, ...noHints }
    const { level, reason } = chooseLevel(inputs)
    return { level, reason, choice, setChoice, reduceOn: reduce, heavyAllowed: allowsHeavy(level, inputs) }
  }, [reduce, choice])
  const { level } = value
  const applied = useRef<MotionLevel | null>(null)
  useLayoutEffect(() => {
    document.documentElement.dataset['motion'] = level
    if (applied.current !== null && applied.current !== level) finishAnimations()
    applied.current = level
  }, [level])
  return <MotionContext value={value}>{props.children}</MotionContext>
}
