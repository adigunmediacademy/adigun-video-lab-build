export function getCurrentVercelPreviewUrl(): string | null {
  if (process.env.VERCEL_ENV !== 'preview') return null

  const hostname = process.env.VERCEL_URL
  if (!hostname) return null

  try {
    const previewUrl = new URL(`https://${hostname}`)
    if (
      previewUrl.hostname !== hostname ||
      previewUrl.host !== hostname ||
      !previewUrl.hostname.endsWith('.vercel.app')
    ) {
      return null
    }

    return previewUrl.origin
  } catch {
    return null
  }
}
