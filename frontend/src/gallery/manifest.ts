import { columnCount, type GalleryColumns, type PhotoMetadata } from './model'

const manifestName = import.meta.env.DEV ? 'manifest.json' : 'gallery/manifest.json'
const manifestUrl = import.meta.env.VITE_GALLERY_MANIFEST_URL || import.meta.env.BASE_URL + manifestName

export function galleryPhotoUrl(file: string, manifestLocation = new URL(manifestUrl, document.baseURI)) {
  return new URL(`photos/${file}`, manifestLocation).href
}

function isDimension(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isPhoto(value: unknown): value is PhotoMetadata {
  if (!value || typeof value !== 'object') return false

  const photo = value as Partial<PhotoMetadata>
  return typeof photo.file === 'string' && /^[a-z\d][a-z\d._-]*\.webp$/i.test(photo.file) &&
    typeof photo.alt === 'string' && photo.alt.trim().length > 0 &&
    isDimension(photo.width) && isDimension(photo.height) &&
    (photo.tileHeight === undefined || isDimension(photo.tileHeight)) &&
    (photo.categories === undefined ||
      (Array.isArray(photo.categories) && photo.categories.every(category => typeof category === 'string')))
}

export async function loadGallery(signal: AbortSignal): Promise<GalleryColumns> {
  const response = await fetch(manifestUrl, { signal, cache: 'no-cache', credentials: 'omit' })
  if (!response.ok) throw new Error(`Gallery request failed (${response.status})`)

  const manifest: unknown = await response.json()
  if (!manifest || typeof manifest !== 'object' || !('columns' in manifest) ||
      !Array.isArray(manifest.columns) || manifest.columns.length !== columnCount) {
    throw new Error('Invalid gallery manifest')
  }

  const files = new Set<string>()
  const manifestLocation = new URL(response.url)
  return manifest.columns.map((column: unknown) => {
    if (!Array.isArray(column) || !column.every(isPhoto)) throw new Error('Invalid gallery column')

    return column.map(photo => {
      if (files.has(photo.file)) throw new Error(`Duplicate gallery file: ${photo.file}`)
      files.add(photo.file)
      return { ...photo, url: galleryPhotoUrl(photo.file, manifestLocation) }
    })
  })
}
