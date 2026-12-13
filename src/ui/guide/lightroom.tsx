// src/ui/guide/lightroom.tsx
// Photographic scene layer and bounded practical lighting cue (VISUAL.md).
// Renders images via audited GuideArt (zero CSS url()) with solid fallback surfaces underneath.
import { useEffect, useRef, type ReactElement } from 'react'
import { useMotionLevel } from '../motion/motion-provider'
import { GuideArt } from './guide-art'
import type { GuideSceneKey } from './guide-assets'
import styles from './lightroom.module.css'

const ALL_SCENES: readonly GuideSceneKey[] = ['ride', 'table', 'market', 'call', 'lamp', 'night']

const SCATTER_POINTS: readonly [number, number, number][] = Array.from({ length: 34 }, (_, i) => [
  310 + ((i * 127) % 748),
  84 + ((i * 97) % 625),
  i * 13.61,
])

export type ScrimKind = 'default' | 'cover' | 'overview' | 'portrait'

const SCRIM_CLASS: Record<ScrimKind, string | undefined> = {
  default: styles.scrimDefault,
  cover: styles.scrimCover,
  overview: styles.scrimOverview,
  portrait: styles.scrimPortrait,
}

export function Lightroom(props: {
  scene: GuideSceneKey
  scenes?: readonly GuideSceneKey[]
  scrim?: ScrimKind
  focal?: 'center' | 'top' | 'mid'
  playLight?: boolean
  className?: string
}): ReactElement {
  const { scene, scenes, scrim = 'default', focal = 'center', playLight = false, className } = props
  const { level } = useMotionLevel()
  const roomRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const views = scenes ?? [scene]
  const focalClass = focal === 'top' ? styles.frameTop : focal === 'mid' ? styles.frameMid : ''

  useEffect(() => {
    if (!playLight || level !== 'full') return undefined
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const room = roomRef.current
    const canvas = canvasRef.current
    if (room === null || canvas === null) return undefined
    const ctx = canvas.getContext('2d')
    if (ctx === null) return undefined
    const w = room.clientWidth
    const h = room.clientHeight
    if (w <= 0 || h <= 0) return undefined

    const ratio = Math.min(1.5, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1)
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    const scale = Math.max(w / 1122, h / 1402)
    const start = performance.now()
    const yRatio = focal === 'top' ? 0.18 : focal === 'mid' ? 0.34 : 0.5
    ctx.setTransform(
      scale * ratio,
      0,
      0,
      scale * ratio,
      (w - scale * 1122) * ratio * 0.5,
      (h - scale * 1402) * ratio * yRatio,
    )

    const glow = (x: number, y: number, r: number, strength: number, rgb = '255,204,116'): void => {
      if (strength <= 0) return
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
      grad.addColorStop(0, `rgba(${rgb},${strength})`)
      grad.addColorStop(1, `rgba(${rgb},0)`)
      ctx.fillStyle = grad
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }

    let frameId = 0
    let prev = 0
    let active = true

    const stop = (): void => {
      active = false
      cancelAnimationFrame(frameId)
      ctx.clearRect(-1, -1, 1124, 1404)
    }

    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') stop()
    }
    document.addEventListener('visibilitychange', onVisibility)

    const tick = (now: number): void => {
      if (!active || !canvas.isConnected) return
      if (now - prev < 32) {
        frameId = requestAnimationFrame(tick)
        return
      }
      prev = now
      const t = (now - start) / 1000
      ctx.clearRect(-1, -1, 1124, 1404)
      if (t >= 4.7) return
      ctx.globalAlpha = Math.min(1, t * 2.8, (4.7 - t) / 1.3)
      if (scene === 'ride') {
        const sun = 0.18 + 0.33 * Math.cos(2.8 * t) ** 4
        glow(520, 350, 280, sun)
        ctx.save()
        ctx.translate(520, 350)
        ctx.scale(1, 0.018)
        glow(0, 0, 620, sun)
        ctx.restore()
        for (const [x, y, n] of SCATTER_POINTS) {
          const hit = Math.max(0, Math.sin(5 * t + n)) ** 9
          glow(x, y, 9, hit * 0.6)
          glow(x, y, 3, hit * 0.95, '255,247,220')
        }
      } else if (scene === 'table') {
        for (let j = 0; j < 3; j += 1) {
          for (let i = 0; i < 110; i += 1) {
            const a = i / 110
            const x = 550 + 42 * j + Math.sin(9 * a - 2.7 * t + j) * a * 38 - a * a * 58
            glow(
              x,
              232 - 217 * a,
              8 + 20 * a,
              0.046 * Math.sin(a * Math.PI) * (0.58 + 0.42 * Math.sin(t * 3 - 12 * a + j)),
              '249,238,219',
            )
          }
        }
      } else if (scene === 'night') {
        glow(156, 440, 328, 0.14 + 0.06 * Math.cos(t * 1.6))
        const ys = [104, 232, 212]
        ;[576, 786, 959].forEach((x, idx) => glow(x, ys[idx] ?? 200, 47, 0.45 * Math.min(1, t - idx * 0.7)))
      } else if (scene === 'lamp') {
        glow(371, 350, 344, 0.28 * Math.min(1, t * 2))
        ;[490, 621, 808, 994].forEach((x, idx) => glow(x, 554 - idx * 27, 22, 0.58 * Math.min(1, t - idx * 0.7)))
      } else {
        const isCall = scene === 'call'
        glow(isCall ? 494 : 164, isCall ? 200 : 316, 285, 0.26 + 0.1 * Math.sin(t * 2))
        for (const [x, y, n] of SCATTER_POINTS) {
          glow(
            x + 18 * Math.sin(n + t * 0.6),
            y - t * ((n % 14) + 7),
            1.5 + (n % 4),
            0.4 * Math.cos(n + t) ** 2,
            '255,237,198',
          )
        }
      }
      frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame(tick)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stop()
    }
  }, [playLight, level, scene, focal])

  return (
    <div
      ref={roomRef}
      className={className === undefined ? styles.room : `${styles.room} ${className}`}
      aria-hidden="true"
      data-scene={scene}
    >
      {views.map((key) => (
        <GuideArt
          key={key}
          name={key}
          className={`${styles.frame} ${focalClass}${key === scene ? ` ${styles.frameActive}` : ''}`}
        />
      ))}
      {playLight && level === 'full' ? <canvas ref={canvasRef} className={styles.weather} /> : null}
      <span className={SCRIM_CLASS[scrim]} />
    </div>
  )
}

