import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let cachedClient: SupabaseClient | null = null

export function useSupabaseClient() {
  const config = useRuntimeConfig()
  const url = config.public.supabaseUrl
  const key = config.public.supabaseAnonKey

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
