import { timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import webpush from 'web-push'
import {
  getTaipeiToday,
  pickDailyReminderMessage,
  selectUsersToRemind,
  type ActiveMemberForReminder
} from '../../utils/dailyReminder'

function isAuthorizedCronRequest(authHeader: string | undefined, expectedSecret: string): boolean {
  if (!expectedSecret || !authHeader?.startsWith('Bearer ')) return false
  const provided = authHeader.slice(7).trim()
  const a = Buffer.from(provided)
  const b = Buffer.from(expectedSecret)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const cronSecret = String(config.cronSecret || '').trim()

  if (!cronSecret) {
    throw createError({ statusCode: 503, statusMessage: 'CRON_SECRET is not configured' })
  }

  const authHeader = getHeader(event, 'authorization')
  if (!isAuthorizedCronRequest(authHeader, cronSecret)) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized cron request' })
  }

  if (!config.public.supabaseUrl || !config.supabaseServiceKey) {
    return { ok: false, reason: 'supabase_not_configured' }
  }

  if (!config.public.vapidPublicKey || !config.vapidPrivateKey) {
    return { ok: false, reason: 'vapid_not_configured' }
  }

  const supabase = createClient(config.public.supabaseUrl, config.supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })

  const today = getTaipeiToday()

  // 1. 取得所有進行中旅程的活躍成員
  const { data: memberRows, error: memberErr } = await supabase
    .from('space_members')
    .select('user_id, space_id, spaces!inner(name, status, season_start_date, season_end_date)')
    .eq('status', 'active')

  if (memberErr) {
    throw createError({ statusCode: 500, statusMessage: memberErr.message })
  }

  const candidateUserIds = Array.from(new Set((memberRows || []).map(row => row.user_id)))
  const { data: profileRows } = candidateUserIds.length
    ? await supabase
      .from('profiles')
      .select('id, daily_reminder_enabled')
      .in('id', candidateUserIds)
    : { data: [] }

  const reminderEnabledMap = new Map<string, boolean>(
    (profileRows || []).map((p: any) => [p.id, Boolean(p.daily_reminder_enabled)])
  )

  const activeMembers: ActiveMemberForReminder[] = []
  for (const row of memberRows || []) {
    const sp = Array.isArray((row as any).spaces) ? (row as any).spaces[0] : (row as any).spaces
    if (!sp || sp.status !== 'active') continue
    activeMembers.push({
      userId: row.user_id,
      spaceId: row.space_id,
      spaceName: sp.name || 'WishCraft',
      dailyReminderEnabled: reminderEnabledMap.get(row.user_id) === true,
      seasonStartDate: sp.season_start_date,
      seasonEndDate: sp.season_end_date
    })
  }

  if (activeMembers.length === 0) {
    return { ok: true, date: today, checkedMembers: 0, remindedUsers: 0, pushSent: 0 }
  }

  const spaceIds = Array.from(new Set(activeMembers.map(m => m.spaceId)))

  // 2. 查詢今日已有數值紀錄與微習慣打卡的成員
  const [{ data: todayMetrics }, { data: todayCheckins }] = await Promise.all([
    supabase
      .from('metric_logs')
      .select('space_id, user_id')
      .eq('log_date', today)
      .in('space_id', spaceIds),
    supabase
      .from('checkins')
      .select('space_id, user_id, completed_habit_ids')
      .eq('checkin_date', today)
      .in('space_id', spaceIds)
  ])

  const loggedMetricKeys = new Set<string>(
    (todayMetrics || []).map(r => `${r.space_id}:${r.user_id}`)
  )
  const checkedHabitKeys = new Set<string>(
    (todayCheckins || [])
      .filter(r => Array.isArray(r.completed_habit_ids) && r.completed_habit_ids.length > 0)
      .map(r => `${r.space_id}:${r.user_id}`)
  )

  const targets = selectUsersToRemind({
    today,
    activeMembers,
    loggedMetricKeys,
    checkedHabitKeys
  })

  if (targets.length === 0) {
    return {
      ok: true,
      date: today,
      checkedMembers: activeMembers.length,
      remindedUsers: 0,
      pushSent: 0
    }
  }

  // 3. 查詢待提醒者的推播訂閱並發送溫柔提醒
  const targetUserIds = targets.map(t => t.userId)
  const { data: subs } = await supabase
    .from('push_subscriptions')
    .select('user_id, endpoint, p256dh, auth')
    .in('user_id', targetUserIds)

  webpush.setVapidDetails(
    'mailto:wishcraft@example.com',
    config.public.vapidPublicKey,
    config.vapidPrivateKey
  )

  const message = pickDailyReminderMessage(today)
  let pushSent = 0
  const remindedSet = new Set<string>()

  for (const sub of subs || []) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth }
        },
        JSON.stringify({
          title: message.title,
          body: message.body,
          url: '/'
        })
      )
      pushSent++
      remindedSet.add(sub.user_id)
    } catch (err: any) {
      if (err?.statusCode === 404 || err?.statusCode === 410) {
        await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
      }
    }
  }

  return {
    ok: true,
    date: today,
    checkedMembers: activeMembers.length,
    remindedUsers: remindedSet.size,
    pushSent
  }
})