export const COVER_SCENES: readonly GuideSceneKey[] = ALL_SCENES

export type MaterialTone = 'paper' | 'receipt' | 'bound' | 'green' | 'yellow' | 'red' | 'twill' | 'reportBlue'

const MATERIAL_IMAGE: Record<MaterialTone, 'paper' | 'green' | 'yellow' | 'red' | 'twill'> = {
  paper: 'paper',
  receipt: 'paper',
  bound: 'paper',
  green: 'green',
  yellow: 'yellow',
  red: 'red',
  twill: 'twill',
  reportBlue: 'paper',
}

const TONE_CLASS: Record<MaterialTone, string | undefined> = {
  paper: styles.paper,
  receipt: styles.receipt,
  bound: styles.bound,
  green: styles.toneForest,
  yellow: styles.toneSun,
  red: styles.toneCloth,
  twill: styles.twill,
  reportBlue: styles.reportBlue,
}

/** Tactile texture layer behind a card, sheet, cover panel, or fieldbook. Decorative only. */
export function MaterialBackdrop(props: { tone: MaterialTone; className?: string }): ReactElement {
  const { tone, className } = props
  const toneClass = TONE_CLASS[tone]
  return (
    <span className={className === undefined ? styles.material : `${styles.material} ${className}`} aria-hidden="true">
      <GuideArt name={MATERIAL_IMAGE[tone]} className={styles.materialImg} />
      <span className={toneClass === undefined ? styles.materialVeil : `${styles.materialVeil} ${toneClass}`} />
    </span>
  )
}
