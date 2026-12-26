export interface AvatarPreset {
  label: string
  src: string
}

export interface HabitPreset {
  title: string
  shortTitle: string
  subtitle: string
  tier: 'core' | 'bonus'
}

/**
 * 集中式旅人預設選項（頭像、代表色、推薦微習慣）：
 * 引導流程與設定頁共用同一份設定，增減只需維護此處。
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
  { title: '喝水 1800ml', shortTitle: '喝水 1800ml', subtitle: '順順補充水分，維持精神', tier: 'core' },
  { title: '至少一餐有滿滿蔬菜', shortTitle: '吃滿滿蔬菜', subtitle: '用加法滋養身體', tier: 'core' },
  { title: '飯後散步或伸展 10 分鐘', shortTitle: '飯後散步 10 分鐘', subtitle: '輕鬆不流汗也可以', tier: 'core' },
  { title: '12 點前放下手機', shortTitle: '12 點前睡覺', subtitle: '好好睡覺才有體力', tier: 'core' },
  { title: '今天有記帳或少買一杯含糖飲', shortTitle: '記帳／少買飲料', subtitle: '輕量生活自律', tier: 'core' },
  { title: '睡前伸展或深呼吸 5 分鐘', shortTitle: '睡前伸展 5 分鐘', subtitle: '放鬆身心準備入睡', tier: 'core' },
  { title: '有氧或肌力運動 25 分鐘', shortTitle: '運動 25 分鐘', subtitle: '流汗舒壓、累積體能', tier: 'bonus' },
  { title: '閱讀或專心學習 20 分鐘', shortTitle: '閱讀 20 分鐘', subtitle: '每天前進一點點的長期複利', tier: 'bonus' }
]
