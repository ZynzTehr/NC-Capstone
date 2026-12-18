// src/app/private-save/private-save-context.tsx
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
import { isEmptySession } from '../../domain/session'
import type { Session } from '../../domain/types'
import { useDraftHeld, useDropEntryDraft } from '../memory'
import { useLatestSession, useSessionRead } from '../session-context'
import { todayLocal } from '../today'
import type {
  DeleteResult,
  InspectResult,
  SaveError,
  UnlockResult,
  VaultHandle,
  WriteCapability,
} from './encrypted-plan'
import {
  bindPrivateSaveEngine,
  DEFAULT_CONTROLLER,
  getPrivateSaveEngine,
  type DeviceChoice,
  type PrivateSaveController,
  type PrivateSaveEngine,
  type SaveStatus,
} from './private-save-types'

export { bindPrivateSaveEngine, type DeviceChoice, type PrivateSaveController, type PrivateSaveEngine, type SaveStatus }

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

  const activateHandle = useCallback((handle: VaultHandle, cap: WriteCapability, savedSession: Session): void => {
    handleRef.current = handle
    writeCapRef.current = cap
    autoSaveRef.current = true
    setAutoSaveActive(true)
    setSyncedSession(savedSession)
    setEarlierCopyRemains(true)
    setStatus('synced')
    setError(null)
  }, [])

  const dropCredentials = useCallback((): number => {
    const engine = getPrivateSaveEngine()
    const nextGen = engine === null ? genRef.current + 1 : engine.advanceGeneration()
    genRef.current = nextGen
    engine?.revokeCapability(writeCapRef.current)
    writeCapRef.current = null
    handleRef.current = null
    autoSaveRef.current = false
    setAutoSaveActive(false)
    return nextGen
  }, [])

  useEffect(() => {
    if (session.fictional !== null || isEmptySession(session)) {
      if (
        autoSaveRef.current ||
        handleRef.current !== null ||
        status === 'saving' ||
        status === 'synced' ||
        status === 'conflict'
      ) {
        dropCredentials()
        setSyncedSession(null)
        setStatus('memory')
        setError(null)
      }
      return
    }
    if (!autoSaveRef.current || session === syncedSession) return
    const myGen = genRef.current
    const targetSession = session
    queueRef.current = queueRef.current.then(async () => {
      if (myGen !== genRef.current || !autoSaveRef.current) return
      const engine = getPrivateSaveEngine()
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
  }, [session, syncedSession, status, dropCredentials, latestSession])

  const chooseDevice = useCallback((choice: DeviceChoice) => {
    const engine = getPrivateSaveEngine()
    if (choice === 'own' && engine !== null && genRef.current === 0) {
      genRef.current = engine.advanceGeneration()
    }
    setDeviceChoice(choice)
  }, [])

  const checkForSavedPlan = useCallback((): InspectResult => {
    const engine = getPrivateSaveEngine()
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
      const engine = getPrivateSaveEngine()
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
        activateHandle(res.handle, cap, current)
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
    [deviceChoice, dropCredentials, latestSession, activateHandle],
  )

  const unlockForPreview = useCallback(
    async (passphrase: string): Promise<UnlockResult> => {
      const engine = getPrivateSaveEngine()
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
      const engine = getPrivateSaveEngine()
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
          activateHandle(preview.handle, cap, preview.session)
          return
        }
      }
      setSyncedSession(null)
      setStatus('memory')
      setError(null)
    },
    [dropCredentials, dropEntryDraft, restore, activateHandle],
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
    const engine = getPrivateSaveEngine()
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
    const engine = getPrivateSaveEngine()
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
      activateHandle(res.handle, cap, current)
      return { ok: true }
    }
    engine.revokeCapability(cap)
    setStatus(res.error === 'conflict' ? 'conflict' : 'failed')
    setError(res.error)
    return { ok: false, error: res.error }
  }, [deviceChoice, latestSession, activateHandle])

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
