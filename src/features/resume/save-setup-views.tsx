// src/features/resume/save-setup-views.tsx
// Device selection, own-device consent, passphrase setup, conflict replacement, and shared-device views.
import type { ReactElement } from 'react'
import { hasCryptoSupport, MIN_PASSPHRASE_LENGTH } from '../../app/private-save/encrypted-plan'
import modal from '../../design/layout/guide-dialog.module.css'
import { Btn, errorCopy, PassInput, Row } from './save-dialog-shared'

export function DeviceView(props: {
  canPrint: boolean
  onChooseOwn: () => void
  onChooseShared: () => void
  onKeepWorking: () => void
  onOpenPaper: () => void
}): ReactElement {
  return (
    <>
      <p className={modal.copy}>
        Closing or reloading clears this tab. To come back after closing it, keep a copy first.
      </p>
      <div className={modal.choiceStack}>
        <Btn kind="primary" label="My own phone or computer" arrow onClick={props.onChooseOwn} />
        <Btn kind="outline" label="A shared or borrowed device" arrow onClick={props.onChooseShared} />
      </div>
      <div className={modal.actions}>
        <Btn kind="linkRow" label="Keep working" arrow onClick={props.onKeepWorking} />
        {props.canPrint ? <Btn kind="linkRow" label="Keep a paper copy" arrow onClick={props.onOpenPaper} /> : null}
      </div>
    </>
  )
}

export function OwnDeviceView(props: {
  isPractice: boolean
  canSavePlan: boolean
  canPrint: boolean
  consent: boolean
  onChangeConsent: (checked: boolean) => void
  onContinuePassphrase: () => void
  onStartLookup: () => void
  onRequestDelete: () => void
  onOpenPaper: () => void
  onChangeDevice: () => void
  onKeepWorking: () => void
}): ReactElement {
  const {
    isPractice,
    canSavePlan,
    canPrint,
    consent,
    onChangeConsent,
    onContinuePassphrase,
    onStartLookup,
    onRequestDelete,
    onOpenPaper,
    onChangeDevice,
    onKeepWorking,
  } = props
  return (
    <>
      {isPractice ? (
        <p className={modal.note}>
          Practice examples stay in this tab only and are never saved to this browser. Clear the example to save your
          own plan, or unlock your saved plan below.
        </p>
      ) : !canSavePlan ? (
        <p className={modal.copy}>Start your plan first to save a copy here, or look for a saved plan below.</p>
      ) : (
        <>
          <p className={modal.copy}>
            This browser can keep an encrypted copy and update it after changes. You can turn saving off or delete it
            here anytime. Anyone with your passphrase and device, or looking at your unlocked screen, can read it. There
            is no reset if you forget the passphrase or clear browser data.
          </p>
          <p className={modal.note}>
            Saves plan dates, balances, bills, expected pay, withdrawals, hardship terms and checklist status. Excludes
            Wren chats, unfinished drafts, practice examples, camera scans and free-text notes.
          </p>
          {!hasCryptoSupport() ? (
            <output className={modal.statusWarn}>{errorCopy('noCrypto')}</output>
          ) : (
            <>
              <label className={modal.checkRow}>
                <input type="checkbox" checked={consent} onChange={(e) => onChangeConsent(e.target.checked)} />
                <span>Save my plan in this browser on my own device.</span>
              </label>
              <div className={modal.actions}>
                <Btn
                  kind="primary"
                  label="Continue to passphrase"
                  arrow
                  disabled={!consent}
                  onClick={onContinuePassphrase}
                />
                <Btn kind="linkBtn" label="Keep working without saving" onClick={onKeepWorking} />
              </div>
            </>
          )}
        </>
      )}
      <div className={modal.rows}>
        <Row
          title="Look for my saved plan on this device"
          sub="Checks this browser only when pressed, then asks for your passphrase."
          onClick={onStartLookup}
        />
        <Row
          title="Delete saved copy from this browser"
          sub="Works without unlocking. Removes only this site’s encrypted record."
          onClick={onRequestDelete}
        />
      </div>
      <div className={modal.actions}>
        {canPrint ? <Btn kind="outline" label="Keep a paper copy" onClick={onOpenPaper} /> : null}
        <Btn kind="linkBtn" label="Change device choice" onClick={onChangeDevice} />
        {!canSavePlan ? <Btn kind="linkBtn" label="Keep working without saving" onClick={onKeepWorking} /> : null}
      </div>
    </>
  )
}

