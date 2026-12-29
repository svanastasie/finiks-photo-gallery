import type { ReactNode, Ref } from 'react'
import styles from './Modal.module.css'

interface ModalProps {
  ref: Ref<HTMLDialogElement>
  labelledBy: string
  className: string
  onClose: () => void
  children: ReactNode
}

export default function Modal({ ref, labelledBy, className, onClose, children }: ModalProps) {
  return (
    <dialog
      ref={ref}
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
