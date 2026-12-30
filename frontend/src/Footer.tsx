import { useEffect, useState } from 'react'
import styles from './Footer.module.css'

interface BackendVersion {
  backendVersion: string
  replicaId: string
}

async function loadBackendVersion(signal: AbortSignal): Promise<BackendVersion> {
  const response = await fetch('/api/version', { signal, cache: 'no-store' })
  if (!response.ok) throw new Error(`Version request failed (${response.status})`)

  const data: unknown = await response.json()
  if (!data || typeof data !== 'object' ||
      !('backendVersion' in data) || typeof data.backendVersion !== 'string' || !data.backendVersion.trim() ||
      !('replicaId' in data) || typeof data.replicaId !== 'string' || !data.replicaId.trim()) {
    throw new Error('Invalid backend version response')
  }
  return { backendVersion: data.backendVersion, replicaId: data.replicaId }
}

export default function Footer() {
  const [backend, setBackend] = useState<BackendVersion | null>()

  useEffect(() => {
    const request = new AbortController()
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(6000)])
    loadBackendVersion(signal)
      .then(version => {
        if (!request.signal.aborted) setBackend(version)
      })
      .catch(() => {
        if (!request.signal.aborted) setBackend(null)
      })
    return () => request.abort()
  }, [])

  return (
    <footer className={styles.footer} lang="en">
      <p className={styles.versions} role="status">
        <span>Frontend v{__FRONTEND_VERSION__}</span>
        {backend ? (
          <>
            <span>Backend v{backend.backendVersion}</span>
            <span>Replica {backend.replicaId}</span>
          </>
        ) : (
          <span lang="ru">{backend === null ? 'Бэкенд недоступен' : 'Проверяем версию бэкенда…'}</span>
        )}
      </p>
      <p>Made with love</p>
    </footer>
  )
}