export function PassphraseView(props: {
  pass: string
  confirmPass: string
  busy: boolean
  onChangePass: (v: string) => void
  onChangeConfirm: (v: string) => void
  onSubmit: () => void
  onKeepWorking: () => void
}): ReactElement {
  return (
    <>
      <p className={modal.copy}>
        Choose a new passphrase (at least {MIN_PASSPHRASE_LENGTH} characters). Never use a login from another account.
      </p>
      <PassInput
        id="vault-pass"
        label="New passphrase"
        autoComplete="new-password"
        value={props.pass}
        disabled={props.busy}
        onChange={props.onChangePass}
      />
      <PassInput
        id="vault-confirm"
        label="Confirm passphrase"
        autoComplete="new-password"
        value={props.confirmPass}
        disabled={props.busy}
        onChange={props.onChangeConfirm}
      />
      <div className={modal.actions}>
        <Btn
          kind="primary"
          label={props.busy ? 'Saving…' : 'Save my plan'}
          disabled={props.busy}
          onClick={props.onSubmit}
        />
        <Btn kind="linkBtn" label="Keep working without saving" disabled={props.busy} onClick={props.onKeepWorking} />
      </div>
    </>
  )
}

export function ExistsConflictView(props: {
  busy: boolean
  onReplace: () => void
  onUnlockInstead: () => void
  onKeepWorking: () => void
}): ReactElement {
  return (
    <>
      <p className={modal.statusWarn}>An encrypted plan is already stored in this browser. Nothing was overwritten.</p>
      <p className={modal.copy}>Unlock that saved plan first, or replace it with the plan open in this tab.</p>
      <div className={modal.actions}>
        <Btn
          kind="primary"
          label={props.busy ? 'Saving…' : 'Replace saved copy with this plan'}
          disabled={props.busy}
          onClick={props.onReplace}
        />
        <Btn
          kind="outline"
          label="Unlock the saved plan instead"
          disabled={props.busy}
          onClick={props.onUnlockInstead}
        />
        <Btn kind="linkBtn" label="Keep working without saving" disabled={props.busy} onClick={props.onKeepWorking} />
      </div>
    </>
  )
}

export function SharedDeviceView(props: {
  canPrint: boolean
  hasWork: boolean
  onOpenPaper: () => void
  onClearTab: () => void
  onChangeDevice: () => void
  onKeepWorking: () => void
}): ReactElement {
  return (
    <>
      <p className={modal.copy}>Closing this tab clears your work. Write down what you need or print a copy.</p>
      <p className={modal.note}>
        Shared mode never checks, opens, changes or deletes browser storage. Watch shared printers and collect every
        page you print.
      </p>
      {props.canPrint || props.hasWork ? (
        <div className={modal.choiceStack}>
          {props.canPrint ? <Btn kind="primary" label="Keep a paper copy" arrow onClick={props.onOpenPaper} /> : null}
          {props.hasWork ? <Btn kind="outline" label="Clear this tab" arrow onClick={props.onClearTab} /> : null}
        </div>
      ) : null}
      <div className={modal.actions}>
        <Btn kind="linkRow" label="Change device choice" arrow onClick={props.onChangeDevice} />
        <Btn kind="linkRow" label="Keep working" arrow onClick={props.onKeepWorking} />
      </div>
    </>
  )
}
