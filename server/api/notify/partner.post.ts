import webpush from 'web-push'
import { createClient } from '@supabase/supabase-js'

interface NotifyPayload {
  toLineUserId?: string
  toUserId?: string
  title: string
  body: string
  url?: string
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const payload = await readBody<NotifyPayload>(event)

  const results = {
    lineSent: false,
    webPushSent: 0
  }

  // 1. LINE Push Notification（高價值事件：寄明信片、幫落後的夥伴加油、階段破關）
  if (payload.toLineUserId && config.lineChannelAccessToken) {
    try {
      const res = await fetch('https://api.line.me/v2/bot/message/push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.lineChannelAccessToken}`
        },
        body: JSON.stringify({
          to: payload.toLineUserId,
          messages: [
            {
              type: 'text',
              text: `${payload.title}\n${payload.body}\n\n👉 ${payload.url || config.public.appUrl}`
            }
          ]
        })
      })
      results.lineSent = res.ok
    } catch {
      results.lineSent = false
    }
  }

  // 2. PWA Web Push（免費無上限）
  if (
    payload.toUserId &&
    config.public.vapidPublicKey &&
    config.vapidPrivateKey &&
    config.public.supabaseUrl &&
    config.supabaseServiceKey
  ) {
    webpush.setVapidDetails(
      'mailto:wishcraft@example.com',
      config.public.vapidPublicKey,
      config.vapidPrivateKey
    )

    const normalizedUrl = (() => {
      try {
        return new URL(config.public.supabaseUrl.trim()).origin
      } catch {
        return config.public.supabaseUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '')
      }
    })()

    const supabase = createClient(normalizedUrl, config.supabaseServiceKey.trim())
    const { data: subs } = await supabase
      .from('push_subscriptions')
      .select('endpoint, p256dh, auth')
      .eq('user_id', payload.toUserId)

    for (const sub of subs || []) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth }
          },
          JSON.stringify({
            title: payload.title,
            body: payload.body,
            url: payload.url || '/'
          })
        )
        results.webPushSent++
      } catch {
        // Subscription expired; ignore silently
      }
    }
  }

  return { ok: true, ...results }
})
