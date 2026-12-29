import { useRef, useState } from 'react'
import PhotoDialog from '../photo/PhotoDialog'
import PhotoGrid, { PhotoGridSkeleton } from './PhotoGrid'
import { filterGallery, galleryFilters, photoCountLabel, type GalleryFilter, type GalleryPhoto } from './model'
import { useGallery } from './useGallery'
import styles from './Gallery.module.css'

export default function Gallery() {
  const { gallery, retryGallery } = useGallery()
  const [filter, setFilter] = useState<GalleryFilter>('all')
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhoto | null>(null)
  const photoTrigger = useRef<HTMLButtonElement>(null)
  const visibleColumns = gallery.status === 'ready' ? filterGallery(gallery.columns, filter) : []
  const visibleCount = visibleColumns.reduce((count, column) => count + column.length, 0)

  function openPhoto(photo: GalleryPhoto, trigger: HTMLButtonElement) {
    photoTrigger.current = trigger
    setSelectedPhoto(photo)
  }

  function closePhoto() {
    setSelectedPhoto(null)
    photoTrigger.current?.focus({ preventScroll: true })
  }

  return (
    <main className={styles.main}>
      <section className={styles.hero} aria-labelledby="gallery-title">
        <div className={styles.intro}>
          <p className={styles.eyebrow} lang="en">THE LITTLE THINGS IN LIFE</p>
          <h1 id="gallery-title">Маленькая жизнь кота Финика</h1>
          <p className={styles.description}>Галерея фотографий, созданная в память о любимом котике</p>
        </div>
        {gallery.status === 'loading' && <p className={styles.count} aria-hidden="true">&nbsp;</p>}
        {gallery.status === 'ready' && <p className={styles.count} role="status">{photoCountLabel(visibleCount)}</p>}
      </section>

      <section className={styles.gallery} aria-label="Галерея">
        <ul className={styles.categories} aria-label="Категории">
          {galleryFilters.map(({ id, label }) => (
            <li key={id}>
              <button type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>
                {label}
              </button>
            </li>
          ))}
        </ul>

        {gallery.status === 'loading' && <PhotoGridSkeleton />}
        {gallery.status === 'error' && (
          <div className={styles.galleryStatus}>
            <p role="alert">Не удалось загрузить фотографии.</p>
            <button type="button" className={styles.retry} onClick={retryGallery}>Повторить</button>
          </div>
        )}
        {gallery.status === 'ready' && (visibleCount ? (
          <PhotoGrid columns={visibleColumns} onPhotoClick={openPhoto} />
        ) : <p className={styles.galleryStatus}>{filter === 'all'
          ? 'Фотографий пока нет.'
          : 'В этой категории пока нет фотографий.'}</p>)}
      </section>

      {selectedPhoto && <PhotoDialog key={selectedPhoto.file} photo={selectedPhoto} onClose={closePhoto} />}
    </main>
  )
}
