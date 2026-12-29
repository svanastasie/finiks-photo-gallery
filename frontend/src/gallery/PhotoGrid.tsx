import { useState } from 'react'
import type { GalleryColumns, GalleryPhoto } from './model'
import styles from './Gallery.module.css'

interface PhotoGridProps {
  columns: GalleryColumns
  onPhotoClick: (photo: GalleryPhoto, trigger: HTMLButtonElement) => void
}

const placeholderColumns = [[309, 400, 384], [405, 389, 251], [229, 341]]

export function PhotoGridSkeleton() {
  return (
    <>
      <p className={styles.loadingStatus} role="status">Загружаем фотографии…</p>
      <div className={styles.masonry} aria-hidden="true">
        {placeholderColumns.map((column, index) => (
          <div className={styles.column} key={index}>
            {column.map(height => (
              <div className={styles.placeholder} style={{ aspectRatio: `356 / ${height}` }} key={height} />
            ))}
          </div>
        ))}
      </div>
    </>
  )
}

function PhotoCard({ photo, eager, onPhotoClick }: {
  photo: GalleryPhoto
  eager: boolean
  onPhotoClick: PhotoGridProps['onPhotoClick']
}) {
  const [loaded, setLoaded] = useState(false)

  return (
    <button
      type="button"
      className={styles.photoButton}
      data-loaded={loaded}
      aria-haspopup="dialog"
      aria-label={`Посмотреть комментарии: ${photo.alt}`}
      onClick={event => onPhotoClick(photo, event.currentTarget)}
    >
      <img
        className={styles.photo}
        src={photo.url}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        style={{ aspectRatio: photo.tileHeight ? `356 / ${photo.tileHeight}` : `${photo.width} / ${photo.height}` }}
        onLoad={() => setLoaded(true)}
      />
      {loaded && <span className={styles.photoHint} aria-hidden="true">Посмотреть комментарии</span>}
    </button>
  )
}

export default function PhotoGrid({ columns, onPhotoClick }: PhotoGridProps) {
  return (
    <div className={styles.masonry}>
      {columns.map((column, columnIndex) => (
        <div className={styles.column} key={columnIndex}>
          {column.map((photo, index) => (
            <PhotoCard key={photo.url} photo={photo} eager={index === 0} onPhotoClick={onPhotoClick} />
          ))}
        </div>
      ))}
    </div>
  )
}
