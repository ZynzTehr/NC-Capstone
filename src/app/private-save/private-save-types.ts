// src/app/private-save/private-save-types.ts
// Types, engine binding, and default no-op controller for PrivateSaveContext.
import type { LocalDate, Session } from '../../domain/types'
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

export function getPrivateSaveEngine(): PrivateSaveEngine | null {
  return boundEngine
}

export type DeviceChoice = 'undecided' | 'own' | 'shared'
export type SaveStatus = 'memory' | 'saving' | 'synced' | 'stopped' | 'failed' | 'conflict'

export type PrivateSaveController = {
  deviceChoice: DeviceChoice
  status: SaveStatus
  error: SaveError | null
  earlierCopyRemains: boolean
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

export const DEFAULT_CONTROLLER: PrivateSaveController = {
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
