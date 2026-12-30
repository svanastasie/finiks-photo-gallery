export const galleryFilters = [
  { id: 'all', label: 'Все фото' },
  { id: 'sleep', label: 'Сон' },
  { id: 'childhood', label: 'Детство' },
  { id: 'box', label: 'С коробкой' },
  { id: 'scholar', label: 'Кот учёный' },
  { id: 'funny', label: 'Смешное' },
] as const

export type GalleryFilter = typeof galleryFilters[number]['id']

export interface PhotoMetadata {
  file: string
  alt: string
  width: number
  height: number
  tileHeight?: number
  categories?: string[]
}

export type GalleryPhoto = PhotoMetadata & { url: string }
export type GalleryColumns = GalleryPhoto[][]

export const columnCount = 3

export function filterGallery(columns: GalleryColumns, filter: GalleryFilter): GalleryColumns {
  if (filter === 'all') return columns

  const filteredColumns: GalleryColumns = Array.from({ length: columnCount }, () => [])
  const matches = columns.flat().filter(photo => photo.categories?.includes(filter))
  matches.forEach((photo, index) => filteredColumns[index % columnCount].push(photo))
  return filteredColumns
}

const pluralRules = new Intl.PluralRules('ru')
const photoNouns = { one: 'фотография', few: 'фотографии' }

export function photoCountLabel(count: number) {
  const plural = pluralRules.select(count)
  const noun = plural === 'one' || plural === 'few' ? photoNouns[plural] : 'фотографий'
  return `${count} ${noun}`
}
