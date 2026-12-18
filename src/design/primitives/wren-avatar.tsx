// src/design/primitives/wren-avatar.tsx
// Illustrated Wren: barred tail, warm crown and chest, bright eye, and folded-notebook wing with a pencil-red fold line.
// Original SVG in this file, six poses from one function, no image file, no inline colours or attributes.
import type { ReactElement } from 'react'
import styles from './wren-trigger.module.css'

export const POSES = ['rest', 'listening', 'thinking', 'pointing', 'glad', 'unsure'] as const
export type Pose = (typeof POSES)[number]

type Look = {
  tilt: number
  wingShift?: 'think'
  dots?: true
  spark?: true
}

const LOOKS: Record<Pose, Look> = {
  rest: { tilt: 0 },
  listening: { tilt: -9 },
  thinking: { tilt: 9, wingShift: 'think', dots: true },
  pointing: { tilt: -15 },
  glad: { tilt: 6, spark: true },
  unsure: { tilt: 9 },
}

const WING_TRANSFORM: Record<NonNullable<Look['wingShift']>, string> = {
  think: 'rotate(8 60 70)',
}

/** Wren in one pose. `className` sizes it; `header` marks the panel header bird for arrival/blink/look/flick motion. */
export function WrenAvatar(props: { pose: Pose; className?: string; header?: true }): ReactElement {
  const look = LOOKS[props.pose]
  const wingTransform = look.wingShift === undefined ? undefined : WING_TRANSFORM[look.wingShift]
  return (
    <svg
      className={props.className === undefined ? styles.bird : `${styles.bird} ${props.className}`}
      viewBox="0 0 150 130"
      aria-hidden="true"
      focusable="false"
      data-pose={props.pose}
      data-wren-head={props.header === true ? '' : undefined}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g className={styles.outline} strokeWidth="3">
        <g className={styles.legGroup}>
          <path d="M60 100l-3 15-10 4m10-4 4 4m15-17-2 13-7 4m7-4 6 4" />
          <path className={styles.legTint} strokeWidth="1.5" d="m57 113-9 4m26-3-7 3" />
        </g>
        <g className={styles.wrBody}>
          <g className={styles.wrTail}>
            <path
              className={styles.tail}
              d="M87 72Q107 59 130 14C134 7 139 11 138 20L136 32C146 24 147 33 143 42Q130 78 96 89Z"
            />
            <path className={styles.tailBar} d="m118 35 6-9 12 6-1 9zm-10 15 5-7 28 5-5 9zm-8 12 5-7 27 6-7 7z" />
            <path className={styles.tailHighlight} strokeWidth="2" d="M104 69Q123 51 136 27m-11 11 6 2m-13 10 15 3" />
          </g>
          <path className={styles.body} d="M34 45Q66 14 100 62L118 78Q117 85 103 88C86 118 46 116 30 91Q18 67 34 45Z" />
          <path className={styles.belly} d="M31 54Q15 100 60 108Q80 111 95 95Q62 94 64 56Z" />
          <path className={styles.bellySoft} d="M35 58Q24 91 58 99Q73 102 85 92Q60 89 60 58Z" />
          <g className={styles.feather} strokeWidth="2">
            <path d="m39 78 3 2 2-2m4 7 3 2 2-2m-16 4 3 2 2-2m14 6 3 2 2-2m6 3 3 2 2-2" />
          </g>
          <g transform={`rotate(${look.tilt} 53 56)`}>
            <g className={styles.wrHead}>
              <path
                className={styles.crown}
                d="M25 47Q22 22 42 15L38 10Q42 9 50 11L48 6Q76 6 84 36L90 49Q82 51 73 58Q58 72 32 61Z"
              />
              <path className={styles.cheek} d="M26 42Q47 26 80 39L71 44 79 46Q51 62 26 50Z" />
              <path className={styles.brow} d="M25 39Q44 18 81 31Q50 26 26 45Z" />
              <path className={styles.belly} d="M27 49Q51 65 78 49Q59 72 27 70Z" />
              <path
                className={styles.crownHighlight}
                strokeWidth="2"
                d="m42 20 7-2m5-3 6 2m-2 5 6 2m3 19 6-2m-7 7 3-1"
              />
              <path className={styles.beakTop} strokeWidth="2" d="M31 43Q15 41 4 52L31 53Z" />
              <path className={styles.beak} strokeWidth="1.7" d="M6 52 31 49 30 55Z" />
              <g className={styles.wrEye}>
                <circle className={styles.eyeDark} cx="46" cy="42" r="10.7" strokeWidth="2" />
                <circle className={styles.eyeLight} cx="42.8" cy="38.2" r="3.35" />
                <circle className={styles.eyeWarm} cx="50.6" cy="45.5" r="1.7" />
              </g>
            </g>
          </g>
          <g className={styles.wrWing} transform={wingTransform}>
            <path className={styles.wingDark} d="M56 71Q61 52 92 64L119 83Q90 104 64 91Q52 85 56 71Z" />
            <path className={styles.paper} strokeWidth="2.1" d="M56 67Q70 53 86 61L119 81 76 89Q54 89 56 67Z" />
            <path className={styles.fold} strokeWidth="1.4" d="m119 81-37-8-13 14 15-4Z" />
            <path className={styles.pencilLine} d="M58 66 82 76 116 81" />
            <path className={styles.wingRule} strokeWidth="1.6" d="m68 63 14 6m-7-8 12 5" />
          </g>
        </g>
      </g>
      {look.dots === true ? (
        <g className={styles.inkFill}>
          <circle cx="14" cy="24" r="2.6" />
          <circle cx="24" cy="16" r="3.1" />
          <circle cx="36" cy="11" r="3.5" />
        </g>
      ) : null}
      {look.spark === true ? (
        <path
          className={`${styles.beak} ${styles.outline}`}
          strokeWidth="1.6"
          d="M16 14 l2.4 6.2 6.2 2.4 -6.2 2.4 -2.4 6.2 -2.4 -6.2 -6.2 -2.4 6.2 -2.4z"
        />
      ) : null}
    </svg>
  )
}
