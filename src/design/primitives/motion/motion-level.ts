// src/design/primitives/motion/motion-level.ts
// The motion level (ticket 62): Full, Light or Still, from the device's reduce-motion setting, the person's choice and the
// hints a browser may give. Pure: it reads no browser global. The raw hints never leave this folder; what the rest of
// the app sees is the level and the id of the reason.

export type MotionLevel = 'full' | 'light' | 'still'
export type MotionChoice = 'auto' | MotionLevel

/** Why the level is what it is. A fixed list, so the dialog can say which hint applied and never shows a number. */
export const REASONS = [
  'nothing',
  'device',
  'choice',
  'save-data',
  'connection',
  'memory',
  'probe-slow',
  'probe-very-slow',
] as const
export type Reason = (typeof REASONS)[number]

/** Every input of the level. A hint a browser does not give is null. `probeMs` is the median gap between frames. */
export type Inputs = {
  reduce: boolean
  choice: MotionChoice
  saveData: boolean | null
  effectiveType: string | null
  memoryGb: number | null
  cores: number | null
  probeMs: number | null
}

/** The coordinator's first guesses (ticket 62, decision 4 and Question 6): one constant each. */
const LOW_MEMORY_GB = 2
const LOW_MEMORY_WITH_CORES_GB = 4
const FEW_CORES = 2
export const SLOW_FRAME_MS = 22
const VERY_SLOW_FRAME_MS = 45
const SLOW_CONNECTIONS: readonly string[] = ['slow-2g', '2g', '3g']

const RANK: Record<MotionLevel, number> = { full: 2, light: 1, still: 0 }

/** A number a browser could really report: finite and above zero. Anything else is no signal. */
const usable = (value: number | null): value is number => value !== null && Number.isFinite(value) && value > 0

function slowConnection(inputs: Inputs): boolean {
  return inputs.effectiveType !== null && SLOW_CONNECTIONS.includes(inputs.effectiveType)
}

/** The lowest level any hint asks for, with the reason of the first hint that asked for it, in the fixed order. */
function fromHints(inputs: Inputs): { level: MotionLevel; reason: Reason } {
  if (usable(inputs.probeMs) && inputs.probeMs > VERY_SLOW_FRAME_MS)
    return { level: 'still', reason: 'probe-very-slow' }
  if (inputs.saveData === true) return { level: 'light', reason: 'save-data' }
  if (slowConnection(inputs)) return { level: 'light', reason: 'connection' }
  const memory = inputs.memoryGb
  if (usable(memory) && memory <= LOW_MEMORY_GB) return { level: 'light', reason: 'memory' }
  const cores = inputs.cores
  if (usable(cores) && cores <= FEW_CORES && usable(memory) && memory <= LOW_MEMORY_WITH_CORES_GB) {
    return { level: 'light', reason: 'memory' }
  }
  if (usable(inputs.probeMs) && inputs.probeMs > SLOW_FRAME_MS) return { level: 'light', reason: 'probe-slow' }
  return { level: 'full', reason: 'nothing' }
}

/** The level in force. The device's setting always wins; then the person's choice; then the hints; with no hint, Full. */
export function chooseLevel(inputs: Inputs): { level: MotionLevel; reason: Reason } {
  if (inputs.reduce) return { level: 'still', reason: 'device' }
  if (inputs.choice !== 'auto') return { level: inputs.choice, reason: 'choice' }
  const hinted = fromHints(inputs)
  return RANK[hinted.level] < RANK.full ? hinted : { level: 'full', reason: 'nothing' }
}

/** True only at Full, with Save-Data off and a connection that is not slow-2g, 2g or 3g. A feature that wants to fetch a
 *  moving picture reads this and nothing else. A person who chose Full on a Save-Data connection still gets false. */
export function allowsHeavy(level: MotionLevel, inputs: Inputs): boolean {
  return level === 'full' && inputs.saveData !== true && !slowConnection(inputs)
}
