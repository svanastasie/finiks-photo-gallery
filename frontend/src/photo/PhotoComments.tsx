import { useEffect, useRef, useState, type FormEvent } from 'react'
import { addPhotoComment, listPhotoComments, type PhotoComment } from './commentsApi'
import styles from './PhotoComments.module.css'

const commentLimit = 500

export default function PhotoComments({ photoFile }: { photoFile: string }) {
  const listRef = useRef<HTMLDivElement>(null)
  const pendingComment = useRef<{ id: string; text: string } | null>(null)
  const [comments, setComments] = useState<PhotoComment[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const request = new AbortController()
    listPhotoComments(photoFile, request.signal)
      .then(items => {
        if (!request.signal.aborted) setComments(items)
      })
      .catch(() => {
        if (!request.signal.aborted) setLoadError(true)
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false)
      })
    return () => request.abort()
  }, [photoFile, loadAttempt])

  function retryComments() {
    setLoadError(false)
    setLoading(true)
    setLoadAttempt(attempt => attempt + 1)
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || text.length > commentLimit || loading || loadError || sending) return

    setSending(true)
    setError('')
    try {
      const request = pendingComment.current?.text === text
        ? pendingComment.current
        : { id: crypto.randomUUID(), text }
      pendingComment.current = request
      const comment = await addPhotoComment(photoFile, text, request.id)
      setComments(items => items.some(item => item.id === comment.id) ? items : [...items, comment])
      pendingComment.current = null
      setDraft('')
      requestAnimationFrame(() => {
        const list = listRef.current
        if (list) list.scrollTop = list.scrollHeight
      })
    } catch {
      setError('Не удалось сохранить комментарий. Попробуйте ещё раз')
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <div className={styles.comments} ref={listRef} aria-live="polite">
        {loading ? <p className={styles.empty}>Загружаем комментарии…</p> : loadError ? (
          <div className={styles.loadError}>
            <p>Не удалось загрузить комментарии</p>
            <button type="button" onClick={retryComments}>Повторить</button>
          </div>
        ) : comments.length ? (
          <ul>
            {comments.map(comment => (
              <li key={comment.id}>
                <p className={styles.author}>Анонимно</p>
                <p className={styles.comment}>{comment.text}</p>
              </li>
            ))}
          </ul>
        ) : <p className={styles.empty}>Здесь пока нет комментариев</p>}
      </div>
      <form className={styles.form} onSubmit={submitComment}>
        <label htmlFor="photo-comment">Оставить комментарий</label>
        <textarea
          id="photo-comment"
          maxLength={commentLimit}
          placeholder="Напишите что-нибудь доброе…"
          value={draft}
          readOnly={sending}
          onChange={event => {
            setDraft(event.target.value)
            setError('')
          }}
          aria-describedby="photo-comment-note"
          required
        />
        <div className={styles.actions}>
          <p id="photo-comment-note">Без имени и регистрации</p>
          <button type="submit" className={styles.submit} disabled={!draft.trim() || loading || loadError || sending}>
            {sending ? 'Отправляем…' : 'Отправить'}
          </button>
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </form>
    </>
  )
}
