// src/features/resume/scan-panel.tsx
// "Scan a code" in Continue my work (ticket 60, stage D): the one place of the app with a video element, which plays the camera's
// stream and nothing fetched (it has no address of its own, and the scan holds that). The camera is asked for only when the button
// is pressed, and it is stopped on a code, on Stop the camera, when the page is hidden and when this part leaves the screen.
// What the camera reads is only ever tested against this site's own code: a square that is anything else is dropped, never shown.
import { useEffect, useRef, useState, type ReactElement } from 'react'
import controls from '../../design/primitives/controls.module.css'
import { errorSummaryClass } from '../../design/primitives/field-error'
import { useModalOpen } from '../../app/modal-dialog'
import { helpAttr } from '../../design/primitives/targets'
import { pageCamera, type Camera, type CameraEvents, type ScanFailure } from './camera'
import { codeWords } from './code-words'
import { wordsOfSquare } from './scan-text'
import styles from './scan-panel.module.css'

export const SCAN_ID = 'code-scan'

type Phase = 'idle' | 'opening' | 'looking' | 'read' | 'stopped' | 'refused' | 'unsupported'

function statusOf(phase: Phase, notCode: boolean): string {
  if (phase === 'read') return codeWords.statusRead
  if (phase === 'stopped') return codeWords.statusStopped
  if (phase === 'looking') return notCode ? codeWords.notCode : codeWords.statusLooking
  return ''
}

export function ScanPanel(props: { onCode: (words: string[]) => void }): ReactElement {
  const [phase, setPhase] = useState<Phase>('idle')
  const [notCode, setNotCode] = useState(false)
  const modalOpen = useModalOpen()
  const camera = useRef<Camera | null>(null)
  const video = useRef<HTMLVideoElement | null>(null)
  const scanButton = useRef<HTMLButtonElement | null>(null)
  const stopButton = useRef<HTMLButtonElement | null>(null)
  const before = useRef<Phase>('idle')
  // The latest handler, so a code that is read a moment after a re-render goes to the screen as it is now.
  const onCode = useRef(props.onCode)
  useEffect(() => {
    onCode.current = props.onCode
  })

  const active = phase === 'opening' || phase === 'looking'

  // The camera starts after the video element is on the screen, and never before the press.
  useEffect(() => {
    if (phase !== 'opening') return
    const element = video.current
    if (element === null) return
    camera.current ??= pageCamera()
    const events: CameraEvents = {
      onLooking: () => setPhase('looking'),
      onText: (text) => {
        const words = wordsOfSquare(text)
        if (words === null) {
          setNotCode(true)
          return false
        }
        setNotCode(false)
        setPhase('read')
        onCode.current(words)
        return true
      },
      onFailure: (why: ScanFailure) => setPhase(why === 'refused' ? 'refused' : 'unsupported'),
      onEnded: () => setPhase('stopped'),
    }
    void camera.current.start(element, events)
  }, [phase])

  // Leaving Continue stops every track.
  useEffect(
    () => () => {
      camera.current?.stop()
    },
    [],
  )

  // Opening a modal dialog (About or Motion) over Continue stops the camera immediately (PS-11).
  const [wasModal, setWasModal] = useState(modalOpen)
  if (wasModal !== modalOpen) {
    setWasModal(modalOpen)
    if (modalOpen && active) {
      setNotCode(false)
      setPhase('stopped')
    }
  }
  useEffect(() => {
    if (modalOpen) camera.current?.stop()
  }, [modalOpen])

  // Escape stops an active camera and returns focus to "Scan a code" unless a modal or Wren overlay owns Escape (PS-11).
  useEffect(() => {
    if (!active || modalOpen) return undefined
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (document.querySelector('dialog:modal, [data-wren="panel"]:not([hidden]), [data-wren="veil"]') !== null) return
      event.preventDefault()
      camera.current?.stop()
      setNotCode(false)
      setPhase('stopped')
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [active, modalOpen])

  // Focus follows the button that is on the screen: Stop the camera while it looks, Scan a code when it is back.
  useEffect(() => {
    const was = before.current
    before.current = phase
    if (phase === 'opening') stopButton.current?.focus()
    else if (!modalOpen && (was === 'opening' || was === 'looking')) scanButton.current?.focus()
  }, [phase, modalOpen])

  const press = (): void => {
    if (active) return
    setNotCode(false)
    setPhase('opening')
  }
  const stop = (): void => {
    camera.current?.stop()
    setNotCode(false)
    setPhase('stopped')
  }

  // One polite status line (a live region that is on the page before it is written, but not an output element, which the screen's
  // own summary already is: that stays the only one on Continue): what the camera is doing, or why it did not open. A failure takes the look of an error, in words, and
  // the line stays where a screen reader already listens, so nothing is announced twice or over the person.
  const failed = phase === 'refused' || phase === 'unsupported'
  const status =
    phase === 'refused' ? codeWords.refused : phase === 'unsupported' ? codeWords.unsupported : statusOf(phase, notCode)
  return (
    <div className={styles.scan} data-scan-panel="">
      <p className={styles.note}>{codeWords.cameraNote}</p>
      {active ? (
        <div className={styles.frame}>
          <video
            ref={video}
            className={styles.video}
            aria-label={codeWords.viewName}
            muted
            playsInline
            disablePictureInPicture
          />
          <p className={styles.point}>{codeWords.looking}</p>
          <button ref={stopButton} type="button" className={controls.choice} onClick={stop}>
            {codeWords.stop}
          </button>
        </div>
      ) : (
        <button
          ref={scanButton}
          id={SCAN_ID}
          type="button"
          className={controls.choice}
          onClick={press}
          {...helpAttr('continue-scan')}
        >
          {codeWords.scan}
        </button>
      )}
      <p
        aria-live="polite"
        aria-atomic="true"
        data-scan-status=""
        className={failed ? `${styles.status} ${errorSummaryClass}` : styles.status}
      >
        {status}
      </p>
    </div>
  )
}
