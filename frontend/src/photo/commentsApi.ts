export interface PhotoComment {
  id: string
  text: string
  createdAt: string
}

function commentsUrl(photoFile: string) {
  return `/api/photos/${encodeURIComponent(photoFile)}/comments`
}

export async function listPhotoComments(photoFile: string, signal: AbortSignal): Promise<PhotoComment[]> {
  const response = await fetch(commentsUrl(photoFile), { signal, cache: 'no-store' })
  if (!response.ok) throw new Error(`Comments request failed (${response.status})`)
  const { items }: { items: PhotoComment[] } = await response.json()
  return items
}

export async function addPhotoComment(photoFile: string, text: string, requestId: string): Promise<PhotoComment> {
  const response = await fetch(commentsUrl(photoFile), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, requestId }),
  })
  if (!response.ok) throw new Error(`Comment submission failed (${response.status})`)
  return response.json()
}
