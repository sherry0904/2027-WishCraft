import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import type { H3Event } from 'h3'

export function normalizeSupabaseUrl(raw: string): string {
  const trimmed = raw.trim()
  try {
    return new URL(trimmed).origin
  } catch {
    return trimmed.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '')
  }
}

export async function requireAuthenticatedUser(
  event: H3Event,
  config: { public: { supabaseUrl?: string }; supabaseServiceKey?: string }
): Promise<{ user: User; supabase: SupabaseClient } | null> {
  const supabaseUrl = config.public.supabaseUrl?.trim()
  const serviceKey = config.supabaseServiceKey?.trim()
  if (!supabaseUrl || !serviceKey) {
    return null
  }

  const authHeader = getHeader(event, 'authorization') || getHeader(event, 'Authorization') || ''
  const match = authHeader.match(/^Bearer\s+(.+)$/i)
  const token = match?.[1]?.trim()
  if (!token) {
    throw createError({ statusCode: 401, statusMessage: 'Missing authorization token' })
  }

  const supabase = createClient(normalizeSupabaseUrl(supabaseUrl), serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  })

  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid or expired authorization token' })
  }

  return { user: data.user, supabase }
}
