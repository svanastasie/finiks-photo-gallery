import { useEffect, useRef } from 'react'
import type { GalleryPhoto } from '../gallery/model'
import Modal from '../ui/Modal'
import PhotoComments from './PhotoComments'
import styles from './PhotoDialog.module.css'

export default function PhotoDialog({ photo, onClose }: { photo: GalleryPhoto; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  return (
    <Modal ref={dialogRef} className={styles.dialog} labelledBy="photo-comments-title" onClose={onClose}>
      <div className={styles.content}>
        <div className={styles.preview}>
          <img src={photo.url} alt={photo.alt} width={photo.width} height={photo.height} />
        </div>
        <section className={styles.discussion} aria-label="Обсуждение фотографии">
          <div className={styles.heading}>
            <h2 id="photo-comments-title">Комментарии</h2>
            <button type="button" className={styles.close} aria-label="Закрыть фото" onClick={() => dialogRef.current?.close()}>
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <PhotoComments photoFile={photo.file} />
        </section>
      </div>
    </Modal>
  )
}
