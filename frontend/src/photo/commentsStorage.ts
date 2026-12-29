const keyPrefix = 'meowments:comments:'

export function readPhotoComments(photoFile: string): string[] {
  const raw = localStorage.getItem(keyPrefix + photoFile)
  if (raw === null) return []

  try {
    const saved: unknown = JSON.parse(raw)
    return Array.isArray(saved) ? saved.filter(comment => typeof comment === 'string') : []
  } catch {
    return []
  }
}

export function addPhotoComment(photoFile: string, text: string): string[] {
  const comments = [...readPhotoComments(photoFile), text]
  localStorage.setItem(keyPrefix + photoFile, JSON.stringify(comments))
  return comments
}
