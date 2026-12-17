// src/ui/private-save/private-save-context.tsx
// Session-scoped controller for device choice and opt-in encrypted personal-device saving.
// Performs zero storage access and loads zero crypto/schema code on mount, startup, undecided, shared, declined, or practice modes.
// SaveOptionsDialog binds the encrypted-plan engine when opened inside its lazy chunk.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import { isEmptySession } from '../../packages/domain/session'
import type { LocalDate, Session } from '../../packages/domain/types'
import { useDraftHeld, useDropEntryDraft } from '../shell/memory'
import { useLatestSession, useSessionRead } from '../shell/session-context'
import { todayLocal } from '../shell/today'
import type {
  DeleteCapability,
  DeleteResult,
  InspectResult,
  ReadCapability,
  SaveError,
  SaveResult,
  UnlockResult,
  VaultCapability,
  VaultHandle,
  WriteCapability,
} from './encrypted-plan'

export type PrivateSaveEngine = {
  advanceGeneration: () => number
  issueReadCapability: (p: { device: 'own'; explicitLookup: boolean; generation: number }) => ReadCapability | null
  issueWriteCapability: (p: {
    device: 'own'
    consentChecked: boolean
    confirmed: boolean
    generation: number
  }) => WriteCapability | null
  issueDeleteCapability: (p: { device: 'own'; explicitDelete: boolean; generation: number }) => DeleteCapability | null
  revokeCapability: (cap: VaultCapability | null) => void
  inspectRecord: (cap: ReadCapability) => InspectResult
  createAndSave: (
    cap: WriteCapability,
    passphrase: string,
    session: Session,
    savedOn: LocalDate,
    opts: { allowReplace: boolean; expectedRaw?: string | null },
  ) => Promise<SaveResult>
  updateSaved: (
    cap: WriteCapability,
    handle: VaultHandle,
    session: Session,
    savedOn: LocalDate,
    opts?: { forceReplace?: boolean },
  ) => Promise<SaveResult>
  unlockRecord: (cap: ReadCapability, passphrase: string) => Promise<UnlockResult>
  deleteRecord: (cap: DeleteCapability) => DeleteResult
}

let boundEngine: PrivateSaveEngine | null = null

/** Registers the lazy-loaded encrypted-plan adapter (called when SaveOptionsDialog loads). */
export function bindPrivateSaveEngine(engine: PrivateSaveEngine): void {
  boundEngine = engine
}

export type DeviceChoice = 'undecided' | 'own' | 'shared'
export type SaveStatus = 'memory' | 'saving' | 'synced' | 'stopped' | 'failed' | 'conflict'

export type PrivateSaveController = {
  deviceChoice: DeviceChoice
  status: SaveStatus
  error: SaveError | null
  earlierCopyRemains: boolean
  /** True only when a confirmed encrypted write matches the current in-memory session and no entry draft is open. */
  synced: boolean
  chooseDevice: (choice: DeviceChoice) => void
  checkForSavedPlan: () => InspectResult
  setupSave: (passphrase: string, allowReplace: boolean) => Promise<{ ok: true } | { ok: false; error: SaveError }>
  unlockForPreview: (passphrase: string) => Promise<UnlockResult>
  confirmRestore: (preview: { session: Session; handle: VaultHandle }, resumeAutoSave: boolean) => void
  stopSaving: () => void
  lockNow: () => void
  deleteSavedCopy: () => DeleteResult
  switchToShared: (deleteCopy: boolean) => DeleteResult
  replaceAfterConflict: () => Promise<{ ok: true } | { ok: false; error: SaveError }>
  resetOnPageExit: () => void
}

const NOOP_UNAUTHORIZED = { ok: false as const, error: 'unauthorized' as const }

const DEFAULT_CONTROLLER: PrivateSaveController = {
  deviceChoice: 'undecided',
  status: 'memory',
  error: null,
  earlierCopyRemains: false,
  synced: false,
  chooseDevice: () => undefined,
  checkForSavedPlan: () => NOOP_UNAUTHORIZED,
  setupSave: () => Promise.resolve(NOOP_UNAUTHORIZED),
  unlockForPreview: () => Promise.resolve(NOOP_UNAUTHORIZED),
  confirmRestore: () => undefined,
  stopSaving: () => undefined,
  lockNow: () => undefined,
  deleteSavedCopy: () => NOOP_UNAUTHORIZED,
  switchToShared: () => NOOP_UNAUTHORIZED,
  replaceAfterConflict: () => Promise.resolve(NOOP_UNAUTHORIZED),
  resetOnPageExit: () => undefined,
}

