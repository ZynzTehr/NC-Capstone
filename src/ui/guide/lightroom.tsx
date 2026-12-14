// src/ui/guide/lightroom.tsx
// Photographic scene layer, bounded practical lighting cue (L01–L08), and declarative scene transition layers (S02–S04).
// Renders images via audited GuideArt (zero CSS url()) with solid fallback surfaces underneath.
import { useEffect, useLayoutEffect, useRef, useState, type ReactElement } from 'react'
import { useMotionLevel } from '../motion/motion-provider'
import { useLandingOpen } from '../shell/landing-gate'
import { GuideArt } from './guide-art'
import type { GuideSceneKey } from './guide-assets'
import styles from './lightroom.module.css'
import {
  captureSceneDeparture,
  isFullMotion,
  isSameSideRoom,
  isWideViewport,
  playSceneCue,
  readSceneDeparture,
  setLastScene,
  toSceneRect,
} from './scene-transition'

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

function readObjectPositionY(el: Element | null, fallback: number): number {
  if (el === null || typeof getComputedStyle !== 'function') return fallback
  const parts = getComputedStyle(el).objectPosition.trim().split(/\s+/)
  const yPart = parts[1] ?? parts[0] ?? ''
  if (yPart.endsWith('%')) {
    const num = Number.parseFloat(yPart)
    if (Number.isFinite(num)) return num / 100
  }
  if (yPart === 'top') return 0
  if (yPart === 'bottom') return 1
  if (yPart === 'center') return 0.5
  return fallback
}

export function Lightroom(props: {
  scene: GuideSceneKey
  scenes?: readonly GuideSceneKey[]
  scrim?: ScrimKind
  focal?: 'center' | 'top' | 'mid'
  playLight?: boolean
  playKey?: number
  isPocket?: boolean
  wasTable?: boolean
  className?: string
}): ReactElement {
  const {
    scene,
    scenes,
    scrim = 'default',
    focal = 'center',
    playLight = false,
    playKey = 0,
    isPocket = false,
    wasTable = false,
    className,
  } = props
  const { level } = useMotionLevel()
  const landingOpen = useLandingOpen()
  const roomRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fadeLayerRef = useRef<HTMLDivElement>(null)
  const pocketExitRef = useRef<HTMLDivElement>(null)
  const prevSceneRef = useRef<GuideSceneKey>(scene)
  const latestRef = useRef({ scene, isPocket, wasTable })

  const [fadingScene, setFadingScene] = useState<GuideSceneKey | null>(null)
  const [showPocketExit, setShowPocketExit] = useState(false)

  const views = scenes ?? [scene]
  const focalClass = focal === 'top' ? styles.frameTop : focal === 'mid' ? styles.frameMid : ''
  const allowLight = playLight && !landingOpen && level === 'full'

  useLayoutEffect(() => {
    latestRef.current = { scene, isPocket, wasTable }
  }, [scene, isPocket, wasTable])

  useEffect(() => {
    if (!isPocket) setLastScene(scene)
  }, [isPocket, scene])

  // Mount handoff (S02, S03, S04) and unmount departure snapshot.
  useLayoutEffect(() => {
    const room = roomRef.current
    if (!landingOpen && isFullMotion() && room !== null) {
      const departure = readSceneDeparture()
      if (departure !== null) {
        const box = toSceneRect(room)
        if (box !== null) {
          const sameSide = isSameSideRoom(departure.roomRect, box)
          if (sameSide && departure.scene !== latestRef.current.scene) {
            setFadingScene(departure.scene)
          } else if (!sameSide) {
            playSceneCue(room, [{ opacity: 0.3 }, { opacity: 1 }], 490, undefined, 'scene-cross')
          }
          if (departure.fromPocket && isWideViewport() && sameSide && !latestRef.current.isPocket) {
            setShowPocketExit(true)
          }
        }
      }
    }
    return () => {
      captureSceneDeparture({
        scene: latestRef.current.scene,
        room,
        fromPocket: latestRef.current.isPocket,
        wasTable: latestRef.current.wasTable,
      })
    }
  }, [landingOpen])

  // In-place scene swap on a stayed-mounted Lightroom (e.g. Hardship call -> night, A04 / S02).
  useLayoutEffect(() => {
    const prev = prevSceneRef.current
    prevSceneRef.current = scene
    if (prev !== scene && !isPocket && !landingOpen && isFullMotion()) {
      setFadingScene(prev)
    }
  }, [scene, isPocket, landingOpen])

  useLayoutEffect(() => {
    if (fadingScene === null) return undefined
    return playSceneCue(
      fadeLayerRef.current,
      [{ opacity: 1 }, { opacity: 0 }],
      680,
      () => setFadingScene(null),
      'scene-fade',
    )
  }, [fadingScene])

  useLayoutEffect(() => {
    if (!showPocketExit) return undefined
    return playSceneCue(
      pocketExitRef.current,
      [{ translate: '0 0' }, { translate: '0 44vh' }],
      540,
      () => setShowPocketExit(false),
      'pocket-exit',
    )
  }, [showPocketExit])

  // Bounded 4.7s single-pass practical light canvas (L01–L08, F03, F08).
  useEffect(() => {
    if (!allowLight || playKey < 0) return undefined
    const reducedQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
    if (reducedQuery?.matches === true) return undefined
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
    const fallbackY = focal === 'top' ? 0.18 : focal === 'mid' ? 0.34 : 0.5
    const activeFrame = room.querySelector('img')
    const yRatio = readObjectPositionY(activeFrame, fallbackY)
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
    const onReduceChange = (): void => {
      if (reducedQuery?.matches === true) stop()
    }
    document.addEventListener('visibilitychange', onVisibility)
    reducedQuery?.addEventListener('change', onReduceChange)
    if (typeof addEventListener === 'function') {
      addEventListener('beforeprint', stop)
      addEventListener('resize', stop, { passive: true })
    }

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
      reducedQuery?.removeEventListener('change', onReduceChange)
      if (typeof removeEventListener === 'function') {
        removeEventListener('beforeprint', stop)
        removeEventListener('resize', stop)
      }
      stop()
    }
  }, [allowLight, scene, focal, playKey])

  return (
    <div
      ref={roomRef}
      className={className === undefined ? styles.room : `${styles.room} ${className}`}
      aria-hidden="true"
      data-scene={scene}
      data-lightroom=""
    >
      {views.map((key) => (
        <GuideArt
          key={key}
          name={key}
          className={`${styles.frame} ${focalClass}${key === scene ? ` ${styles.frameActive}` : ''}`}
        />
      ))}
      {fadingScene === null ? null : (
        <div ref={fadeLayerRef} data-scene-fade="" aria-hidden="true">
          <GuideArt name={fadingScene} className={`${styles.frame} ${focalClass} ${styles.frameActive}`} />
        </div>
      )}
      {allowLight ? <canvas ref={canvasRef} className={styles.weather} /> : null}
      <span className={SCRIM_CLASS[scrim]} />
      {showPocketExit ? (
        <div ref={pocketExitRef} data-pocket-exit="" aria-hidden="true">
          <div data-pocket-exit-lip="">
            <GuideArt name="pocket" />
          </div>
          <div data-pocket-exit-emblem="">
            <GuideArt name="patch" />
          </div>
        </div>
      ) : null}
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
