// src/features/resume/save-options-dialog.tsx
// Consent-gated device choice, encrypted personal-device save, unlock preview, lock, stop,
// delete-without-unlock, and shared-device flows (docs/third-build/PRIVATE-SAVE.md & PRIVACY.md).
import { useState, type ReactElement, type RefObject } from 'react'
import { useDraftHeld } from '../../app/memory'
import * as encryptedPlan from '../../app/private-save/encrypted-plan'
import { MIN_PASSPHRASE_LENGTH } from '../../app/private-save/encrypted-plan'
import { bindPrivateSaveEngine, usePrivateSave } from '../../app/private-save/private-save-context'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { GuideDialog } from '../../design/layout/guide-dialog'
import modal from '../../design/layout/guide-dialog.module.css'
import { isEmptySession, toForecastInput, toReturnValues } from '../../domain'
import {
  dialogTitleFor,
  errorCopy,
  type SaveDialogView,
  type UnlockedPreview,
  type UnlockState,
} from './save-dialog-shared'
import {
  ConfirmDeleteView,
  ConfirmSwitchSharedView,
  ManageView,
  PreviewRestoreView,
  UnlockView,
} from './save-manage-views'
import { DeviceView, ExistsConflictView, OwnDeviceView, PassphraseView, SharedDeviceView } from './save-setup-views'

bindPrivateSaveEngine(encryptedPlan)

export function SaveOptionsDialog(props: {
  open: boolean
  dialogRef: RefObject<HTMLDialogElement | null>
  onClose: () => void
}): ReactElement {
  if (!props.open) {
    return (
      <GuideDialog
        open={false}
        dialogRef={props.dialogRef}
        title="Save options"
        titleId="save-options-title"
        onClose={props.onClose}
        compact
      >
        <div />
      </GuideDialog>
    )
  }
  return <SaveOptionsOpen dialogRef={props.dialogRef} onClose={props.onClose} />
}

