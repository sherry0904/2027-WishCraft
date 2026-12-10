import crypto from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

interface LineEvent {
  type: string
  replyToken?: string
  source?: {
    userId?: string
  }
  message?: {
    type: string
    text?: string
  }
}

async function replyLineMessage(replyToken: string, text: string, accessToken: string) {
  if (!replyToken || !accessToken) return
  await fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify({
      replyToken,
      messages: [{ type: 'text', text }]
    })
  })
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const rawBody = await readRawBody(event)
  if (!rawBody) {
    return { ok: true }
  }

  // 驗證 LINE Webhook 簽章，確保安全性
  const signature = getHeader(event, 'x-line-signature') || ''
  if (config.lineChannelSecret) {
    const expected = crypto
      .createHmac('sha256', config.lineChannelSecret)
      .update(rawBody)
      .digest('base64')
    if (signature !== expected) {
      throw createError({ statusCode: 401, statusMessage: 'Invalid LINE signature' })
    }
  }

  const body = JSON.parse(rawBody) as { events?: LineEvent[] }
  const events = body.events || []

  const supabase =
    config.public.supabaseUrl && config.supabaseServiceKey
      ? createClient(config.public.supabaseUrl, config.supabaseServiceKey)
      : null

  for (const lineEvent of events) {
    if (lineEvent.type !== 'message' || lineEvent.message?.type !== 'text') continue
    const text = (lineEvent.message.text || '').trim()
    const lineUserId = lineEvent.source?.userId
    const replyToken = lineEvent.replyToken || ''

    // 1. 體重 / 進度數字快速紀錄：例如輸入 "65.4" 或 "體重 65.4"
    const numericMatch = text.match(/^(?:體重|紀錄|記錄)?\s*(\d{2,3}(?:\.\d{1,2})?)\s*(?:kg|公斤|km|公里)?$/i)
    if (numericMatch) {
      const val = Number(numericMatch[1])
      if (supabase && lineUserId) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('id, display_name')
          .eq('line_user_id', lineUserId)
          .maybeSingle()

        if (profile) {
          const { data: member } = await supabase
            .from('space_members')
            .select('space_id, goal_unit')
            .eq('user_id', profile.id)
            .maybeSingle()

          if (member) {
            const today = new Date().toISOString().slice(0, 10)
            await supabase.from('metric_logs').upsert(
              {
                space_id: member.space_id,
                user_id: profile.id,
                log_date: today,
                value: val
              },
              { onConflict: 'space_id,user_id,log_date' }
            )

            // 計算最近 7 筆平滑均線，若達標則標記 unlocked_at（保留 celebrated_at = null，下次開啟網站呈現一次專屬慶賀）
            const { data: recentLogs } = await supabase
              .from('metric_logs')
              .select('value')
              .eq('space_id', member.space_id)
              .eq('user_id', profile.id)
              .order('log_date', { ascending: false })
              .limit(7)

            let unlockedStageTitle = ''
            if (recentLogs && recentLogs.length > 0) {
              const avg7 = recentLogs.reduce((sum, r) => sum + Number(r.value), 0) / recentLogs.length
              const { data: memberInfo } = await supabase
                .from('space_members')
                .select('goal_type')
                .eq('space_id', member.space_id)
                .eq('user_id', profile.id)
                .maybeSingle()

              const { data: pendingStages } = await supabase
                .from('stages')
                .select('id, title, target_value')
                .eq('space_id', member.space_id)
                .eq('user_id', profile.id)
                .is('unlocked_at', null)
                .order('stage_index', { ascending: true })

              for (const st of pendingStages || []) {
                if (st.target_value == null) continue
                const hit =
                  memberInfo?.goal_type === 'weight_loss'
                    ? avg7 <= Number(st.target_value)
                    : avg7 >= Number(st.target_value)
                if (hit) {
                  await supabase
                    .from('stages')
                    .update({ unlocked_at: new Date().toISOString() })
                    .eq('id', st.id)
                  unlockedStageTitle = st.title
                }
              }
            }

            const replyText = unlockedStageTitle
              ? `已為 ${profile.display_name} 記錄 ${val} ${member.goal_unit}。\n7 日均線已抵達【${unlockedStageTitle}】站點，打開 WishCraft 領取這一站的抵達紀念卡：\n${config.public.appUrl}`
              : `已為 ${profile.display_name} 記錄 ${val} ${member.goal_unit}，7 日平滑趨勢已更新。\n${config.public.appUrl}`

            await replyLineMessage(replyToken, replyText, config.lineChannelAccessToken)
            continue
          }
        }
      }

      await replyLineMessage(
        replyToken,
        `📝 收到你的紀錄：${val}！\n（請先在 WishCraft 營地設定中綁定 LINE ID，即可自動寫入雙人地圖喔 🗺️）`,
        config.lineChannelAccessToken
      )
      continue
    }

    // 2. 快速加油明信片：例如輸入 "加油 今天辛苦了！"
    if (text.startsWith('加油') || text.startsWith('明信片')) {
      const msg = text.replace(/^(加油|明信片)\s*/, '').trim() || '幫你加油！慢慢走沒關係，我們一起到下一站 💛'
      await replyLineMessage(
        replyToken,
        `💌 旅途明信片已準備寄出：\n「${msg}」\n打開雙人地圖看看對方的反應吧 👉 ${config.public.appUrl}`,
        config.lineChannelAccessToken
      )
      continue
    }

    // 3. 查詢自己的 LINE User ID（方便零痛點綁定）
    if (text.toLowerCase() === 'id' || text === '綁定') {
      await replyLineMessage(
        replyToken,
        `🔑 你的專屬 LINE 綁定碼：\n${lineUserId || '無法取得'}\n\n複製貼到 WishCraft 營地設定頁，就能開啟即時通知與免開網頁打卡！`,
        config.lineChannelAccessToken
      )
      continue
    }

    // 4. 預設溫柔回覆
    await replyLineMessage(
      replyToken,
      `🧭 WishCraft 2027 旅途小幫手\n你可以直接輸入：\n• 數字（如 65.2）→ 秒記今日體重／進度\n• 加油 訊息內容 → 寄出打氣明信片\n• 綁定 → 取得你的 LINE 綁定碼\n\n打開雙人冒險地圖 👉 ${config.public.appUrl}`,
      config.lineChannelAccessToken
    )
  }

  return { ok: true }
})