const PrivateSaveContext = createContext<PrivateSaveController>(DEFAULT_CONTROLLER)

export function PrivateSaveProvider(props: { children: ReactNode }): ReactElement {
  const { session, clearSession, restore } = useSessionRead()
  const latestSession = useLatestSession()
  const dropEntryDraft = useDropEntryDraft()
  const draftHeld = useDraftHeld()

  const [deviceChoice, setDeviceChoice] = useState<DeviceChoice>('undecided')
  const [status, setStatus] = useState<SaveStatus>('memory')
  const [error, setError] = useState<SaveError | null>(null)
  const [earlierCopyRemains, setEarlierCopyRemains] = useState(false)
  const [syncedSession, setSyncedSession] = useState<Session | null>(null)
  const [autoSaveActive, setAutoSaveActive] = useState(false)

  const genRef = useRef<number>(0)
  const handleRef = useRef<VaultHandle | null>(null)
  const writeCapRef = useRef<WriteCapability | null>(null)
  const autoSaveRef = useRef<boolean>(false)
  const queueRef = useRef<Promise<void>>(Promise.resolve())

  const dropCredentials = useCallback((): number => {
    const nextGen = boundEngine === null ? genRef.current + 1 : boundEngine.advanceGeneration()
    genRef.current = nextGen
    boundEngine?.revokeCapability(writeCapRef.current)
    writeCapRef.current = null
    handleRef.current = null
    autoSaveRef.current = false
    setAutoSaveActive(false)
    return nextGen
  }, [])

  // Serialize reviewed financial plan changes in order while opt-in encrypted saving is active.
  useEffect(() => {
    if (!autoSaveRef.current) return
    if (session === syncedSession) return
    const myGen = genRef.current
    if (session.fictional !== null || isEmptySession(session)) {
      queueRef.current = queueRef.current.then(() => {
        if (myGen !== genRef.current) return
        dropCredentials()
        setSyncedSession(null)
        setStatus('memory')
        setError(null)
      })
      return
    }
    const targetSession = session
    queueRef.current = queueRef.current.then(async () => {
      if (myGen !== genRef.current || !autoSaveRef.current) return
      const engine = boundEngine
      const activeHandle = handleRef.current
      const activeCap = writeCapRef.current
      if (engine === null || activeHandle === null || activeCap === null) return
      setStatus('saving')
      setError(null)
      const res = await engine.updateSaved(activeCap, activeHandle, targetSession, todayLocal())
      if (myGen !== genRef.current) return
      if (res.ok) {
        handleRef.current = res.handle
        setSyncedSession(targetSession)
        setEarlierCopyRemains(true)
        if (latestSession() === targetSession) {
          setStatus('synced')
          setError(null)
        }
        return
      }
      if (res.error === 'conflict') {
        autoSaveRef.current = false
        setAutoSaveActive(false)
        engine.revokeCapability(writeCapRef.current)
        writeCapRef.current = null
        setSyncedSession(null)
        setStatus('conflict')
        setError('conflict')
        return
      }
      if (res.error === 'unauthorized') {
        dropCredentials()
        setSyncedSession(null)
        setStatus('memory')
        return
      }
      setSyncedSession(null)
      setStatus('failed')
      setError(res.error)
    })
  }, [session, syncedSession, dropCredentials, latestSession])

  const chooseDevice = useCallback((choice: DeviceChoice) => {
    if (choice === 'own' && boundEngine !== null && genRef.current === 0) {
      genRef.current = boundEngine.advanceGeneration()
    }
    setDeviceChoice(choice)
  }, [])

  const checkForSavedPlan = useCallback((): InspectResult => {
    const engine = boundEngine
    if (deviceChoice !== 'own' || engine === null) return { ok: false, error: 'unauthorized' }
    if (genRef.current === 0) genRef.current = engine.advanceGeneration()
    const cap = engine.issueReadCapability({ device: 'own', explicitLookup: true, generation: genRef.current })
    if (cap === null) return { ok: false, error: 'unauthorized' }
    const res = engine.inspectRecord(cap)
    engine.revokeCapability(cap)
    return res
  }, [deviceChoice])

  const setupSave = useCallback(
    async (passphrase: string, allowReplace: boolean): Promise<{ ok: true } | { ok: false; error: SaveError }> => {
      const engine = boundEngine
      if (deviceChoice !== 'own' || engine === null) return { ok: false, error: 'unauthorized' }
      const current = latestSession()
      if (current.fictional !== null) return { ok: false, error: 'practiceBlocked' }
      if (isEmptySession(current)) return { ok: false, error: 'malformed' }

      const myGen = dropCredentials()
      const cap = engine.issueWriteCapability({
        device: 'own',
        consentChecked: true,
        confirmed: true,
        generation: myGen,
      })
      if (cap === null) return { ok: false, error: 'unauthorized' }

      setStatus('saving')
      setError(null)
      const res = await engine.createAndSave(cap, passphrase, current, todayLocal(), { allowReplace })
      if (myGen !== genRef.current) {
        engine.revokeCapability(cap)
        return { ok: false, error: 'unauthorized' }
      }
      if (res.ok) {
        handleRef.current = res.handle
        writeCapRef.current = cap
        autoSaveRef.current = true
        setAutoSaveActive(true)
        setSyncedSession(current)
        setEarlierCopyRemains(true)
        setStatus('synced')
        setError(null)
        return { ok: true }
      }
      engine.revokeCapability(cap)
      if (res.error === 'exists') {
        setStatus('memory')
        setError(null)
      } else if (res.error === 'conflict') {
        setStatus('conflict')
        setError('conflict')
      } else {
        setStatus('failed')
        setError(res.error)
      }
      return { ok: false, error: res.error }
    },
    [deviceChoice, dropCredentials, latestSession],
  )

  const unlockForPreview = useCallback(
    async (passphrase: string): Promise<UnlockResult> => {
      const engine = boundEngine
      if (deviceChoice !== 'own' || engine === null) return { ok: false, error: 'unauthorized' }
      if (genRef.current === 0) genRef.current = engine.advanceGeneration()
      const myGen = genRef.current
      const cap = engine.issueReadCapability({ device: 'own', explicitLookup: true, generation: myGen })
      if (cap === null) return { ok: false, error: 'unauthorized' }
      const res = await engine.unlockRecord(cap, passphrase)
      engine.revokeCapability(cap)
      if (myGen !== genRef.current) return { ok: false, error: 'unauthorized' }
      return res
    },
    [deviceChoice],
  )

  const confirmRestore = useCallback(
    (preview: { session: Session; handle: VaultHandle }, resumeAutoSave: boolean) => {
      const engine = boundEngine
      const myGen = dropCredentials()
      dropEntryDraft()
      restore(preview.session)
      setEarlierCopyRemains(true)
      if (resumeAutoSave && engine !== null) {
        const cap = engine.issueWriteCapability({
          device: 'own',
          consentChecked: true,
          confirmed: true,
          generation: myGen,
        })
        if (cap !== null) {
          handleRef.current = preview.handle
          writeCapRef.current = cap
          autoSaveRef.current = true
          setAutoSaveActive(true)
          setSyncedSession(preview.session)
          setStatus('synced')
          setError(null)
          return
        }
      }
      setSyncedSession(null)
      setStatus('memory')
      setError(null)
    },
    [dropCredentials, dropEntryDraft, restore],
  )

  const stopSaving = useCallback(() => {
    dropCredentials()
    setSyncedSession(null)
    setStatus('stopped')
    setError(null)
  }, [dropCredentials])

  const lockNow = useCallback(() => {
    dropCredentials()
    dropEntryDraft()
    clearSession()
    setSyncedSession(null)
    setDeviceChoice('undecided')
    setStatus('memory')
    setError(null)
    setEarlierCopyRemains(false)
  }, [dropCredentials, dropEntryDraft, clearSession])

  const deleteSavedCopy = useCallback((): DeleteResult => {
    const engine = boundEngine
    if (deviceChoice !== 'own' || engine === null) return { ok: false, error: 'unauthorized' }
    const myGen = dropCredentials()
    const cap = engine.issueDeleteCapability({ device: 'own', explicitDelete: true, generation: myGen })
    if (cap === null) return { ok: false, error: 'unauthorized' }
    const res = engine.deleteRecord(cap)
    engine.revokeCapability(cap)
    setSyncedSession(null)
    if (res.ok) {
      setEarlierCopyRemains(false)
      setStatus('memory')
      setError(null)
      return { ok: true }
    }
    setStatus('failed')
    setError(res.error)
    return res
  }, [deviceChoice, dropCredentials])

  const switchToShared = useCallback(
    (deleteCopy: boolean): DeleteResult => {
      if (deleteCopy) {
        const deleted = deleteSavedCopy()
        if (!deleted.ok) return deleted
      } else {
        dropCredentials()
      }
      dropEntryDraft()
      clearSession()
      setSyncedSession(null)
      setEarlierCopyRemains(false)
      setDeviceChoice('shared')
      setStatus('memory')
      setError(null)
      return { ok: true }
    },
    [deleteSavedCopy, dropCredentials, dropEntryDraft, clearSession],
  )

  const replaceAfterConflict = useCallback(async (): Promise<{ ok: true } | { ok: false; error: SaveError }> => {
    const engine = boundEngine
    if (deviceChoice !== 'own' || engine === null) return { ok: false, error: 'unauthorized' }
    const activeHandle = handleRef.current
    const current = latestSession()
    if (activeHandle === null || isEmptySession(current) || current.fictional !== null) {
      return { ok: false, error: 'unauthorized' }
    }
    const myGen = engine.advanceGeneration()
    genRef.current = myGen
    engine.revokeCapability(writeCapRef.current)
    const cap = engine.issueWriteCapability({ device: 'own', consentChecked: true, confirmed: true, generation: myGen })
    if (cap === null) return { ok: false, error: 'unauthorized' }
    setStatus('saving')
    setError(null)
    const res = await engine.updateSaved(cap, activeHandle, current, todayLocal(), { forceReplace: true })
    if (myGen !== genRef.current) {
      engine.revokeCapability(cap)
      return { ok: false, error: 'unauthorized' }
    }
    if (res.ok) {
      handleRef.current = res.handle
      writeCapRef.current = cap
      autoSaveRef.current = true
      setAutoSaveActive(true)
      setSyncedSession(current)
      setEarlierCopyRemains(true)
      setStatus('synced')
      setError(null)
      return { ok: true }
    }
    engine.revokeCapability(cap)
    setStatus(res.error === 'conflict' ? 'conflict' : 'failed')
    setError(res.error)
    return { ok: false, error: res.error }
  }, [deviceChoice, latestSession])

  const resetOnPageExit = useCallback(() => {
    dropCredentials()
    setSyncedSession(null)
    setDeviceChoice('undecided')
    setStatus('memory')
    setError(null)
    setEarlierCopyRemains(false)
  }, [dropCredentials])

  const effectiveStatus: SaveStatus =
    autoSaveActive &&
    session !== syncedSession &&
    session.fictional === null &&
    !isEmptySession(session) &&
    status === 'synced'
      ? 'saving'
      : status
  const synced = effectiveStatus === 'synced' && syncedSession === session && !draftHeld

  const value = useMemo<PrivateSaveController>(
    () => ({
      deviceChoice,
      status: effectiveStatus,
      error,
      earlierCopyRemains,
      synced,
      chooseDevice,
      checkForSavedPlan,
      setupSave,
      unlockForPreview,
      confirmRestore,
      stopSaving,
      lockNow,
      deleteSavedCopy,
      switchToShared,
      replaceAfterConflict,
      resetOnPageExit,
    }),
    [
      deviceChoice,
      effectiveStatus,
      error,
      earlierCopyRemains,
      synced,
      chooseDevice,
      checkForSavedPlan,
      setupSave,
      unlockForPreview,
      confirmRestore,
      stopSaving,
      lockNow,
      deleteSavedCopy,
      switchToShared,
      replaceAfterConflict,
      resetOnPageExit,
    ],
  )

  return <PrivateSaveContext value={value}>{props.children}</PrivateSaveContext>
}

export function usePrivateSave(): PrivateSaveController {
  return useContext(PrivateSaveContext)
}
