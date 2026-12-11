import { createClient } from '@supabase/supabase-js'

interface SubscribeBody {
  userId: string
  endpoint: string
  p256dh: string
  auth: string
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const body = await readBody<SubscribeBody>(event)

  if (!body?.userId || !body?.endpoint || !body?.p256dh || !body?.auth) {
    throw createError({ statusCode: 400, statusMessage: 'Missing push subscription fields' })
  }

  if (!config.public.supabaseUrl || !config.supabaseServiceKey) {
    return { ok: false, reason: 'supabase_not_configured' }
  }

  const normalizedUrl = (() => {
    try {
      return new URL(config.public.supabaseUrl.trim()).origin
    } catch {
      return config.public.supabaseUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '')
    }
  })()

  const supabase = createClient(normalizedUrl, config.supabaseServiceKey.trim())
  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: body.userId,
      endpoint: body.endpoint,
      p256dh: body.p256dh,
      auth: body.auth
    },
    { onConflict: 'endpoint' }
  )

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { ok: true }
})
