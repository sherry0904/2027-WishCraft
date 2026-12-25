import { ref } from 'vue'
import { useSupabaseClient } from '~/composables/useSupabaseClient'

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export function useWebPush() {
  const config = useRuntimeConfig()
  const isSupported = ref(false)
  const isSubscribed = ref(false)
  const isSubscribing = ref(false)

  if (import.meta.client) {
    isSupported.value = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
    if (isSupported.value) {
      navigator.serviceWorker.getRegistration('/push-sw.js').then(async reg => {
        if (!reg) return
        const sub = await reg.pushManager.getSubscription()
        isSubscribed.value = Boolean(sub)
      }).catch(() => {})
    }
  }

  async function enablePush(userId: string): Promise<{ ok: boolean; message: string }> {
    if (!import.meta.client || !isSupported.value) {
      return { ok: false, message: '此瀏覽器不支援推播（iPhone 請先「加入主畫面」再從桌面開啟）' }
    }
    const vapidPublicKey = config.public.vapidPublicKey
    if (!vapidPublicKey) {
      return { ok: false, message: '尚未設定 VAPID 公鑰，部署前執行 npx web-push generate-vapid-keys 填入 .env 即可啟用' }
    }

    isSubscribing.value = true
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        return { ok: false, message: '尚未允許通知權限，請在手機系統設定開啟通知' }
      }

      const reg = await navigator.serviceWorker.register('/push-sw.js')
      await navigator.serviceWorker.ready

      let sub = await reg.pushManager.getSubscription()
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
        })
      }

      const json = sub.toJSON()
      if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
        const { client: supabase } = useSupabaseClient()
        const { data: sessionData } = supabase ? await supabase.auth.getSession() : { data: { session: null } }
        const accessToken = sessionData.session?.access_token
        if (!accessToken) {
          return { ok: false, message: '請先登入帳號後再開啟即時推播通知' }
        }
        await $fetch('/api/push/subscribe', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`
          },
          body: {
            endpoint: json.endpoint,
            p256dh: json.keys.p256dh,
            auth: json.keys.auth
          }
        })
        isSubscribed.value = true
        return { ok: true, message: '已開啟即時推播通知！' }
      }
      return { ok: false, message: '推播金鑰產生失敗' }
    } catch (err: any) {
      return { ok: false, message: err?.message || '推播註冊失敗' }
    } finally {
      isSubscribing.value = false
    }
  }

  async function disablePush(): Promise<{ ok: boolean; message: string }> {
    if (!import.meta.client || !isSupported.value) {
      isSubscribed.value = false
      return { ok: true, message: '已關閉即時推播通知' }
    }
    isSubscribing.value = true
    try {
      const reg = await navigator.serviceWorker.getRegistration('/push-sw.js')
      const sub = reg ? await reg.pushManager.getSubscription() : null
      const endpoint = sub?.endpoint || ''
      if (sub) {
        await sub.unsubscribe()
      }
      if (endpoint) {
        const { client: supabase } = useSupabaseClient()
        if (supabase) {
          await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint)
        }
      }
      isSubscribed.value = false
      return { ok: true, message: '已關閉即時推播通知' }
    } catch (err: any) {
      return { ok: false, message: err?.message || '關閉推播失敗' }
    } finally {
      isSubscribing.value = false
    }
  }

  return {
    isSupported,
    isSubscribed,
    isSubscribing,
    enablePush,
    disablePush
  }
}
