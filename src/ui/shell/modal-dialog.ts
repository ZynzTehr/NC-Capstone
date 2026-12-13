// src/ui/shell/modal-dialog.ts
// The foot's two dialogs, About and limits and Motion, open and close the same way (ticket 56, stage D; ticket 62). A
// dialog's text is in the page only while it is open. Closing puts focus back on the control that opened it, whether or
// not the browser does.
import { createContext, useContext, useRef, useState, type MouseEvent, type RefObject } from 'react'
import { flushSync } from 'react-dom'

/** True while a top-layer modal dialog (About and limits or Motion) is open over the active screen (PS-11). */
export const ModalOpenContext = createContext(false)

export function useModalOpen(): boolean {
  return useContext(ModalOpenContext)
}

export type ModalDialog = {
  open: boolean
  dialogRef: RefObject<HTMLDialogElement | null>
  /** The click handler of the control that opens the dialog. */
  show: (event?: MouseEvent<HTMLElement>) => void
  /** The dialog's `onClose`: it runs when the dialog has closed, by Escape or by its Close button. */
  onClose: () => void
}

export function useModalDialog(): ModalDialog {
  const [open, setOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  return {
    open,
    dialogRef,
    show: (event) => {
      opener.current = event?.currentTarget ?? null
      // The text is in the page before the dialog is shown, so focus lands on Close; a dialog the browser has just
      // closed, whose "close" has not reached the page yet, is shown again here.
      flushSync(() => setOpen(true))
      if (dialogRef.current !== null && !dialogRef.current.open) dialogRef.current.showModal()
    },
    onClose: () => {
      setOpen(false)
      const from = opener.current
      opener.current = null
      // The browser reports "close" a moment after it closes the dialog: by then it may have put focus back, and the
      // person may have moved on. Focus returns only when it is on nothing, or still in the closed dialog.
      const active = document.activeElement
      const lost = active === null || active === document.body || dialogRef.current?.contains(active) === true
      if (from !== null && from.isConnected && lost) from.focus()
    },
  }
}
