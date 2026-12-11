import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let cachedClient: SupabaseClient | null = null

function normalizeSupabaseUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  try {
    return new URL(trimmed).origin
  } catch {
    return trimmed.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '')
  }
}

export function useSupabaseClient() {
  const config = useRuntimeConfig()
  const url = normalizeSupabaseUrl(config.public.supabaseUrl || '')
  const key = (config.public.supabaseAnonKey || '').trim()

  const isConfigured = Boolean(url && key && !url.includes('your-project'))

  if (!isConfigured) {
    return {
      client: null,
      isConfigured: false
    }
  }

  if (!cachedClient) {
    cachedClient = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  }

  return {
    client: cachedClient,
    isConfigured: true
  }
}
