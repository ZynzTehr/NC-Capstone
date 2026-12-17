// src/features/resume/save-manage-views.tsx
// Manage status, unlock prompt, preview restore, delete confirmation, and switch-to-shared views.
import type { ReactElement } from 'react'
import type { usePrivateSave } from '../../app/private-save/private-save-context'
import modal from '../../design/layout/guide-dialog.module.css'
import { Btn, errorCopy, PassInput, summarizePlan, type UnlockedPreview, type UnlockState } from './save-dialog-shared'

type PrivateSaveContextValue = ReturnType<typeof usePrivateSave>

export function ManageView(props: {
  save: PrivateSaveContextValue
  draftHeld: boolean
  busy: boolean
  canPrint: boolean
  onReplaceConflict: () => void
  onLockNow: () => void
  onStartSave: () => void
  onRequestDelete: () => void
  onOpenPaper: () => void
  onRequestSwitchShared: () => void
  onKeepWorking: () => void
}): ReactElement {
  const { save, draftHeld, busy, canPrint } = props
  return (
    <>
      {save.status === 'saving' ? (
        <output className={modal.note}>Saving… Keep this tab open until your encrypted copy finishes updating.</output>
      ) : save.status === 'synced' ? (
        <output className={modal.statusOk}>
          {draftHeld
            ? 'Saved on this device · Unfinished edits in an open form are not saved yet.'
            : 'Saved on this device'}
        </output>
      ) : save.status === 'stopped' ? (
        <output className={modal.note}>
          Saving is off. Your plan stays in this tab only; closing clears this tab.
          {save.earlierCopyRemains
            ? ' An earlier encrypted copy is still stored in this browser until you delete it.'
            : ''}
        </output>
      ) : (
        <output className={modal.statusWarn}>{errorCopy(save.status === 'conflict' ? 'conflict' : save.error)}</output>
      )}
      <p className={modal.copy}>
        {save.status === 'synced'
          ? 'Closing this tab locks your saved copy. Next time, choose Open a saved plan and enter your passphrase. A browser can discard storage, so keep a paper copy too.'
          : 'Your plan remains usable in memory in this tab.'}
      </p>
      <div className={modal.actions}>
        {save.status === 'conflict' ? (
          <Btn
            kind="primary"
            label={busy ? 'Saving…' : 'Replace saved copy with this plan'}
            disabled={busy}
            onClick={props.onReplaceConflict}
          />
        ) : null}
        {save.status === 'synced' || save.status === 'saving' ? (
          <Btn kind="primary" label="Lock now" onClick={props.onLockNow} />
        ) : null}
        {save.status === 'synced' || save.status === 'saving' || save.status === 'conflict' ? (
          <Btn kind="outline" label="Stop saving" onClick={save.stopSaving} />
        ) : null}
        {save.status === 'stopped' || save.status === 'failed' ? (
          <Btn kind="primary" label="Save on this device" onClick={props.onStartSave} />
        ) : null}
        <Btn kind="outline" label="Delete saved copy from this browser" onClick={props.onRequestDelete} />
        {canPrint ? <Btn kind="outline" label="Keep a paper copy" onClick={props.onOpenPaper} /> : null}
        <Btn kind="linkBtn" label="Switch to a shared device" onClick={props.onRequestSwitchShared} />
        <Btn kind="linkBtn" label="Keep working" onClick={props.onKeepWorking} />
      </div>
    </>
  )
}