function SaveOptionsOpen(props: { dialogRef: RefObject<HTMLDialogElement | null>; onClose: () => void }): ReactElement {
  const { dialogRef, onClose } = props
  const { session } = useSession()
  const draftHeld = useDraftHeld()
  const navigate = useNavigate()
  const save = usePrivateSave()

  const [view, setView] = useState<SaveDialogView>(() =>
    save.status !== 'memory'
      ? 'manage'
      : save.deviceChoice === 'shared'
        ? 'shared'
        : save.deviceChoice === 'own'
          ? 'own'
          : 'device',
  )
  const [consent, setConsent] = useState(false)
  const [pass, setPass] = useState('')
  const [confirmPass, setConfirmPass] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [unlockState, setUnlockState] = useState<UnlockState>('prompt')
  const [unlocked, setUnlocked] = useState<UnlockedPreview | null>(null)
  const [resumeAuto, setResumeAuto] = useState(false)

  const closeClean = (): void => {
    setPass('')
    setConfirmPass('')
    setConsent(false)
    setUnlocked(null)
    setResumeAuto(false)
    setFormError(null)
    setNotice(null)
    setBusy(false)
    onClose()
  }
  const openPaper = (): void => {
    closeClean()
    navigate('week-sheet')
  }

  const canPrint = toReturnValues(session) !== null
  const hasWork = !isEmptySession(session) || draftHeld
  const isPractice = session.fictional !== null
  const canSavePlan = !isEmptySession(session) && !isPractice

  const submitPass = async (allowReplace: boolean): Promise<void> => {
    setFormError(null)
    if (!allowReplace) {
      if (pass.length < MIN_PASSPHRASE_LENGTH) return setFormError(`Use at least ${MIN_PASSPHRASE_LENGTH} characters.`)
      if (pass !== confirmPass) return setFormError('Passphrases do not match.')
    }
    setBusy(true)
    const result = await save.setupSave(pass, allowReplace)
    setBusy(false)
    if (result.ok) {
      setPass('')
      setConfirmPass('')
      setConsent(false)
      setView('manage')
    } else if (result.error === 'exists') {
      setView('existsConflict')
    } else {
      setPass('')
      setConfirmPass('')
      setFormError(errorCopy(result.error))
    }
  }

  const startLookup = (): void => {
    setFormError(null)
    setNotice(null)
    const inspected = save.checkForSavedPlan()
    setUnlockState(
      !inspected.ok
        ? 'storageDenied'
        : !inspected.exists
          ? 'notFound'
          : inspected.status === 'unsupportedVersion'
            ? 'unsupportedVersion'
            : inspected.status === 'valid'
              ? 'prompt'
              : 'malformed',
    )
    setPass('')
    setView('unlock')
  }

  const submitUnlock = async (): Promise<void> => {
    setFormError(null)
    if (pass.length === 0) return setFormError('Enter your passphrase.')
    setBusy(true)
    const phrase = pass
    setPass('')
    const res = await save.unlockForPreview(phrase)
    setBusy(false)
    if (res.ok) {
      setUnlocked({ session: res.session, savedOn: res.savedOn, handle: res.handle })
      setResumeAuto(false)
      setView('previewRestore')
    } else if (res.error === 'unsupportedVersion' || res.error === 'notFound') {
      setUnlockState(res.error)
    } else if (res.error === 'oversized' || res.error === 'malformed') {
      setUnlockState('malformed')
    } else if (res.error === 'storageDenied' || res.error === 'noCrypto') {
      setFormError(errorCopy(res.error))
    } else {
      setFormError(
        'That passphrase did not unlock this saved plan. Check your passphrase and try again, or use a paper copy.',
      )
    }
  }

  return (
    <GuideDialog
      open
      dialogRef={dialogRef}
      title={dialogTitleFor(view, save.status)}
      titleId="save-options-title"
      onClose={closeClean}
      compact
    >
      <div className={modal.stack}>
        {notice !== null ? <output className={modal.statusOk}>{notice}</output> : null}
        {formError !== null ? <output className={modal.statusWarn}>{formError}</output> : null}

        {view === 'device' ? (
          <DeviceView
            canPrint={canPrint}
            onChooseOwn={() => {
              save.chooseDevice('own')
              setConsent(false)
              setFormError(null)
              setNotice(null)
              setView('own')
            }}
            onChooseShared={() => {
              save.chooseDevice('shared')
              setFormError(null)
              setNotice(null)
              setView('shared')
            }}
            onKeepWorking={closeClean}
            onOpenPaper={openPaper}
          />
        ) : null}

        {view === 'own' ? (
          <OwnDeviceView
            isPractice={isPractice}
            canSavePlan={canSavePlan}
            canPrint={canPrint}
            consent={consent}
            onChangeConsent={(checked) => {
              setConsent(checked)
              setFormError(null)
            }}
            onContinuePassphrase={() => {
              setPass('')
              setConfirmPass('')
              setFormError(null)
              setView('passphrase')
            }}
            onStartLookup={startLookup}
            onRequestDelete={() => {
              setFormError(null)
              setNotice(null)
              setView('confirmDelete')
            }}
            onOpenPaper={openPaper}
            onChangeDevice={() => {
              setConsent(false)
              setFormError(null)
              setView('device')
            }}
            onKeepWorking={closeClean}
          />
        ) : null}

        {view === 'passphrase' ? (
          <PassphraseView
            pass={pass}
            confirmPass={confirmPass}
            busy={busy}
            onChangePass={(v) => {
              setPass(v)
              setFormError(null)
            }}
            onChangeConfirm={(v) => {
              setConfirmPass(v)
              setFormError(null)
            }}
            onSubmit={() => void submitPass(false)}
            onKeepWorking={closeClean}
          />
        ) : null}

        {view === 'existsConflict' ? (
          <ExistsConflictView
            busy={busy}
            onReplace={() => void submitPass(true)}
            onUnlockInstead={() => {
              setPass('')
              setConfirmPass('')
              setUnlockState('prompt')
              setView('unlock')
            }}
            onKeepWorking={closeClean}
          />
        ) : null}

        {view === 'manage' ? (
          <ManageView
            save={save}
            draftHeld={draftHeld}
            busy={busy}
            canPrint={canPrint}
            onReplaceConflict={() => {
              setBusy(true)
              void save.replaceAfterConflict().then((res) => {
                setBusy(false)
                if (!res.ok) setFormError(errorCopy(res.error))
              })
            }}
            onLockNow={() => {
              save.lockNow()
              closeClean()
              navigate('start')
            }}
            onStartSave={() => {
              setConsent(false)
              setFormError(null)
              setView('own')
            }}
            onRequestDelete={() => {
              setFormError(null)
              setView('confirmDelete')
            }}
            onOpenPaper={openPaper}
            onRequestSwitchShared={() => {
              setFormError(null)
              setView('confirmSwitchShared')
            }}
            onKeepWorking={closeClean}
          />
        ) : null}

        {view === 'unlock' ? (
          <UnlockView
            unlockState={unlockState}
            pass={pass}
            busy={busy}
            onChangePass={(v) => {
              setPass(v)
              setFormError(null)
            }}
            onSubmitUnlock={() => void submitUnlock()}
            onCancelPrompt={() => {
              setPass('')
              setFormError(null)
              setView('own')
            }}
            onRequestDelete={() => setView('confirmDelete')}
            onOpenContinue={() => {
              closeClean()
              navigate('continue')
            }}
            onBackToOwn={() => setView('own')}
            onKeepWorking={closeClean}
          />
        ) : null}

        {view === 'previewRestore' && unlocked !== null ? (
          <PreviewRestoreView
            unlocked={unlocked}
            hasWork={hasWork}
            resumeAuto={resumeAuto}
            onChangeResumeAuto={setResumeAuto}
            onConfirmRestore={() => {
              const target = toForecastInput(unlocked.session) !== null ? 'picture' : 'enter'
              save.confirmRestore(unlocked, resumeAuto)
              closeClean()
              navigate(target)
            }}
            onCancel={closeClean}
          />
        ) : null}

        {view === 'confirmDelete' ? (
          <ConfirmDeleteView
            onConfirmDelete={() => {
              setFormError(null)
              const res = save.deleteSavedCopy()
              if (res.ok) {
                setNotice('Saved copy deleted from this browser.')
                setView('own')
              } else {
                setFormError(
                  'Could not delete the saved copy from this browser. Check your browser’s site data settings.',
                )
              }
            }}
            onCancel={() => {
              setFormError(null)
              setView(save.status === 'synced' || save.status === 'stopped' ? 'manage' : 'own')
            }}
          />
        ) : null}

        {view === 'shared' ? (
          <SharedDeviceView
            canPrint={canPrint}
            hasWork={hasWork}
            onOpenPaper={openPaper}
            onClearTab={() => {
              closeClean()
              navigate('clear')
            }}
            onChangeDevice={() => setView('device')}
            onKeepWorking={closeClean}
          />
        ) : null}

        {view === 'confirmSwitchShared' ? (
          <ConfirmSwitchSharedView
            onKeepLocked={() => {
              save.switchToShared(false)
              closeClean()
              navigate('start')
            }}
            onDeleteAndClear={() => {
              const res = save.switchToShared(true)
              if (res.ok) {
                closeClean()
                navigate('start')
              } else {
                setFormError('Could not delete the saved copy from this browser. Nothing was cleared yet.')
              }
            }}
            onCancel={() => setView('manage')}
          />
        ) : null}
      </div>
    </GuideDialog>
  )
}
