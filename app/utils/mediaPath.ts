export const STORAGE_MEDIA_BUCKET = 'wishcraft-media'
export const STORAGE_REF_PREFIX = `storage://${STORAGE_MEDIA_BUCKET}/`

export function normalizeMediaPath(path: string): string {
  return path.trim().replace(/^\/+/, '')
}

export function toStorageRef(path: string): string {
  const clean = normalizeMediaPath(path)
  return clean ? `${STORAGE_REF_PREFIX}${clean}` : ''
}

/**
 * 從 storage:// 引用、舊版 Supabase public URL 或限時 signed URL 解析出 bucket 內相對路徑。
 * 若為靜態圖（/images/...）、data URL 或外部網址，回傳 null。
 */
export function extractPrivateMediaPath(value?: string | null): string | null {
  if (!value || typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('/')) {
    return null
  }

  if (trimmed.startsWith(STORAGE_REF_PREFIX)) {
    const rest = trimmed.slice(STORAGE_REF_PREFIX.length).split('?')[0]
    return rest ? normalizeMediaPath(decodeURIComponent(rest)) : null
  }

  const markers = [
    `/storage/v1/object/public/${STORAGE_MEDIA_BUCKET}/`,
    `/storage/v1/object/sign/${STORAGE_MEDIA_BUCKET}/`,
    `/storage/v1/object/authenticated/${STORAGE_MEDIA_BUCKET}/`
  ]

  for (const marker of markers) {
    const idx = trimmed.indexOf(marker)
    if (idx !== -1) {
      const rest = trimmed.slice(idx + marker.length).split('?')[0]
      if (!rest) return null
      try {
        return normalizeMediaPath(decodeURIComponent(rest))
      } catch {
        return normalizeMediaPath(rest)
      }
    }
  }

  return null
}

/**
 * 寫回資料庫前將任何 signed URL 或舊 public URL 正規化為不會過期的 storage:// 路徑。
 */
export function toStoredMediaValue(value?: string | null): string {
  if (!value) return ''
  const path = extractPrivateMediaPath(value)
  return path ? toStorageRef(path) : value
}

export interface SignedUrlCacheOptions {
  ttlMs?: number
  refreshBufferMs?: number
}

export interface SignedUrlCache {
  get: (path: string, now?: number) => string | null
  set: (path: string, url: string, now?: number, ttlMs?: number) => void
  invalidate: (path: string) => void
  clear: () => void
}

/**
 * 記憶體內 Signed URL 快取：在有效期內沿用同一組 signedUrl（保留相同 ?token=），
 * 避免每次 Realtime 同步都重簽新網址導致 <img> 重新下載閃爍。
 */
export function createSignedUrlCache(options: SignedUrlCacheOptions = {}): SignedUrlCache {
  const defaultTtlMs = options.ttlMs ?? 60 * 60 * 1000
  const refreshBufferMs = options.refreshBufferMs ?? 10 * 60 * 1000
  const entries = new Map<string, { url: string; expiresAt: number }>()

  return {
    get(path: string, now = Date.now()): string | null {
      const clean = normalizeMediaPath(path)
      if (!clean) return null
      const hit = entries.get(clean)
      if (!hit) return null
      if (hit.expiresAt - now <= refreshBufferMs) {
        entries.delete(clean)
        return null
      }
      return hit.url
    },
    set(path: string, url: string, now = Date.now(), ttlMs = defaultTtlMs) {
      const clean = normalizeMediaPath(path)
      if (!clean || !url) return
      entries.set(clean, { url, expiresAt: now + ttlMs })
    },
    invalidate(path: string) {
      const clean = normalizeMediaPath(path)
      if (clean) entries.delete(clean)
    },
    clear() {
      entries.clear()
    }
  }
}
