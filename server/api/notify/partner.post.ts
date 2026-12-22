import webpush from 'web-push'
import { requireAuthenticatedUser } from '../../utils/supabaseAuth'

interface NotifyPayload {
  toUserId?: string
  title: string
  body: string
  url?: string
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const authContext = await requireAuthenticatedUser(event, config)
  if (!authContext) {
    return { ok: false, webPushSent: 0, reason: 'supabase_not_configured' }
  }

  const payload = await readBody<NotifyPayload>(event)
  const targetUserId = payload?.toUserId?.trim()
  const title = payload?.title?.trim().slice(0, 120)
  const body = payload?.body?.trim().slice(0, 500)

  if (!targetUserId || !title || !body) {
    throw createError({ statusCode: 400, statusMessage: 'Missing notification fields' })
  }

  const { user, supabase } = authContext
  if (targetUserId === user.id) {
    return { ok: true, webPushSent: 0 }
  }

  // 僅允許通知目前同一個進行中旅程裡的活躍旅伴
  const { data: callerSpaces, error: callerError } = await supabase
    .from('space_members')
    .select('space_id')
    .eq('user_id', user.id)
    .eq('status', 'active')

  if (callerError) {
    throw createError({ statusCode: 500, statusMessage: callerError.message })
  }

  const callerSpaceIds = (callerSpaces || []).map(row => row.space_id)
  if (callerSpaceIds.length === 0) {
    throw createError({ statusCode: 403, statusMessage: 'Not in an active journey' })
  }

  const { data: activeSharedSpaces, error: targetError } = await supabase
    .from('space_members')
    .select('space_id, spaces!inner(status)')
    .eq('user_id', targetUserId)
    .eq('status', 'active')
    .in('space_id', callerSpaceIds)

  if (targetError) {
    throw createError({ statusCode: 500, statusMessage: targetError.message })
  }

  const hasActiveSharedSpace = (activeSharedSpaces || []).some((row: any) => {
    const spaceStatus = Array.isArray(row.spaces) ? row.spaces[0]?.status : row.spaces?.status
    return spaceStatus === 'active'
  })

  if (!hasActiveSharedSpace) {
    throw createError({ statusCode: 403, statusMessage: 'Target user is not an active partner in your journey' })
  }

  let webPushSent = 0
  if (config.public.vapidPublicKey && config.vapidPrivateKey) {
    webpush.setVapidDetails(
      'mailto:wishcraft@example.com',
      config.public.vapidPublicKey,
      config.vapidPrivateKey
    )

    const { data: subs } = await supabase
      .from('push_subscriptions')
      .select('endpoint, p256dh, auth')
      .eq('user_id', targetUserId)

    const safeUrl = typeof payload.url === 'string' && payload.url.startsWith('/') ? payload.url : '/'

    for (const sub of subs || []) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth }
          },
          JSON.stringify({
            title,
            body,
            url: safeUrl
          })
        )
        webPushSent++
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
        }
      }
    }
  }

  return { ok: true, webPushSent }
})
