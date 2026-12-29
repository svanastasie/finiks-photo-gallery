import { useRef } from 'react'
import { galleryPhotoUrl } from '../gallery/manifest'
import Modal from '../ui/Modal'
import styles from './AboutDialog.module.css'

export default function AboutDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  function close() {
    dialogRef.current?.close()
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        О котике
      </button>
      <Modal
        ref={dialogRef}
        className={styles.dialog}
        labelledBy="about-title"
        onClose={() => triggerRef.current?.focus({ preventScroll: true })}
      >
        <button type="button" className={styles.close} aria-label="Закрыть окно" onClick={close}>
          <span aria-hidden="true">×</span>
        </button>
        <div className={styles.content}>
          <div className={styles.portrait}>
            <img
              src={galleryPhotoUrl('img_8795.webp')}
              alt="Портрет Финика на подоконнике"
              width={787}
              height={1050}
              loading="lazy"
            />
          </div>
          <div className={styles.story}>
            <div>
              <h2 id="about-title" className={styles.title}>Финик</h2>
              <p className={styles.dates}>
                <time dateTime="2016-06-07">07.06.2016</time> — <time dateTime="2026-09-18">18.09.2026</time>
              </p>
            </div>
            <div className={styles.text}>
              <p>Финик был нашим любимым котиком и лучиком света! Эта фотогалерея хранит самые разные моменты его жизни: детство, любовь к коробкам, учебу вместе со мной и смешные выходки</p>
              <p>Мне захотелось собрать все эти фотографии в одном месте, чтобы воспоминания о Финике всегда были рядом</p>
            </div>
            <button type="button" className={styles.returnButton} onClick={close}>
              Вернуться к фотографиям
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}
