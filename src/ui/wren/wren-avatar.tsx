// src/ui/wren/wren-avatar.tsx
// Wren, drawn: a small round wren with a tawny body, a cream belly, a tail cocked up, one wing that is a folded sheet of paper
// with a pencil-red fold line, and a dotted pencil-red thread off the tail that echoes the dotted line of the logo. It is original
// SVG in this file, six poses from one function, with no image file. Every colour is a class of wren.module.css that reads a
// token, so the drawing carries no inline colour. It is decorative beside text, so it is hidden from assistive technology.
import type { ReactElement } from 'react'
import styles from './wren.module.css'

export const POSES = ['rest', 'listening', 'thinking', 'pointing', 'glad', 'unsure'] as const
export type Pose = (typeof POSES)[number]

type Look = {
  tilt: number
  eye: 'dot' | 'big' | 'up' | 'happy'
  brow?: string
  wing?: 'point' | 'chin'
  dots?: true
  blush?: true
  spark?: true
}

const LOOKS: Record<Pose, Look> = {
  rest: { tilt: 0, eye: 'dot' },
  listening: { tilt: -5, eye: 'big', brow: 'M37 40 Q44 34 51 39' },
  thinking: { tilt: 5, eye: 'up', brow: 'M37 38 L51 42', wing: 'chin', dots: true },
  pointing: { tilt: -3, eye: 'dot', wing: 'point' },
  glad: { tilt: -4, eye: 'happy', blush: true, spark: true },
  unsure: { tilt: 6, eye: 'dot', brow: 'M38 43 L51 37' },
}

function Eye(props: { kind: Look['eye'] }): ReactElement {
  switch (props.kind) {
    case 'big':
      return (
        <>
          <circle className={styles.inkFill} cx="44" cy="51" r="5.4" />
          <circle className={styles.lightFill} cx="45.8" cy="49.2" r="1.8" />
        </>
      )
    case 'up':
      return (
        <>
          <circle className={styles.eyeUp} cx="44" cy="51" r="5.2" strokeWidth="2" />
          <circle className={styles.inkFill} cx="42.6" cy="48.8" r="2.8" />
        </>
      )
    case 'happy':
      return <path className={styles.line} d="M38.5 52 Q44 44.5 49.5 52" strokeWidth="3.4" />
    default:
      return (
        <>
          <circle className={styles.inkFill} cx="44" cy="51" r="4.2" />
          <circle className={styles.lightFill} cx="45.4" cy="49.6" r="1.4" />
        </>
      )
  }
}

/** The wing: a folded sheet of paper with a pencil fold line. It rests at the side, reaches out when pointing, and rises to
 *  the chin when thinking. */
function Wing(props: { kind: Look['wing'] }): ReactElement {
  if (props.kind === 'point') {
    return (
      <g className={styles.outline} strokeWidth="2.6" strokeLinejoin="round">
        <path className={styles.paper} d="M64 62 L12 42 L38 64 L66 80Z" />
        <path className={styles.fold} d="M12 42 L50 66 L38 64Z" />
        <path className={styles.pencilLine} d="M12 42 L50 66" strokeWidth="2" />
      </g>
    )
  }
  if (props.kind === 'chin') {
    return (
      <g className={styles.outline} strokeWidth="2.6" strokeLinejoin="round">
        <path className={styles.paper} d="M62 66 L50 50 L34 60 L58 84Z" />
        <path className={styles.fold} d="M50 50 L48 70 L34 60Z" />
      </g>
    )
  }
  return (
    <g className={styles.outline} strokeWidth="2.6" strokeLinejoin="round">
      <path className={styles.paper} d="M56 62 C68 56 80 56 90 60 C88 74 80 86 62 88 C54 80 52 70 56 62Z" />
      <path className={styles.fold} d="M90 60 L68 74 L62 88 C80 86 88 74 90 60Z" />
      <path className={styles.pencilLine} d="M90 60 L68 74" strokeWidth="2" />
    </g>
  )
}

/** Wren in one pose. `className` sizes it. */
export function WrenAvatar(props: { pose: Pose; className?: string }): ReactElement {
  const look = LOOKS[props.pose]
  return (
    <svg className={props.className} viewBox="0 0 120 120" aria-hidden="true" focusable="false" data-pose={props.pose}>
      <path className={styles.thread} d="M102 29 C110 22 114 14 118 8" />
      <g transform={`rotate(${look.tilt} 60 100)`}>
        <path
          className={`${styles.tail} ${styles.outline}`}
          strokeWidth="2.6"
          strokeLinejoin="round"
          d="M84 72 C98 66 106 50 101 31 C99 26 93 28 94 33 C95 46 89 54 79 58Z"
        />
        <path className={styles.mark} d="M92 50 l8 -4 M91 41 l8 -3.5" strokeWidth="2" strokeLinecap="round" />
        <path className={styles.legs} d="M52 98v10M64 98v10M48 109h9M60 109h9" strokeWidth="3" strokeLinecap="round" />
        <path
          className={`${styles.body} ${styles.outline}`}
          strokeWidth="2.8"
          strokeLinejoin="round"
          d="M29 62 C27 40 44 27 61 30 C81 33 93 51 91 73 C89 93 71 103 52 101 C38 99 30 83 29 62Z"
        />
        <path className={styles.belly} d="M34 66 C38 88 56 96 70 90 C60 86 48 80 44 70 C42 64 40 62 34 66Z" />
        <path className={styles.mark} d="M33 54 C30 56 29 60 30 64" strokeWidth="2" />
        <path
          className={`${styles.beak} ${styles.outline}`}
          strokeWidth="2.4"
          strokeLinejoin="round"
          d="M31 55 L14 58.5 L31 63Z"
        />
        {look.blush === true ? <ellipse className={styles.blush} cx="50" cy="63" rx="5.5" ry="3.4" /> : null}
        {look.brow === undefined ? null : <path className={styles.line} d={look.brow} strokeWidth="2.6" />}
        <Eye kind={look.eye} />
        <Wing kind={look.wing} />
      </g>
      {look.dots === true ? (
        <g className={styles.inkFill}>
          <circle cx="30" cy="22" r="2.2" />
          <circle cx="38" cy="16" r="2.6" />
          <circle cx="48" cy="12" r="3" />
        </g>
      ) : null}
      {look.spark === true ? (
        <path
          className={`${styles.beak} ${styles.outline}`}
          strokeWidth="1.6"
          strokeLinejoin="round"
          d="M20 26 l2.4 6.2 6.2 2.4 -6.2 2.4 -2.4 6.2 -2.4 -6.2 -6.2 -2.4 6.2 -2.4z"
        />
      ) : null}
    </svg>
  )
}
