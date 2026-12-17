// src/features/resume/save-options-dialog.tsx
// Consent-gated device choice, encrypted personal-device save, unlock preview, lock, stop,
// delete-without-unlock, and shared-device flows (docs/third-build/PRIVATE-SAVE.md & PRIVACY.md).
import { useState, type ReactElement, type RefObject } from 'react'
import {
  formatAmount,
  isEmptySession,
  toForecastInput,
  toReturnValues,
  type LocalDate,
  type Session,
} from '../../domain'
import * as encryptedPlan from '../../app/private-save/encrypted-plan'
import {
  hasCryptoSupport,
  MIN_PASSPHRASE_LENGTH,
  type SaveError,
  type VaultHandle,
} from '../../app/private-save/encrypted-plan'
import { bindPrivateSaveEngine, usePrivateSave } from '../../app/private-save/private-save-context'

bindPrivateSaveEngine(encryptedPlan)
import { useDraftHeld } from '../../app/memory'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { GuideDialog } from '../../design/layout/guide-dialog'
import modal from '../../design/layout/guide-dialog.module.css'
import { GuideIcon } from '../../design/layout/guide-icons'

type View =
  | 'device'
  | 'own'
  | 'passphrase'
  | 'existsConflict'
  | 'manage'
  | 'unlock'
  | 'previewRestore'
  | 'confirmDelete'
  | 'shared'
  | 'confirmSwitchShared'

type UnlockState = 'prompt' | 'notFound' | 'unsupportedVersion' | 'malformed' | 'storageDenied'
type UnlockedPreview = { session: Session; savedOn: LocalDate; handle: VaultHandle }

const STAY_IN_MEMORY = ' Your work is still open in this tab — keep a paper copy instead.'
const ERROR_COPY: Partial<Record<SaveError, string>> = {
  noCrypto: `This browser does not support encrypted saving here.${STAY_IN_MEMORY}`,
  quotaExceeded: `Browser storage is full, so your encrypted copy could not be saved.${STAY_IN_MEMORY}`,
  storageDenied: `This browser blocked saving to local storage.${STAY_IN_MEMORY}`,
  conflict: 'Another tab changed or deleted the saved copy in this browser. Your current plan is still open in memory.',
  practiceBlocked: 'Practice examples stay in this tab only and are never saved to this browser.',
}
const errorCopy = (err: SaveError | null): string =>
  (err !== null ? ERROR_COPY[err] : undefined) ?? `Your encrypted copy could not be saved right now.${STAY_IN_MEMORY}`

function summarizePlan(session: Session): string[] {
  const lines: string[] = []
  if (session.plan !== null) lines.push(`Plan starts ${session.plan.start} (${session.plan.lengthDays} days)`)
  if (session.snapshot !== null) {
    lines.push(`Cash: ${formatAmount(session.snapshot.cash)} · Card: ${formatAmount(session.snapshot.card.amount)}`)
  }
  if (session.costs.length > 0) lines.push(`${session.costs.length} ${session.costs.length === 1 ? 'cost' : 'costs'}`)
  const n = (session.income !== null ? 1 : 0) + (session.moreIncome?.length ?? 0)
  if (n > 0) lines.push(`${n} expected pay`)
  return lines.length > 0 ? lines : ['Started plan in memory']
}

function Row(props: { title: string; sub: string; onClick: () => void }): ReactElement {
  return (
    <button type="button" className={modal.row} onClick={props.onClick}>
      <span>
        <strong>{props.title}</strong>
        <small>{props.sub}</small>
      </span>
      <GuideIcon name="next" size={20} />
    </button>
  )
}

function Btn(props: {
  kind: 'primary' | 'outline' | 'linkBtn' | 'linkRow'
  label: string
  disabled?: boolean
  arrow?: boolean
  onClick: () => void
}): ReactElement {
  const cls =
    props.kind === 'primary'
      ? modal.primary
      : props.kind === 'outline'
        ? modal.outline
        : props.kind === 'linkRow'
          ? modal.linkRow
          : modal.linkBtn
  return (
    <button type="button" className={cls} disabled={props.disabled} onClick={props.onClick}>
      <span>{props.label}</span>
      {props.arrow === true ? <GuideIcon name="next" size={18} /> : null}
    </button>
  )
}

