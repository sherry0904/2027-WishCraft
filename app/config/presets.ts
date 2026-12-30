export interface AvatarPreset {
  label: string
  src: string
}

export interface HabitPreset {
  title: string
  tier: 'core' | 'bonus'
}

/**
 * 集中式旅人預設選項（頭像、代表色、推薦微習慣）：
 * 引導流程與設定頁共用同一份單一真相設定，增減只需維護此處。
 */
export const AVATAR_PRESETS: AvatarPreset[] = [
  { label: '預設插畫 A', src: '/images/avatar-a.jpg' },
  { label: '預設插畫 B', src: '/images/avatar-b.jpg' }
]

export const TRAVELER_COLOR_PALETTE: string[] = [
  '#d96b43',
  '#4f8a6e',
  '#4a8db7',
  '#e59a24',
  '#8d6cab'
]

export const DEFAULT_HABIT_PRESETS: HabitPreset[] = [
  { title: '喝水 1800ml', tier: 'core' },
  { title: '今天沒喝含糖飲料', tier: 'core' },
  { title: '至少一餐有滿滿蔬菜', tier: 'core' },
  { title: '飯後散步或伸展 10 分鐘', tier: 'core' },
  { title: '運動或流汗 25 分鐘', tier: 'bonus' },
  { title: '晚上 12 點前放下手機', tier: 'core' },
  { title: '睡前伸展或深呼吸 5 分鐘', tier: 'core' },
  { title: '今日收支有記帳', tier: 'core' },
  { title: '閱讀或專心學習 20 分鐘', tier: 'bonus' }
]

export function normalizeHabitTitle(title?: string | null): string {
  return (title || '').trim().replace(/\s+/g, ' ').toLowerCase()
}

export function hasDuplicateHabitTitle(existingTitles: Array<string | null | undefined>, candidate: string): boolean {
  const target = normalizeHabitTitle(candidate)
  if (!target) return false
  return existingTitles.some(t => normalizeHabitTitle(t) === target)
}
