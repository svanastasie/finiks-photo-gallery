import { useRef, useState, type FormEvent } from 'react'
import { addPhotoComment, readPhotoComments } from './commentsStorage'
import styles from './PhotoComments.module.css'

const commentLimit = 500

export default function PhotoComments({ photoFile }: { photoFile: string }) {
  const listRef = useRef<HTMLDivElement>(null)
  const [comments, setComments] = useState(() => {
    try {
      return readPhotoComments(photoFile)
    } catch {
      return []
    }
  })
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')

  function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || text.length > commentLimit) return

    try {
      setComments(addPhotoComment(photoFile, text))
      setDraft('')
      setError('')
      requestAnimationFrame(() => {
        const list = listRef.current
        if (list) list.scrollTop = list.scrollHeight
      })
    } catch {
      setError('Не удалось сохранить комментарий. Попробуйте ещё раз')
    }
  }

  return (
    <>
      <div className={styles.comments} ref={listRef} aria-live="polite">
        {comments.length ? (
          <ul>
            {comments.map((comment, index) => (
              <li key={index}>
                <p className={styles.author}>Анонимно</p>
                <p className={styles.comment}>{comment}</p>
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
          onChange={event => {
            setDraft(event.target.value)
            setError('')
          }}
          aria-describedby="photo-comment-note"
          required
        />
        <div className={styles.actions}>
          <p id="photo-comment-note">Без имени и регистрации</p>
          <button type="submit" className={styles.submit} disabled={!draft.trim()}>Отправить</button>
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </form>
    </>
  )
}
