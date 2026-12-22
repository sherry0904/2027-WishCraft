import { requireAuthenticatedUser } from '../../utils/supabaseAuth'

interface SubscribeBody {
  endpoint: string
  p256dh: string
  auth: string
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const authContext = await requireAuthenticatedUser(event, config)
  if (!authContext) {
    return { ok: false, reason: 'supabase_not_configured' }
  }

  const body = await readBody<SubscribeBody>(event)
  if (!body?.endpoint || !body?.p256dh || !body?.auth) {
    throw createError({ statusCode: 400, statusMessage: 'Missing push subscription fields' })
  }

  let parsedEndpoint: URL
  try {
    parsedEndpoint = new URL(body.endpoint)
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Invalid push subscription endpoint' })
  }
  if (parsedEndpoint.protocol !== 'https:') {
    throw createError({ statusCode: 400, statusMessage: 'Push subscription endpoint must use HTTPS' })
  }

  const { user, supabase } = authContext
  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: user.id,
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