export function UnlockView(props: {
  unlockState: UnlockState
  pass: string
  busy: boolean
  onChangePass: (v: string) => void
  onSubmitUnlock: () => void
  onCancelPrompt: () => void
  onRequestDelete: () => void
  onOpenContinue: () => void
  onBackToOwn: () => void
  onKeepWorking: () => void
}): ReactElement {
  const { unlockState, pass, busy } = props
  if (unlockState === 'prompt') {
    return (
      <>
        <p className={modal.copy}>Enter your passphrase to preview your saved plan before opening.</p>
        <PassInput
          id="vault-unlock-pass"
          label="Passphrase"
          autoComplete="current-password"
          value={pass}
          disabled={busy}
          onChange={props.onChangePass}
        />
        <div className={modal.actions}>
          <Btn
            kind="primary"
            label={busy ? 'Unlocking…' : 'Unlock saved plan'}
            disabled={busy}
            onClick={props.onSubmitUnlock}
          />
          <Btn kind="linkBtn" label="Cancel" disabled={busy} onClick={props.onCancelPrompt} />
        </div>
      </>
    )
  }
  return (
    <>
      {unlockState === 'notFound' ? (
        <p className={modal.copy}>No saved plan was found in this browser.</p>
      ) : (
        <output className={modal.statusWarn}>
          {unlockState === 'unsupportedVersion'
            ? 'This saved copy uses a different version and cannot be opened here. Your current tab was not changed.'
            : unlockState === 'storageDenied'
              ? errorCopy('storageDenied')
              : 'The saved copy in this browser is damaged or too large to read. Your current tab was not changed.'}
        </output>
      )}
      <div className={modal.actions}>
        {unlockState === 'unsupportedVersion' || unlockState === 'malformed' ? (
          <Btn kind="outline" label="Delete saved copy from this browser" onClick={props.onRequestDelete} />
        ) : (
          <Btn kind="primary" label="Open from paper or a code" onClick={props.onOpenContinue} />
        )}
        <Btn
          kind="linkBtn"
          label={unlockState === 'notFound' ? 'Back' : 'Keep working'}
          onClick={unlockState === 'notFound' ? props.onBackToOwn : props.onKeepWorking}
        />
      </div>
    </>
  )
}

export function PreviewRestoreView(props: {
  unlocked: UnlockedPreview
  hasWork: boolean
  resumeAuto: boolean
  onChangeResumeAuto: (checked: boolean) => void
  onConfirmRestore: () => void
  onCancel: () => void
}): ReactElement {
  return (
    <>
      <div className={modal.previewBox}>
        <strong>Saved on {props.unlocked.savedOn}</strong>
        {summarizePlan(props.unlocked.session).map((line) => (
          <span key={line}>{line}</span>
        ))}
      </div>
      {props.hasWork ? (
        <p className={modal.statusWarn}>Opening this saved plan will replace the work currently open in this tab.</p>
      ) : null}
      <label className={modal.checkRow}>
        <input
          type="checkbox"
          checked={props.resumeAuto}
          onChange={(e) => props.onChangeResumeAuto(e.target.checked)}
        />
        <span>Keep updating my saved copy in this browser as I make changes.</span>
      </label>
      <div className={modal.actions}>
        <Btn kind="primary" label="Open this plan" onClick={props.onConfirmRestore} />
        <Btn kind="outline" label="Cancel" onClick={props.onCancel} />
      </div>
    </>
  )
}

export function ConfirmDeleteView(props: { onConfirmDelete: () => void; onCancel: () => void }): ReactElement {
  return (
    <>
      <p className={modal.copy}>
        This removes only this site’s encrypted plan from this browser. Your open tab stays untouched unless you clear
        it too.
      </p>
      <div className={modal.actions}>
        <Btn kind="primary" label="Delete saved copy now" onClick={props.onConfirmDelete} />
        <Btn kind="outline" label="Cancel" onClick={props.onCancel} />
      </div>
    </>
  )
}

export function ConfirmSwitchSharedView(props: {
  onKeepLocked: () => void
  onDeleteAndClear: () => void
  onCancel: () => void
}): ReactElement {
  return (
    <>
      <p className={modal.statusWarn}>Switching clears your visible personal plan from this tab and locks access.</p>
      <p className={modal.copy}>Your encrypted copy stays locked in this browser unless you delete it below.</p>
      <div className={modal.actions}>
        <Btn kind="primary" label="Clear this tab and keep saved copy locked" onClick={props.onKeepLocked} />
        <Btn kind="outline" label="Delete saved copy and clear this tab" onClick={props.onDeleteAndClear} />
        <Btn kind="linkBtn" label="Cancel" onClick={props.onCancel} />
      </div>
    </>
  )
}
