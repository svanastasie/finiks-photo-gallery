import { useEffect, useState } from 'react'
import { loadGallery } from './manifest'
import type { GalleryColumns } from './model'

type GalleryState = { status: 'loading' | 'error' } | { status: 'ready'; columns: GalleryColumns }

export function useGallery() {
  const [gallery, setGallery] = useState<GalleryState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const request = new AbortController()
    loadGallery(request.signal)
      .then(columns => {
        if (!request.signal.aborted) setGallery({ status: 'ready', columns })
      })
      .catch(() => {
        if (!request.signal.aborted) setGallery({ status: 'error' })
      })
    return () => request.abort()
  }, [attempt])

  function retryGallery() {
    setGallery({ status: 'loading' })
    setAttempt(value => value + 1)
  }

  return { gallery, retryGallery }
}
