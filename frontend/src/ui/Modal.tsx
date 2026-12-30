import { useCallback, type ReactNode, type RefObject } from 'react'
import styles from './Modal.module.css'

interface ModalProps {
  ref: RefObject<HTMLDialogElement | null>
  labelledBy: string
  className: string
  onClose: () => void
  children: ReactNode
}

export default function Modal({ ref, labelledBy, className, onClose, children }: ModalProps) {
  const attachDialog = useCallback((dialog: HTMLDialogElement | null) => {
    // Let showModal() focus the dialog itself before the first Tab press.
    if (dialog) dialog.autofocus = true
    ref.current = dialog
  }, [ref])

  return (
    <dialog
      ref={attachDialog}
      className={`${styles.dialog} ${className}`}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={event => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      {children}
    </dialog>
  )
}
