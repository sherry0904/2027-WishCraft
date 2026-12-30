export type GoalType = 'weight_loss' | 'numeric_up' | 'milestone_only'

export interface BiomeStation {
  index: number
  name: string
  subtitle: string
  postmarkLabel: string
  borderAccent: string
  emoji: string
  accent: string
  x: number
  y: number
}

export interface StageMilestone {
  index: number
  title: string
  targetLabel: string
  targetValue: number
  rewardTitle: string
  unlocked: boolean
  unlockedAt?: string
  celebrated?: boolean
}

export interface HabitItem {
  id: string
  title: string
  subtitle: string
  icon: string
  tier: 'core' | 'bonus'
  points: number
  doneToday: boolean
}

export interface MetricEntry {
  date: string
  value: number
  note?: string
}

export interface TravelerProfile {
  id: 'A' | 'B'
  name: string
  avatarEmoji: string
  avatarImage: string
  /** 地圖上走路的 3D 軟黏土小旅人 ID（對應 app/config/characters.ts） */
  mapCharacterId?: string
  color: string
  softColor: string
  goalTitle: string
  goalType: GoalType
  startValue: number
  targetValue: number
  currentValue: number
  unit: string
  mapProgress: number
  stepPoints: number
  starlight: number
  rechargeUsedThisWeek: number
  weeklyRechargeQuota: number
  isRechargingToday: boolean
  todayRechargeNote?: string
  todayMood?: string
  stages: StageMilestone[]
  habits: HabitItem[]
  metricLogs: MetricEntry[]
}

export type CouponStatus = 'unused' | 'requested' | 'fulfilled' | 'verified'

export interface PostcardItem {
  id: string
  fromId: 'A' | 'B'
  toId: 'A' | 'B'
  stationIndex: number
  stationName: string
  postmarkLabel: string
  stampEmoji: string
  theme: 'terracotta' | 'sage' | 'sky' | 'amber' | 'plum'
  message: string
  couponTitle?: string
  couponStatus?: CouponStatus
  couponVerifiedAt?: string
  createdAt: string
  read: boolean
}

export interface DailyQuestionRecord {
  id: string
  date: string
  prompt: string
  answers: {
    A?: string
    B?: string
  }
  answeredAt?: {
    A?: string
    B?: string
  }
}

export interface DailyChallengeRecord {
  id: string
  date: string
  prompt: string
  acceptedBy: ('A' | 'B')[]
  submissions: {
    A?: { note: string; photoDataUrl?: string; doneAt: string }
    B?: { note: string; photoDataUrl?: string; doneAt: string }
  }
}

export interface SeasonPlayerSnapshot {
  id: 'A' | 'B'
  name: string
  avatarImage: string
  color: string
  goalTitle: string
  goalType: GoalType
  startValue: number
  endValue: number
  targetValue: number
  unit: string
  progress: number
  unlockedStages: number
}

export interface SeasonRecord {
  id: string
  number: number
  name: string
  mapTheme?: string
  startDate: string
  endDate: string
  sharedWish: string
  wishFulfilled: boolean
  wishFulfilledAt?: string
  settledAt: string
  players: {
    A?: SeasonPlayerSnapshot
    B?: SeasonPlayerSnapshot
  }
  stats: {
    postcards: number
    sideQuests: number
    interactionCards: number
  }
}

export interface SpaceInfo {
  name: string
  inviteCode: string
  sharedWish: string
  mapTheme?: string
  seasonNumber: number
  seasonStartDate: string
  seasonEndDate: string
}

export interface WishPoolItem {
  id: string
  authorId: 'A' | 'B'
  scope: 'together' | 'personal'
  title: string
  note?: string
  resonatedBy: ('A' | 'B')[]
  fulfilled: boolean
  fulfilledAt?: string
  createdAt: string
}