function PassInput(props: {
  id: string
  label: string
  autoComplete: 'new-password' | 'current-password'
  value: string
  disabled: boolean
  onChange: (value: string) => void
}): ReactElement {
  return (
    <div className={modal.field}>
      <label htmlFor={props.id} className={modal.fieldLabel}>
        {props.label}
      </label>
      <input
        id={props.id}
        type="password"
        autoComplete={props.autoComplete}
        className={modal.textInput}
        value={props.value}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </div>
  )
}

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

  const [view, setView] = useState<View>(() =>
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

  const titles: Record<View, string> = {
    device: 'Whose device is this?',
    own: 'Save on this device?',
    passphrase: 'Create a passphrase',
    existsConflict: 'A saved plan is already here',
    manage:
      save.status === 'saving'
        ? 'Saving…'
        : save.status === 'synced'
          ? 'Saved on this device'
          : save.status === 'conflict'
            ? 'Saved copy changed'
            : save.status === 'failed'
              ? 'Could not save on this device'
              : 'Saving is off',
    unlock: 'Open your saved plan',
    previewRestore: 'Review your saved plan',
    confirmDelete: 'Delete saved copy from this browser?',
    shared: 'Shared or borrowed device',
    confirmSwitchShared: 'Switch to a shared device?',
  }

  return (
    <GuideDialog
      open
      dialogRef={dialogRef}
      title={titles[view]}
      titleId="save-options-title"
      onClose={closeClean}
      compact
    >
      <div className={modal.stack}>
        {notice !== null ? <output className={modal.statusOk}>{notice}</output> : null}
        {formError !== null ? <output className={modal.statusWarn}>{formError}</output> : null}

        {view === 'device' ? (
          <>
            <p className={modal.copy}>
              Closing or reloading clears this tab. To come back after closing it, keep a copy first.
            </p>
            <div className={modal.choiceStack}>
              <Btn
                kind="primary"
                label="My own phone or computer"
                arrow
                onClick={() => {
                  save.chooseDevice('own')
                  setConsent(false)
                  setFormError(null)
                  setNotice(null)
                  setView('own')
                }}
              />
              <Btn
                kind="outline"
                label="A shared or borrowed device"
                arrow
                onClick={() => {
                  save.chooseDevice('shared')
                  setFormError(null)
                  setNotice(null)
                  setView('shared')
                }}
              />
            </div>
            <div className={modal.actions}>
              <Btn kind="linkRow" label="Keep working" arrow onClick={closeClean} />
              {canPrint ? <Btn kind="linkRow" label="Keep a paper copy" arrow onClick={openPaper} /> : null}
            </div>
          </>
        ) : null}

        {view === 'own' ? (
          <>
            {isPractice ? (
              <p className={modal.note}>
                Practice examples stay in this tab only and are never saved to this browser. Clear the example to save
                your own plan, or unlock your saved plan below.
              </p>
            ) : !canSavePlan ? (
              <p className={modal.copy}>Start your plan first to save a copy here, or look for a saved plan below.</p>
            ) : (
              <>
                <p className={modal.copy}>
                  This browser can keep an encrypted copy and update it after changes. You can turn saving off or delete
                  it here anytime. Anyone with your passphrase and device, or looking at your unlocked screen, can read
                  it. There is no reset if you forget the passphrase or clear browser data.
                </p>
                <p className={modal.note}>
                  Saves plan dates, balances, bills, expected pay, withdrawals, hardship terms and checklist status.
                  Excludes Wren chats, unfinished drafts, practice examples, camera scans and free-text notes.
                </p>
                {!hasCryptoSupport() ? (
                  <output className={modal.statusWarn}>{errorCopy('noCrypto')}</output>
                ) : (
                  <>
                    <label className={modal.checkRow}>
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => {
                          setConsent(e.target.checked)
                          setFormError(null)
                        }}
                      />
                      <span>Save my plan in this browser on my own device.</span>
                    </label>
                    <div className={modal.actions}>
                      <Btn
                        kind="primary"
                        label="Continue to passphrase"
                        arrow
                        disabled={!consent}
                        onClick={() => {
                          setPass('')
                          setConfirmPass('')
                          setFormError(null)
                          setView('passphrase')
                        }}
                      />
                      <Btn kind="linkBtn" label="Keep working without saving" onClick={closeClean} />
                    </div>
                  </>
                )}
              </>
            )}
            <div className={modal.rows}>
              <Row
                title="Look for my saved plan on this device"
                sub="Checks this browser only when pressed, then asks for your passphrase."
                onClick={startLookup}
              />
              <Row
                title="Delete saved copy from this browser"
                sub="Works without unlocking. Removes only this site’s encrypted record."
                onClick={() => {
                  setFormError(null)
                  setNotice(null)
                  setView('confirmDelete')
                }}
              />
            </div>
            <div className={modal.actions}>
              {canPrint ? <Btn kind="outline" label="Keep a paper copy" onClick={openPaper} /> : null}
              <Btn
                kind="linkBtn"
                label="Change device choice"
                onClick={() => {
                  setConsent(false)
                  setFormError(null)
                  setView('device')
                }}
              />
              {!canSavePlan ? <Btn kind="linkBtn" label="Keep working without saving" onClick={closeClean} /> : null}
            </div>
          </>
        ) : null}

        {view === 'passphrase' ? (
          <>
            <p className={modal.copy}>
              Choose a new passphrase (at least {MIN_PASSPHRASE_LENGTH} characters). Never use a login from another
              account.
            </p>
            <PassInput
              id="vault-pass"
              label="New passphrase"
              autoComplete="new-password"
              value={pass}
              disabled={busy}
              onChange={(v) => {
                setPass(v)
                setFormError(null)
              }}
            />
            <PassInput
              id="vault-confirm"
              label="Confirm passphrase"
              autoComplete="new-password"
              value={confirmPass}
              disabled={busy}
              onChange={(v) => {
                setConfirmPass(v)
                setFormError(null)
              }}
            />
            <div className={modal.actions}>
              <Btn
                kind="primary"
                label={busy ? 'Saving…' : 'Save my plan'}
                disabled={busy}
                onClick={() => void submitPass(false)}
              />
              <Btn kind="linkBtn" label="Keep working without saving" disabled={busy} onClick={closeClean} />
            </div>
          </>
        ) : null}

        {view === 'existsConflict' ? (
          <>
            <p className={modal.statusWarn}>
              An encrypted plan is already stored in this browser. Nothing was overwritten.
            </p>
            <p className={modal.copy}>Unlock that saved plan first, or replace it with the plan open in this tab.</p>
            <div className={modal.actions}>
              <Btn
                kind="primary"
                label={busy ? 'Saving…' : 'Replace saved copy with this plan'}
                disabled={busy}
                onClick={() => void submitPass(true)}
              />
              <Btn
                kind="outline"
                label="Unlock the saved plan instead"
                disabled={busy}
                onClick={() => {
                  setPass('')
                  setConfirmPass('')
                  setUnlockState('prompt')
                  setView('unlock')
                }}
              />
              <Btn kind="linkBtn" label="Keep working without saving" disabled={busy} onClick={closeClean} />
            </div>
          </>
        ) : null}

        {view === 'manage' ? (
          <>
            {save.status === 'saving' ? (
              <output className={modal.note}>
                Saving… Keep this tab open until your encrypted copy finishes updating.
              </output>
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
              <output className={modal.statusWarn}>
                {errorCopy(save.status === 'conflict' ? 'conflict' : save.error)}
              </output>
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
                  onClick={() => {
                    setBusy(true)
                    void save.replaceAfterConflict().then((res) => {
                      setBusy(false)
                      if (!res.ok) setFormError(errorCopy(res.error))
                    })
                  }}
                />
              ) : null}
              {save.status === 'synced' || save.status === 'saving' ? (
                <Btn
                  kind="primary"
                  label="Lock now"
                  onClick={() => {
                    save.lockNow()
                    closeClean()
                    navigate('start')
                  }}
                />
              ) : null}
              {save.status === 'synced' || save.status === 'saving' || save.status === 'conflict' ? (
                <Btn kind="outline" label="Stop saving" onClick={save.stopSaving} />
              ) : null}
              {save.status === 'stopped' || save.status === 'failed' ? (
                <Btn
                  kind="primary"
                  label="Save on this device"
                  onClick={() => {
                    setConsent(false)
                    setFormError(null)
                    setView('own')
                  }}
                />
              ) : null}
              <Btn
                kind="outline"
                label="Delete saved copy from this browser"
                onClick={() => {
                  setFormError(null)
                  setView('confirmDelete')
                }}
              />
              {canPrint ? <Btn kind="outline" label="Keep a paper copy" onClick={openPaper} /> : null}
              <Btn
                kind="linkBtn"
                label="Switch to a shared device"
                onClick={() => {
                  setFormError(null)
                  setView('confirmSwitchShared')
                }}
              />
              <Btn kind="linkBtn" label="Keep working" onClick={closeClean} />
            </div>
          </>
        ) : null}

        {view === 'unlock' ? (
          unlockState === 'prompt' ? (
            <>
              <p className={modal.copy}>Enter your passphrase to preview your saved plan before opening.</p>
              <PassInput
                id="vault-unlock-pass"
                label="Passphrase"
                autoComplete="current-password"
                value={pass}
                disabled={busy}
                onChange={(v) => {
                  setPass(v)
                  setFormError(null)
                }}
              />
              <div className={modal.actions}>
                <Btn
                  kind="primary"
                  label={busy ? 'Unlocking…' : 'Unlock saved plan'}
                  disabled={busy}
                  onClick={() => void submitUnlock()}
                />
                <Btn
                  kind="linkBtn"
                  label="Cancel"
                  disabled={busy}
                  onClick={() => {
                    setPass('')
                    setFormError(null)
                    setView('own')
                  }}
                />
              </div>
            </>
          ) : (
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
                  <Btn
                    kind="outline"
                    label="Delete saved copy from this browser"
                    onClick={() => setView('confirmDelete')}
                  />
                ) : (
                  <Btn
                    kind="primary"
                    label="Open from paper or a code"
                    onClick={() => {
                      closeClean()
                      navigate('continue')
                    }}
                  />
                )}
                <Btn
                  kind="linkBtn"
                  label={unlockState === 'notFound' ? 'Back' : 'Keep working'}
                  onClick={unlockState === 'notFound' ? () => setView('own') : closeClean}
                />
              </div>
            </>
          )
        ) : null}

        {view === 'previewRestore' && unlocked !== null ? (
          <>
            <div className={modal.previewBox}>
              <strong>Saved on {unlocked.savedOn}</strong>
              {summarizePlan(unlocked.session).map((line) => (
                <span key={line}>{line}</span>
              ))}
            </div>
            {hasWork ? (
              <p className={modal.statusWarn}>
                Opening this saved plan will replace the work currently open in this tab.
              </p>
            ) : null}
            <label className={modal.checkRow}>
              <input type="checkbox" checked={resumeAuto} onChange={(e) => setResumeAuto(e.target.checked)} />
              <span>Keep updating my saved copy in this browser as I make changes.</span>
            </label>
            <div className={modal.actions}>
              <Btn
                kind="primary"
                label="Open this plan"
                onClick={() => {
                  const target = toForecastInput(unlocked.session) !== null ? 'picture' : 'enter'
                  save.confirmRestore(unlocked, resumeAuto)
                  closeClean()
                  navigate(target)
                }}
              />
              <Btn kind="outline" label="Cancel" onClick={closeClean} />
            </div>
          </>
        ) : null}

        {view === 'confirmDelete' ? (
          <>
            <p className={modal.copy}>
              This removes only this site’s encrypted plan from this browser. Your open tab stays untouched unless you
              clear it too.
            </p>
            <div className={modal.actions}>
              <Btn
                kind="primary"
                label="Delete saved copy now"
                onClick={() => {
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
              />
              <Btn
                kind="outline"
                label="Cancel"
                onClick={() => {
                  setFormError(null)
                  setView(save.status === 'synced' || save.status === 'stopped' ? 'manage' : 'own')
                }}
              />
            </div>
          </>
        ) : null}

        {view === 'shared' ? (
          <>
            <p className={modal.copy}>Closing this tab clears your work. Write down what you need or print a copy.</p>
            <p className={modal.note}>
              Shared mode never checks, opens, changes or deletes browser storage. Watch shared printers and collect
              every page you print.
            </p>
            {canPrint || hasWork ? (
              <div className={modal.choiceStack}>
                {canPrint ? <Btn kind="primary" label="Keep a paper copy" arrow onClick={openPaper} /> : null}
                {hasWork ? (
                  <Btn
                    kind="outline"
                    label="Clear this tab"
                    arrow
                    onClick={() => {
                      closeClean()
                      navigate('clear')
                    }}
                  />
                ) : null}
              </div>
            ) : null}
            <div className={modal.actions}>
              <Btn kind="linkRow" label="Change device choice" arrow onClick={() => setView('device')} />
              <Btn kind="linkRow" label="Keep working" arrow onClick={closeClean} />
            </div>
          </>
        ) : null}

        {view === 'confirmSwitchShared' ? (
          <>
            <p className={modal.statusWarn}>
              Switching clears your visible personal plan from this tab and locks access.
            </p>
            <p className={modal.copy}>Your encrypted copy stays locked in this browser unless you delete it below.</p>
            <div className={modal.actions}>
              <Btn
                kind="primary"
                label="Clear this tab and keep saved copy locked"
                onClick={() => {
                  save.switchToShared(false)
                  closeClean()
                  navigate('start')
                }}
              />
              <Btn
                kind="outline"
                label="Delete saved copy and clear this tab"
                onClick={() => {
                  const res = save.switchToShared(true)
                  if (res.ok) {
                    closeClean()
                    navigate('start')
                  } else {
                    setFormError('Could not delete the saved copy from this browser. Nothing was cleared yet.')
                  }
                }}
              />
              <Btn kind="linkBtn" label="Cancel" onClick={() => setView('manage')} />
            </div>
          </>
        ) : null}
      </div>
    </GuideDialog>
  )
}
