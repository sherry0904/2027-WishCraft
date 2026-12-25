export interface ActiveMemberForReminder {
  userId: string
  spaceId: string
  spaceName: string
  dailyReminderEnabled?: boolean
  seasonStartDate?: string | null
  seasonEndDate?: string | null
}

const REMINDER_MESSAGES = [
  '今天過得還好嗎？花 10 秒記下今天的進度，或順手看看今日營火支線吧 ✨',
  '晚安旅人！別忘了記錄今天的足跡，讓地圖上的角色繼續往前走一步 🏕️',
  '一天辛苦了～睡前花 10 秒打個卡，順便看看旅伴今天走到哪一站了 💛',
  '今天的冒險小日記還沒寫喔，哪怕只有一點點累積也值得記下來 🌿'
]

/**
 * 取得指定時區（預設台北 UTC+8）的 YYYY-MM-DD 日期字串
 */
export function getTaipeiToday(now = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
  return formatter.format(now)
}

/**
 * 挑出今天需要溫柔提醒的使用者（進行中賽季內、尚未記數值也尚未勾微習慣）
 */
export function selectUsersToRemind(params: {
  today: string
  activeMembers: ActiveMemberForReminder[]
  loggedMetricKeys: Set<string> // `${spaceId}:${userId}`
  checkedHabitKeys: Set<string> // `${spaceId}:${userId}`
}): ActiveMemberForReminder[] {
  const seenUsers = new Set<string>()
  const targets: ActiveMemberForReminder[] = []

  for (const m of params.activeMembers) {
    if (seenUsers.has(m.userId)) continue
    if (!m.dailyReminderEnabled) continue
    if (m.seasonStartDate && params.today < m.seasonStartDate) continue
    if (m.seasonEndDate && params.today > m.seasonEndDate) continue

    const key = `${m.spaceId}:${m.userId}`
    if (params.loggedMetricKeys.has(key) || params.checkedHabitKeys.has(key)) {
      continue
    }

    seenUsers.add(m.userId)
    targets.push(m)
  }

  return targets
}

export function pickDailyReminderMessage(today: string): { title: string; body: string } {
  let hash = 0
  for (let i = 0; i < today.length; i++) {
    hash = (hash * 31 + today.charCodeAt(i)) >>> 0
  }
  return {
    title: 'WishCraft · 今日溫柔小提醒',
    body: REMINDER_MESSAGES[hash % REMINDER_MESSAGES.length]
  }
}
