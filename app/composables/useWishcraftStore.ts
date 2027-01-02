import { ref, computed, watch } from 'vue'
import confetti from 'canvas-confetti'
import type { User } from '@supabase/supabase-js'
import { DAILY_QUESTIONS_365 } from '~/data/dailyQuestions'
import { DAILY_CHALLENGES_365 } from '~/data/dailyChallenges'
import { useSupabaseSync } from '~/composables/useSupabaseSync'
import { addDaysToDate, getDaysBetween, getLocalToday, getSmartSeasonEndDate, validateSeasonDateRange } from '~/utils/seasonDate'
import { calculateMovingAverage } from '~/utils/movingAverage'
import { calculateGoalProgress } from '~/utils/goalProgress'
import { resolveAppScreen, type AppScreen } from '~/utils/appScreen'
import { extractPrivateMediaPath, toStoredMediaValue } from '~/utils/mediaPath'
import { buildEvenlySpacedStages, formatStageTargetLabel, getGoalTypeConfig } from '~/config/goalTypes'
import { hasDuplicateHabitTitle } from '~/config/presets'
import { getMapTheme, getThemeStation } from '~/config/mapThemes'
import { summarizeAnnualPlayerSeasons } from '~/utils/annualRecapPoster'
import { markPersistentArrivalGiftSeen } from '~/utils/arrivalGifts'
import type {
  BiomeStation,
  DailyChallengeRecord,
  DailyQuestionRecord,
  GoalType,
  MetricEntry,
  PostcardItem,
  SeasonPlayerSnapshot,
  SeasonRecord,
  SpaceInfo,
  StageMilestone,
  TravelerProfile,
  WishPoolItem
} from '~/types/wishcraft'

function getRecentDate(daysAgo: number): string {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function getDailySeedIndex(dateStr: string, poolLen: number): number {
  let hash = 0
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) % 100000
  }
  return hash % Math.max(1, poolLen)
}

/**
 * 智慧 365 題庫抽選規則：
 * 1. 優先抽出「從未出現過」的題目
 * 2. 若 365 題皆已出現過，則只從「先前被略過、尚未完成」的題目中遞補
 * 3. 已完成過的題目永不再重複出現
 */
function pickSmartPromptIndex(
  dateStr: string,
  poolLen: number,
  seenIndices: number[],
  completedIndices: number[]
): number {
  const seenSet = new Set(seenIndices)
  const completedSet = new Set(completedIndices)

  const unseen: number[] = []
  for (let i = 0; i < poolLen; i++) {
    if (!seenSet.has(i) && !completedSet.has(i)) unseen.push(i)
  }
  if (unseen.length > 0) {
    return unseen[getDailySeedIndex(dateStr, unseen.length)]
  }

  const skipped: number[] = []
  for (let i = 0; i < poolLen; i++) {
    if (!completedSet.has(i)) skipped.push(i)
  }
  if (skipped.length > 0) {
    return skipped[getDailySeedIndex(dateStr, skipped.length)]
  }

  return getDailySeedIndex(dateStr, poolLen)
}

function createTodayQuestion(
  dateStr: string,
  seenIndices: number[] = [],
  completedIndices: number[] = []
): { record: DailyQuestionRecord; pickedIndex: number } {
  const idx = pickSmartPromptIndex(dateStr, DAILY_QUESTIONS_365.length, seenIndices, completedIndices)
  return {
    pickedIndex: idx,
    record: {
      id: `dq-${dateStr}-${idx}`,
      date: dateStr,
      prompt: DAILY_QUESTIONS_365[idx],
      answers: {}
    }
  }
}

function createTodayChallenge(
  dateStr: string,
  seenIndices: number[] = [],
  completedIndices: number[] = []
): { record: DailyChallengeRecord; pickedIndex: number } {
  const idx = pickSmartPromptIndex(dateStr + 'c', DAILY_CHALLENGES_365.length, seenIndices, completedIndices)
  return {
    pickedIndex: idx,
    record: {
      id: `dc-${dateStr}-${idx}`,
      date: dateStr,
      prompt: DAILY_CHALLENGES_365[idx],
      acceptedBy: [],
      submissions: {}
    }
  }
}

function createInitialState() {
  const today = getRecentDate(0)
  const { record: todayQ, pickedIndex: qIdx } = createTodayQuestion(today, [], [])
  todayQ.answers.B = '第一天直接訂一間看得到海景又有私人湯屋的飯店，什麼行程都不排只吃當地料理；第二天睡到自然醒逛手作小店！'
  todayQ.answeredAt = { B: today }

  const { record: todayC, pickedIndex: cIdx } = createTodayChallenge(today, [], [])

  return {
    space: {
      name: '第一季：輕盈出發',
      inviteCode: 'WC2027',
      sharedWish: '一起去吃一頓不趕時間的早午餐',
      seasonNumber: 1,
      seasonStartDate: getRecentDate(18),
      seasonEndDate: getSmartSeasonEndDate(getRecentDate(18), 90)
    } as SpaceInfo,
    seasonHistory: [] as SeasonRecord[],
    travelers: {
      A: {
        id: 'A',
        name: '萱',
        avatarEmoji: '🦊',
        avatarImage: '/images/avatar-a.jpg',
        mapCharacterId: 'traveler-beret',
        color: '#d96b43',
        softColor: 'rgba(217, 107, 67, 0.14)',
        goalTitle: '不委屈自己・輕盈瘦下 10 公斤',
        goalType: 'weight_loss',
        startValue: 68.0,
        targetValue: 58.0,
        currentValue: 65.4,
        unit: 'kg',
        mapProgress: 29,
        stepPoints: 145,
        starlight: 120,
        rechargeUsedThisWeek: 0,
        weeklyRechargeQuota: 2,
        isRechargingToday: false,
        todayMood: '😌',
        stages: [
          { index: 1, title: '輕盈熱身', targetLabel: '-2kg', targetValue: 66.0, rewardTitle: '買一件喜歡的居家服', unlocked: true, unlockedAt: getRecentDate(5), celebrated: true },
          { index: 2, title: '穩定節奏', targetLabel: '-4kg', targetValue: 64.0, rewardTitle: '週末挑一間質感早午餐約會', unlocked: false, celebrated: false },
          { index: 3, title: '突破高原', targetLabel: '-6kg', targetValue: 62.0, rewardTitle: '去泡湯＋全身放鬆按摩', unlocked: false, celebrated: false },
          { index: 4, title: '習慣成形', targetLabel: '-8kg', targetValue: 60.0, rewardTitle: '挑一雙新的好走運動鞋', unlocked: false, celebrated: false },
          { index: 5, title: '榮耀山頂', targetLabel: '-10kg', targetValue: 58.0, rewardTitle: '一起拍組好看的紀念寫真！', unlocked: false, celebrated: false }
        ],
        habits: [
          { id: 'a-water', title: '喝水 1800ml', subtitle: '', icon: '💧', tier: 'core', points: 10, doneToday: true },
          { id: 'a-veggie', title: '至少一餐有滿滿蔬菜', subtitle: '', icon: '🥗', tier: 'core', points: 10, doneToday: true },
          { id: 'a-walk', title: '飯後散步或伸展 10 分鐘', subtitle: '', icon: '🌿', tier: 'core', points: 10, doneToday: false },
          { id: 'a-workout', title: '運動或流汗 25 分鐘', subtitle: '', icon: '✨', tier: 'bonus', points: 15, doneToday: false }
        ],
        metricLogs: [
          { date: getRecentDate(11), value: 68.0 },
          { date: getRecentDate(10), value: 67.7 },
          { date: getRecentDate(9), value: 67.9 },
          { date: getRecentDate(8), value: 67.3 },
          { date: getRecentDate(7), value: 67.0 },
          { date: getRecentDate(6), value: 66.8 },
          { date: getRecentDate(5), value: 66.1 },
          { date: getRecentDate(4), value: 66.4 },
          { date: getRecentDate(3), value: 65.9 },
          { date: getRecentDate(2), value: 65.7 },
          { date: getRecentDate(1), value: 65.5 },
          { date: getRecentDate(0), value: 65.4 }
        ]
      },
      B: {
        id: 'B',
        name: '至',
        avatarEmoji: '🐻',
        avatarImage: '/images/avatar-b.jpg',
        mapCharacterId: 'traveler-beanie',
        color: '#4a8db7',
        softColor: 'rgba(74, 141, 183, 0.14)',
        goalTitle: '2027 累積慢跑 300 公里',
        goalType: 'numeric_up',
        startValue: 0,
        targetValue: 300,
        currentValue: 118,
        unit: 'km',
        mapProgress: 41,
        stepPoints: 210,
        starlight: 160,
        rechargeUsedThisWeek: 1,
        weeklyRechargeQuota: 2,
        isRechargingToday: false,
        todayMood: '🔥',
        stages: [
          { index: 1, title: '暖身起步', targetLabel: '60km', targetValue: 60, rewardTitle: '換一雙新的運動襪', unlocked: true, unlockedAt: getRecentDate(14), celebrated: true },
          { index: 2, title: '越跑越順', targetLabel: '120km', targetValue: 120, rewardTitle: '週末無罪惡感拉麵大餐', unlocked: false, celebrated: false },
          { index: 3, title: '半程達標', targetLabel: '180km', targetValue: 180, rewardTitle: '解鎖一件機能運動上衣', unlocked: false, celebrated: false },
          { index: 4, title: '耐力覺醒', targetLabel: '240km', targetValue: 240, rewardTitle: '報名一場好玩的主題路跑', unlocked: false, celebrated: false },
          { index: 5, title: '300K 完賽', targetLabel: '300km', targetValue: 300, rewardTitle: '雙人慶功溫泉旅！', unlocked: false, celebrated: false }
        ],
        habits: [
          { id: 'b-water', title: '喝水 2000ml', subtitle: '', icon: '💧', tier: 'core', points: 10, doneToday: true },
          { id: 'b-sleep', title: '晚上 12 點前放下手機', subtitle: '', icon: '🌙', tier: 'core', points: 10, doneToday: true },
          { id: 'b-run', title: '輕鬆跑 3～5 公里', subtitle: '', icon: '🏃', tier: 'bonus', points: 15, doneToday: true }
        ],
        metricLogs: [
          { date: getRecentDate(7), value: 96 },
          { date: getRecentDate(5), value: 102 },
          { date: getRecentDate(3), value: 109 },
          { date: getRecentDate(1), value: 114 },
          { date: getRecentDate(0), value: 118 }
        ]
      }
    } as Record<'A' | 'B', TravelerProfile>,
    postcards: [
      {
        id: 'pc-1',
        fromId: 'B',
        toId: 'A',
        stationIndex: 2,
        stationName: '溪畔木屋站',
        postmarkLabel: '溪畔木屋',
        stampEmoji: '🌲',
        theme: 'sky',
        message: '看到你已經穩定通過第 1 站 -2kg 了超厲害！我先在前面的溪畔木屋幫你生好營火，慢慢走完全沒關係，週末想吃什麼我請客 💛',
        couponTitle: '週末無負擔質感早午餐招待券',
        couponStatus: 'unused',
        createdAt: getRecentDate(2),
        read: false
      },
      {
        id: 'pc-2',
        fromId: 'A',
        toId: 'B',
        stationIndex: 1,
        stationName: '晨露森林站',
        postmarkLabel: '晨霧松林',
        stampEmoji: '🔥',
        theme: 'sage',
        message: '你也跑太快了吧快破 120 公里了！記得跑完要好好拉筋喔，幫你送上一張肩頸放鬆券 ✨',
        couponTitle: '15 分鐘專屬肩頸按摩券',
        couponStatus: 'verified',
        couponVerifiedAt: getRecentDate(3),
        createdAt: getRecentDate(4),
        read: true
      }
    ] as PostcardItem[],
    // 只有「有人互動過」的問答與挑戰才會收進 savedQuestions / savedChallenges！
    todayQuestion: todayQ,
    todayChallenge: todayC,
    seenQuestionIndices: [qIdx],
    seenChallengeIndices: [cIdx],
    hasOpenedTodayOrb: false,
    savedQuestions: [
      {
        id: 'dq-past-1',
        date: getRecentDate(3),
        prompt: '你覺得「過得很幸福的一天」裡，最不可或缺的三個小元素是什麼？',
        answers: {
          A: '睡飽不被鬧鐘吵醒、吃到熱呼呼的喜歡料理、晚上有人可以一起散步講廢話。',
          B: '早上有好喝的咖啡、下午沒有急事可以專心做喜歡的事、晚上跟喜歡的人一起吃飯！'
        },
        answeredAt: {
          A: getRecentDate(3),
          B: getRecentDate(2)
        }
      }
    ] as DailyQuestionRecord[],
    savedChallenges: [] as DailyChallengeRecord[],
    wishPool: [
      {
        id: 'w-1',
        authorId: 'A',
        scope: 'together',
        title: '假日找一間看得到海的咖啡廳放空一下午',
        note: '不趕行程，單純喝咖啡看海聊天',
        resonatedBy: ['A', 'B'],
        fulfilled: false,
        createdAt: getRecentDate(3)
      },
      {
        id: 'w-2',
        authorId: 'B',
        scope: 'together',
        title: '去吃一直想試的那家手工拉麵',
        resonatedBy: ['B'],
        fulfilled: false,
        createdAt: getRecentDate(1)
      }
    ] as WishPoolItem[]
  }
}

function createBlankState() {
  const today = getRecentDate(0)
  const { record: freshQ, pickedIndex: qIdx } = createTodayQuestion(today, [], [])
  const { record: freshC, pickedIndex: cIdx } = createTodayChallenge(today, [], [])
  const blankStages = (): StageMilestone[] => [
    { index: 1, title: '晨露森林站', targetLabel: '階段 1', targetValue: 0, rewardTitle: '給自己一個小慶祝', unlocked: false, celebrated: false },
    { index: 2, title: '溪畔木橋站', targetLabel: '階段 2', targetValue: 0, rewardTitle: '一起吃一頓喜歡的料理', unlocked: false, celebrated: false },
    { index: 3, title: '微風山谷站', targetLabel: '階段 3', targetValue: 0, rewardTitle: '安排半天放空小旅行', unlocked: false, celebrated: false },
    { index: 4, title: '星光營火站', targetLabel: '階段 4', targetValue: 0, rewardTitle: '挑一份犒賞自己的小禮物', unlocked: false, celebrated: false },
    { index: 5, title: '雲海山頂站', targetLabel: '階段 5', targetValue: 0, rewardTitle: '實現本季慶功心願', unlocked: false, celebrated: false }
  ]

  return {
    space: {
      name: '我們的新旅程',
      inviteCode: '',
      sharedWish: '一起去一趟不趕行程的小旅行',
      seasonNumber: 1,
      seasonStartDate: today,
      seasonEndDate: getSmartSeasonEndDate(today, 90)
    } as SpaceInfo,
    seasonHistory: [] as SeasonRecord[],
    travelers: {
      A: {
        id: 'A',
        name: '',
        avatarEmoji: '',
        avatarImage: '/images/avatar-a.jpg',
        color: '#d96b43',
        softColor: '#d96b4324',
        goalTitle: '',
        goalType: 'weight_loss',
        startValue: 68,
        targetValue: 58,
        currentValue: 68,
        unit: 'kg',
        mapProgress: 0,
        stepPoints: 0,
        starlight: 0,
        rechargeUsedThisWeek: 0,
        weeklyRechargeQuota: 2,
        isRechargingToday: false,
        stages: blankStages(),
        habits: [],
        metricLogs: []
      },
      B: {
        id: 'B',
        name: '旅伴',
        avatarEmoji: '',
        avatarImage: '/images/avatar-b.jpg',
        color: '#4a8db7',
        softColor: '#4a8db724',
        goalTitle: '等待旅伴加入後設定',
        goalType: 'numeric_up',
        startValue: 0,
        targetValue: 100,
        currentValue: 0,
        unit: '%',
        mapProgress: 0,
        stepPoints: 0,
        starlight: 0,
        rechargeUsedThisWeek: 0,
        weeklyRechargeQuota: 2,
        isRechargingToday: false,
        stages: blankStages(),
        habits: [],
        metricLogs: []
      }
    } as Record<'A' | 'B', TravelerProfile>,
    postcards: [] as PostcardItem[],
    todayQuestion: freshQ,
    todayChallenge: freshC,
    seenQuestionIndices: [qIdx],
    seenChallengeIndices: [cIdx],
    hasOpenedTodayOrb: false,
    savedQuestions: [] as DailyQuestionRecord[],
    savedChallenges: [] as DailyChallengeRecord[],
    wishPool: [] as WishPoolItem[]
  }
}

const STORAGE_KEY = 'wishcraft_2027_state_v5'

const activeTab = ref<'map' | 'postcards' | 'journey' | 'settings'>('map')
const activePlayerId = ref<'A' | 'B'>('A')
const theme = ref<'day' | 'night'>('day')
const mapStyle = ref<string>('fresh')
const dailyReminderEnabled = ref(false)
const toastMessage = ref<string>('')
const flightEffect = ref<{
  id: number
  kind: 'postcard' | 'card' | 'stamp'
  color: string
  label?: string
} | null>(null)
const initialized = ref(false)
const isClientReady = ref(false)
const hasCompletedOnboarding = ref<boolean>(false)

// 預設使用空白中性狀態，徹底避免示範假資料在 SSR 或雲端登入前洩漏進畫面
const initData = createBlankState()
const space = ref<SpaceInfo>(initData.space)
const seasonHistory = ref<SeasonRecord[]>(initData.seasonHistory)
const dismissedSeasonReminderFor = ref<string>('')
const shouldOpenInviteModal = ref(false)
const SEEN_COUPON_ALERTS_KEY = 'wishcraft_seen_coupon_alerts_v1'
const seenCouponAlertKeys = ref<string[]>([])
if (import.meta.client) {
  try {
    const saved = localStorage.getItem(SEEN_COUPON_ALERTS_KEY)
    if (saved) seenCouponAlertKeys.value = JSON.parse(saved)
  } catch {
    seenCouponAlertKeys.value = []
  }
}
const travelers = ref<Record<'A' | 'B', TravelerProfile>>(initData.travelers)
const postcards = ref<PostcardItem[]>(initData.postcards)
const todayQuestion = ref<DailyQuestionRecord>(initData.todayQuestion)
const todayChallenge = ref<DailyChallengeRecord>(initData.todayChallenge)
const seenQuestionIndices = ref<number[]>(initData.seenQuestionIndices)
const seenChallengeIndices = ref<number[]>(initData.seenChallengeIndices)
const hasOpenedTodayOrb = ref<boolean>(initData.hasOpenedTodayOrb)
const savedQuestions = ref<DailyQuestionRecord[]>(initData.savedQuestions)
const savedChallenges = ref<DailyChallengeRecord[]>(initData.savedChallenges)
const wishPool = ref<WishPoolItem[]>(initData.wishPool)

let toastTimer: ReturnType<typeof setTimeout> | null = null
let flightEffectTimer: ReturnType<typeof setTimeout> | null = null
let flightEffectSeq = 0
const currentLocalDate = ref(getLocalToday())
let dateClockInitialized = false

function ensureDateClock() {
  if (!import.meta.client || dateClockInitialized) return
  dateClockInitialized = true
  const syncToday = () => {
    const next = getLocalToday()
    if (next !== currentLocalDate.value) {
      currentLocalDate.value = next
    }
  }
  window.addEventListener('focus', syncToday)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncToday()
  })
  window.setInterval(syncToday, 60_000)
}

export function getStationIndexFromProgress(progress: number): number {
  if (progress >= 99) return 5
  return Math.min(4, Math.floor(progress / 20))
}

export function useWishcraftStore() {
  const sync = useSupabaseSync()
  ensureDateClock()

  function resetToBlankCloudState() {
    const today = getRecentDate(0)
    const { record: freshQ } = createTodayQuestion(today, [], [])
    const { record: freshC } = createTodayChallenge(today, [], [])
    // 先以全新中性空白預設替換整個物件，不能沿用上一個帳號或示範模式的站點、標題或獎勵。
    travelers.value = createBlankState().travelers

    activeTab.value = 'map'
    activePlayerId.value = 'A'
    dismissedSeasonReminderFor.value = ''
    hasCompletedOnboarding.value = false
    toastMessage.value = ''
    flightEffect.value = null
    if (flightEffectTimer) {
      clearTimeout(flightEffectTimer)
      flightEffectTimer = null
    }
    space.value = {
      name: '我們的新旅程',
      inviteCode: '',
      sharedWish: '一起去一趟不趕行程的小旅行',
      seasonNumber: 1,
      seasonStartDate: today,
      seasonEndDate: getSmartSeasonEndDate(today, 90)
    }
    seasonHistory.value = []
    travelers.value.A = {
      ...travelers.value.A,
      id: 'A',
      name: '',
      avatarImage: '/images/avatar-a.jpg',
      color: '#d96b43',
      softColor: '#d96b4324',
      goalTitle: '健康減重 10 公斤',
      goalType: 'weight_loss',
      startValue: 68,
      currentValue: 68,
      targetValue: 58,
      unit: 'kg',
      stepPoints: 0,
      mapProgress: 0,
      isRechargingToday: false,
      weeklyRechargeUsed: 0,
      weeklyRechargeQuota: 2,
      metricLogs: [],
      stages: travelers.value.A.stages.map(s => ({
        ...s,
        unlocked: false,
        unlockedAt: undefined,
        celebrated: false
      })),
      habits: []
    }
    travelers.value.B = {
      ...travelers.value.B,
      id: 'B',
      name: '旅伴',
      avatarImage: '/images/avatar-b.jpg',
      color: '#4a8db7',
      softColor: '#4a8db724',
      goalTitle: '等待旅伴加入後設定',
      goalType: 'numeric_up',
      startValue: 0,
      currentValue: 0,
      targetValue: 100,
      unit: '%',
      stepPoints: 0,
      mapProgress: 0,
      isRechargingToday: false,
      rechargeUsedThisWeek: 0,
      weeklyRechargeQuota: 2,
      metricLogs: [],
      stages: travelers.value.B.stages.map(s => ({
        ...s,
        unlocked: false,
        unlockedAt: undefined,
        celebrated: false
      })),
      habits: []
    }
    postcards.value = []
    savedQuestions.value = []
    savedChallenges.value = []
    wishPool.value = []
    seenQuestionIndices.value = []
    seenChallengeIndices.value = []
    todayQuestion.value = freshQ
    todayChallenge.value = freshC
    hasOpenedTodayOrb.value = false
    dailyReminderEnabled.value = false
  }

  let authEpoch = 0

  async function hydrateFromSupabase(user: User) {
    if (!sync.client) return
    const uid = user.id
    const startedAtEpoch = authEpoch
    const isCurrentSession = () => authEpoch === startedAtEpoch && sync.authUser.value?.id === uid
    if (!isCurrentSession()) return

    // 首次切換成真實雲端帳號時，先徹底清空本機示範模式殘留資料（避免殘留「至」、假進度、假明信片）
    activePlayerId.value = 'A'
    if (!sync.isCloudSynced.value) {
      resetToBlankCloudState()
    }

    // 1. 讀取自己的 Profile
    const { data: myProfile } = await sync.client
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle()
    if (!isCurrentSession()) return

    const profileCompletedOnboarding = Boolean(myProfile?.has_completed_onboarding)
    // 私有頭像路徑先暫存，等批次換成（快取的）Signed URL 後再寫入畫面，避免短暫出現無效 storage:// 造成頭像閃爍
    const rawAvatarA = myProfile?.avatar_url || ''
    if (myProfile) {
      travelers.value.A.name = myProfile.display_name || travelers.value.A.name
      travelers.value.A.mapCharacterId = myProfile.map_character_id || travelers.value.A.mapCharacterId || 'traveler-beret'
      travelers.value.A.color = myProfile.accent_color || travelers.value.A.color
      travelers.value.A.softColor = `${travelers.value.A.color}24`
      if (typeof myProfile.map_style === 'string' && myProfile.map_style) {
        mapStyle.value = getMapTheme(myProfile.map_style).id
      }
      dailyReminderEnabled.value = Boolean(myProfile.daily_reminder_enabled)
    }

    // 2. 讀取自己所屬的雙人空間
    const { data: myMembership, error: membershipError } = await sync.client
      .from('space_members')
      .select('*')
      .eq('user_id', uid)
      .maybeSingle()
    if (!isCurrentSession()) return

    if (membershipError) {
      showToast('無法讀取旅途資料，請稍後重新整理再試。')
      return
    }

    if (!myMembership) {
      sync.currentSpaceId.value = null
      sync.partnerUserId.value = null
      sync.partnerStatus.value = 'none'
      sync.isCloudSynced.value = false
      // 沒有進行中旅程（包含新帳號、剛離開或剛封存原旅程）時，導回引導流程以開啟或加入新旅程
      hasCompletedOnboarding.value = false
      return
    }

    const spaceId = myMembership.space_id as string
    sync.currentSpaceId.value = spaceId
    hasCompletedOnboarding.value = profileCompletedOnboarding
    activePlayerId.value = 'A'

    const todayStr = getRecentDate(0)
    const weekStartStr = getRecentDate(6)

    const [
      { data: sp },
      { data: members },
      { data: allStages },
      { data: allHabits },
      { data: allLogs },
      { data: weekCheckins },
      { data: allPostcards },
      { data: allWishes },
      { data: allQuestions },
      { data: allChallenges }
    ] = await Promise.all([
      sync.client.from('spaces').select('*').eq('id', spaceId).maybeSingle(),
      sync.client.from('space_members').select('*').eq('space_id', spaceId),
      sync.client.from('stages').select('*').eq('space_id', spaceId).order('stage_index'),
      sync.client.from('habits').select('*').eq('space_id', spaceId).eq('active', true).order('sort_order'),
      sync.client.from('metric_logs').select('*').eq('space_id', spaceId).order('log_date'),
      sync.client.from('checkins').select('*').eq('space_id', spaceId).gte('log_date', weekStartStr),
      sync.client.from('postcards').select('*').eq('space_id', spaceId).order('created_at', { ascending: false }),
      sync.client.from('wish_pool').select('*').eq('space_id', spaceId).order('created_at', { ascending: false }),
      sync.client.from('daily_questions').select('*').eq('space_id', spaceId).order('quest_date', { ascending: false }),
      sync.client.from('daily_challenges').select('*').eq('space_id', spaceId).order('quest_date', { ascending: false })
    ])
    if (!isCurrentSession()) return

    if (sp) {
      const startDate = sp.season_start_date ? String(sp.season_start_date).slice(0, 10) : todayStr
      const endDate = sp.season_end_date ? String(sp.season_end_date).slice(0, 10) : getSmartSeasonEndDate(startDate, 90)
      const resolvedTheme = getMapTheme(sp.map_theme || space.value.mapTheme).id
      space.value = {
        name: sp.name,
        inviteCode: sp.invite_code,
        sharedWish: sp.shared_wish,
        mapTheme: resolvedTheme,
        seasonNumber: Number(sp.season_number ?? 1),
        seasonStartDate: startDate,
        seasonEndDate: endDate
      }
      mapStyle.value = resolvedTheme
    }
    const rawSeasonHistory: SeasonRecord[] | null = Array.isArray(sp?.season_history)
      ? (sp.season_history as SeasonRecord[]).map(rec => ({
          ...rec,
          players: {
            A: rec.players?.A ? { ...rec.players.A } : rec.players?.A,
            B: rec.players?.B ? { ...rec.players.B } : rec.players?.B
          }
        }))
      : null

    const partnerMember = (members || []).find(m => m.user_id !== uid)
    sync.partnerUserId.value = partnerMember?.user_id || null
    if (!partnerMember) {
      sync.partnerStatus.value = 'none'
    } else if (partnerMember.status === 'left') {
      sync.partnerStatus.value = 'left'
    } else {
      sync.partnerStatus.value = 'active'
    }

    let rawAvatarB = ''
    if (partnerMember) {
      const { data: pProf } = await sync.client
        .from('profiles')
        .select('*')
        .eq('id', partnerMember.user_id)
        .maybeSingle()
      if (!isCurrentSession()) return

      if (pProf) {
        travelers.value.B.name = pProf.display_name || '旅伴'
        rawAvatarB = pProf.avatar_url || ''
        travelers.value.B.mapCharacterId = pProf.map_character_id || 'traveler-beanie'
        travelers.value.B.color = pProf.accent_color || '#4a8db7'
        travelers.value.B.softColor = `${travelers.value.B.color}24`
      }
    }

    const applyMemberToSlot = (slot: 'A' | 'B', memberRow: any) => {
      if (!memberRow) return
      const t = travelers.value[slot]
      const mUid = memberRow.user_id
      t.goalTitle = memberRow.goal_title || t.goalTitle
      t.goalType = memberRow.goal_type || t.goalType
      t.startValue = Number(memberRow.goal_start_value ?? t.startValue)
      t.targetValue = Number(memberRow.goal_target_value ?? t.targetValue)
      t.unit = memberRow.goal_unit || t.unit
      t.stepPoints = Number(memberRow.step_points ?? 0)
      t.weeklyRechargeQuota = Number(memberRow.weekly_recharge_quota ?? 2)

      const mStages = (allStages || []).filter(s => s.user_id === mUid)
      if (mStages.length > 0) {
        t.stages = mStages.map(s => ({
          index: s.stage_index,
          title: s.title,
          targetLabel: s.target_label,
          targetValue: Number(s.target_value ?? 0),
          rewardTitle: s.reward_title,
          unlocked: Boolean(s.unlocked_at),
          unlockedAt: s.unlocked_at ? String(s.unlocked_at).slice(0, 10) : undefined,
          celebrated: Boolean(s.celebrated_at)
        }))
      }

      const mWeekCheckins = (weekCheckins || []).filter(c => c.user_id === mUid)
      const mTodayCheckins = mWeekCheckins.filter(c => c.log_date === todayStr)
      const todayRechargeRow = mTodayCheckins.find(c => c.is_recharge_day)
      t.isRechargingToday = Boolean(todayRechargeRow)
      t.todayRechargeNote = todayRechargeRow?.note || undefined
      t.rechargeUsedThisWeek = mWeekCheckins.filter(c => c.is_recharge_day).length
      const doneHabitIds = new Set(mTodayCheckins.filter(c => c.habit_id).map(c => c.habit_id))

      const mHabits = (allHabits || []).filter(h => h.user_id === mUid)
      t.habits = mHabits.map(h => ({
        id: h.id,
        title: h.title,
        subtitle: h.subtitle || '',
        icon: '',
        tier: 'core',
        points: 10,
        doneToday: doneHabitIds.has(h.id)
      }))

      const mLogs = (allLogs || []).filter(l => l.user_id === mUid)
      if (mLogs.length > 0) {
        t.metricLogs = mLogs.map(l => ({
          date: l.log_date,
          value: Number(l.value),
          note: l.note || undefined
        }))
        t.currentValue = t.metricLogs[t.metricLogs.length - 1].value
      } else {
        t.currentValue = t.startValue
      }
      recomputeMapProgress(t)
    }

    applyMemberToSlot('A', myMembership)
    if (partnerMember) applyMemberToSlot('B', partnerMember)

    const idToSlot = (id: string): 'A' | 'B' => (id === uid ? 'A' : 'B')

    const nextPostcards: Postcard[] | null = allPostcards
      ? allPostcards.map(p => ({
          id: p.id,
          fromId: idToSlot(p.from_user_id),
          toId: idToSlot(p.to_user_id),
          stationIndex: p.station_index ?? 0,
          stationName: p.station_name,
          postmarkLabel: p.postmark_label,
          stampEmoji: '',
          theme: 'terracotta',
          message: p.message,
          couponTitle: p.coupon_title || undefined,
          couponStatus: p.coupon_status || undefined,
          couponVerifiedAt: p.coupon_verified_at ? String(p.coupon_verified_at).slice(0, 10) : undefined,
          createdAt: String(p.created_at).slice(0, 10),
          read: Boolean(p.read_at)
        }))
      : null

    if (allWishes) {
      wishPool.value = allWishes.map(w => ({
        id: w.id,
        authorId: idToSlot(w.author_id),
        scope: w.scope === 'personal' ? 'personal' : 'together',
        title: w.title,
        note: w.note || undefined,
        resonatedBy: (w.resonated_by || []).map((rid: string) => idToSlot(rid)),
        fulfilled: Boolean(w.fulfilled),
        fulfilledAt: w.fulfilled_at || undefined,
        createdAt: String(w.created_at).slice(0, 10)
      }))
    }

    if (allQuestions) {
      const mappedQ: DailyQuestionRecord[] = allQuestions.map(q => {
        const answers: Partial<Record<'A' | 'B', string>> = {}
        const answeredAt: Partial<Record<'A' | 'B', string>> = {}
        for (const [k, v] of Object.entries((q.answers || {}) as Record<string, string>)) {
          answers[idToSlot(k)] = v
        }
        for (const [k, v] of Object.entries((q.answered_at || {}) as Record<string, string>)) {
          answeredAt[idToSlot(k)] = v
        }
        return {
          id: q.id,
          date: q.quest_date,
          prompt: q.prompt,
          answers,
          answeredAt
        }
      })
      const todayRow = mappedQ.find(q => q.date === todayStr)
      if (todayRow) {
        todayQuestion.value = todayRow
      }
      savedQuestions.value = mappedQ.filter(q => q.date !== todayStr)
    }

    let nextTodayChallenge: DailyChallengeRecord | null = null
    let nextSavedChallenges: DailyChallengeRecord[] | null = null
    if (allChallenges) {
      const mappedC: DailyChallengeRecord[] = allChallenges.map(c => {
        const submissions: DailyChallengeRecord['submissions'] = {}
        for (const [k, v] of Object.entries((c.submissions || {}) as Record<string, any>)) {
          submissions[idToSlot(k)] = v ? { ...v } : v
        }
        return {
          id: c.id,
          date: c.quest_date,
          prompt: c.prompt,
          acceptedBy: (c.accepted_by || []).map((rid: string) => idToSlot(rid)),
          submissions
        }
      })
      nextTodayChallenge = mappedC.find(c => c.date === todayStr) || null
      nextSavedChallenges = mappedC.filter(c => c.date !== todayStr)
    }

    // 先批次換成快取的 1 小時限時 Signed URL，再一次性寫入畫面狀態（絕不讓 storage:// 閃現進 <img>）
    const mediaRawCandidates: Array<string | undefined | null> = [
      rawAvatarA || travelers.value.A.avatarImage,
      rawAvatarB || travelers.value.B.avatarImage
    ]
    for (const rec of rawSeasonHistory || seasonHistory.value) {
      mediaRawCandidates.push(rec.players?.A?.avatarImage, rec.players?.B?.avatarImage)
    }
    for (const card of nextPostcards || postcards.value) {
      if (card.couponTitle?.startsWith(TD_REPLY_PREFIX)) {
        try {
          const parsed = JSON.parse(card.couponTitle.slice(TD_REPLY_PREFIX.length))
          if (parsed?.photo) mediaRawCandidates.push(parsed.photo)
        } catch {
          // ignore malformed payload
        }
      }
    }
    const challengesToResolve = [
      ...(nextTodayChallenge ? [nextTodayChallenge] : [todayChallenge.value]),
      ...(nextSavedChallenges || savedChallenges.value)
    ]
    for (const ch of challengesToResolve) {
      mediaRawCandidates.push(ch.submissions.A?.photoDataUrl, ch.submissions.B?.photoDataUrl)
    }

    const signedMediaMap = await sync.resolveSignedMediaUrls(mediaRawCandidates)
    if (!isCurrentSession()) return

    const resolveDisplayUrl = (val?: string | null, fallback = ''): string => {
      if (!val) return fallback
      const path = extractPrivateMediaPath(val)
      if (path && signedMediaMap.has(path)) return signedMediaMap.get(path)!
      // 若私有路徑暫時簽署失敗，絕不把無效的 storage:// 寫進 DOM
      if (val.startsWith('storage://')) return fallback
      return val
    }

    const nextAvatarA = resolveDisplayUrl(rawAvatarA, travelers.value.A.avatarImage)
    if (nextAvatarA && travelers.value.A.avatarImage !== nextAvatarA) {
      travelers.value.A.avatarImage = nextAvatarA
    }
    if (partnerMember) {
      const nextAvatarB = resolveDisplayUrl(rawAvatarB, travelers.value.B.avatarImage || '/images/avatar-b.jpg')
      if (nextAvatarB && travelers.value.B.avatarImage !== nextAvatarB) {
        travelers.value.B.avatarImage = nextAvatarB
      }
    }

    if (rawSeasonHistory) {
      for (const rec of rawSeasonHistory) {
        if (rec.players?.A?.avatarImage) {
          rec.players.A.avatarImage = resolveDisplayUrl(rec.players.A.avatarImage, '/images/avatar-a.jpg')
        }
        if (rec.players?.B?.avatarImage) {
          rec.players.B.avatarImage = resolveDisplayUrl(rec.players.B.avatarImage, '/images/avatar-b.jpg')
        }
      }
      seasonHistory.value = rawSeasonHistory
    }
    if (nextPostcards) {
      for (const card of nextPostcards) {
        if (card.couponTitle?.startsWith(TD_REPLY_PREFIX)) {
          try {
            const parsed = JSON.parse(card.couponTitle.slice(TD_REPLY_PREFIX.length))
            if (parsed?.photo) {
              const resolved = resolveDisplayUrl(parsed.photo)
              if (resolved !== parsed.photo) {
                card.couponTitle = `${TD_REPLY_PREFIX}${JSON.stringify({ ...parsed, photo: resolved })}`
              }
            }
          } catch {
            // ignore
          }
        }
      }
      postcards.value = nextPostcards
    }
    if (nextTodayChallenge) {
      if (nextTodayChallenge.submissions.A?.photoDataUrl) {
        nextTodayChallenge.submissions.A.photoDataUrl = resolveDisplayUrl(nextTodayChallenge.submissions.A.photoDataUrl)
      }
      if (nextTodayChallenge.submissions.B?.photoDataUrl) {
        nextTodayChallenge.submissions.B.photoDataUrl = resolveDisplayUrl(nextTodayChallenge.submissions.B.photoDataUrl)
      }
      todayChallenge.value = nextTodayChallenge
    }
    if (nextSavedChallenges) {
      for (const ch of nextSavedChallenges) {
        if (ch.submissions.A?.photoDataUrl) {
          ch.submissions.A.photoDataUrl = resolveDisplayUrl(ch.submissions.A.photoDataUrl)
        }
        if (ch.submissions.B?.photoDataUrl) {
          ch.submissions.B.photoDataUrl = resolveDisplayUrl(ch.submissions.B.photoDataUrl)
        }
      }
      savedChallenges.value = nextSavedChallenges
    }

    sync.isCloudSynced.value = true
    sync.subscribeSpaceRealtime(spaceId, () => {
      hydrateFromSupabase(user)
    })
  }

  function restoreLocalState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed.space) {
          const todayFallback = getRecentDate(0)
          space.value = {
            ...parsed.space,
            seasonNumber: Number(parsed.space.seasonNumber ?? 1),
            seasonStartDate: parsed.space.seasonStartDate || todayFallback,
            seasonEndDate: parsed.space.seasonEndDate || getSmartSeasonEndDate(parsed.space.seasonStartDate || todayFallback, 90)
          }
        }
        if (Array.isArray(parsed.seasonHistory)) seasonHistory.value = parsed.seasonHistory
        if (parsed.travelers) {
          travelers.value = parsed.travelers
          // 啟動時先以最新公式靜默對齊進度，避免版本更新後第一次打卡因舊快取數值倒退
          recomputeMapProgress(travelers.value.A)
          recomputeMapProgress(travelers.value.B)
        }
        if (parsed.postcards) postcards.value = parsed.postcards
        if (parsed.savedQuestions) savedQuestions.value = parsed.savedQuestions
        if (parsed.savedChallenges) savedChallenges.value = parsed.savedChallenges
        if (parsed.wishPool) wishPool.value = parsed.wishPool
        if (parsed.theme === 'day' || parsed.theme === 'night') theme.value = parsed.theme
        if (typeof parsed.mapStyle === 'string' && parsed.mapStyle) mapStyle.value = getMapTheme(parsed.mapStyle).id
        if (parsed.activePlayerId === 'A' || parsed.activePlayerId === 'B') activePlayerId.value = parsed.activePlayerId
        if (typeof parsed.hasCompletedOnboarding === 'boolean') {
          hasCompletedOnboarding.value = parsed.hasCompletedOnboarding
        }

        if (parsed.seenQuestionIndices) seenQuestionIndices.value = parsed.seenQuestionIndices
        if (parsed.seenChallengeIndices) seenChallengeIndices.value = parsed.seenChallengeIndices

        const today = getRecentDate(0)
        // 跨日自動規則：若昨日有人參與就留進 saved 列表；沒動過就略過，並以智慧規則抽未出現過的新題
        if (parsed.todayQuestion && parsed.todayQuestion.date === today) {
          todayQuestion.value = parsed.todayQuestion
          hasOpenedTodayOrb.value = Boolean(parsed.hasOpenedTodayOrb)
        } else {
          if (parsed.todayQuestion && (parsed.todayQuestion.answers?.A || parsed.todayQuestion.answers?.B)) {
            if (!savedQuestions.value.some(q => q.id === parsed.todayQuestion.id)) {
              savedQuestions.value.unshift(parsed.todayQuestion)
            }
          }
          const completedQIdx = savedQuestions.value
            .filter(q => q.answers?.A && q.answers?.B)
            .map(q => DAILY_QUESTIONS_365.indexOf(q.prompt))
            .filter(i => i >= 0)
          const nextQ = createTodayQuestion(today, seenQuestionIndices.value, completedQIdx)
          todayQuestion.value = nextQ.record
          if (!seenQuestionIndices.value.includes(nextQ.pickedIndex)) {
            seenQuestionIndices.value.push(nextQ.pickedIndex)
          }
          hasOpenedTodayOrb.value = false
        }

        if (parsed.todayChallenge && parsed.todayChallenge.date === today) {
          todayChallenge.value = parsed.todayChallenge
        } else {
          if (
            parsed.todayChallenge &&
            (parsed.todayChallenge.acceptedBy?.length > 0 ||
              parsed.todayChallenge.submissions?.A ||
              parsed.todayChallenge.submissions?.B)
          ) {
            if (!savedChallenges.value.some(c => c.id === parsed.todayChallenge.id)) {
              savedChallenges.value.unshift(parsed.todayChallenge)
            }
          }
          const completedCIdx = savedChallenges.value
            .filter(c => c.submissions?.A && c.submissions?.B)
            .map(c => DAILY_CHALLENGES_365.indexOf(c.prompt))
            .filter(i => i >= 0)
          const nextC = createTodayChallenge(today, seenChallengeIndices.value, completedCIdx)
          todayChallenge.value = nextC.record
          if (!seenChallengeIndices.value.includes(nextC.pickedIndex)) {
            seenChallengeIndices.value.push(nextC.pickedIndex)
          }
        }
      }
    } catch {
      // Ignore corrupt local state
    }
  }

  function applyStateSnapshot(snap: ReturnType<typeof createInitialState>, completedOnboarding: boolean) {
    activePlayerId.value = 'A'
    space.value = snap.space
    seasonHistory.value = snap.seasonHistory
    travelers.value = snap.travelers
    postcards.value = snap.postcards
    todayQuestion.value = snap.todayQuestion
    todayChallenge.value = snap.todayChallenge
    seenQuestionIndices.value = snap.seenQuestionIndices
    seenChallengeIndices.value = snap.seenChallengeIndices
    hasOpenedTodayOrb.value = snap.hasOpenedTodayOrb
    savedQuestions.value = snap.savedQuestions
    savedChallenges.value = snap.savedChallenges
    wishPool.value = snap.wishPool
    hasCompletedOnboarding.value = completedOnboarding
  }

  function enterDemoMode() {
    applyStateSnapshot(createInitialState(), true)
    restoreLocalState()
  }

  function markClientReady() {
    isClientReady.value = true
  }

  const appScreen = computed<AppScreen>(() =>
    resolveAppScreen({
      isClientReady: isClientReady.value,
      isConfigured: sync.isConfigured,
      authLoading: sync.authLoading.value,
      isAuthenticated: Boolean(sync.authUser.value),
      bypassAuthForDemo: sync.bypassAuthForDemo.value,
      isPasswordRecovery: sync.isPasswordRecovery.value,
      hasCompletedOnboarding: hasCompletedOnboarding.value
    })
  )

  if (import.meta.client && !initialized.value) {
    initialized.value = true
    watch(
      () => sync.authUser.value?.id,
      (userId, previousUserId) => {
        if (userId === previousUserId) return
        authEpoch++
        if (previousUserId) resetToBlankCloudState()
      },
      { flush: 'sync' }
    )
    sync.initAuth(hydrateFromSupabase)
    // 僅在無 Supabase 設定時自動進入示範模式；雲端模式一律維持空白直到明確登入或點選示範模式
    if (!sync.isConfigured) {
      enterDemoMode()
    }
    watch(sync.bypassAuthForDemo, enabled => {
      if (enabled && !sync.authUser.value) {
        enterDemoMode()
      } else if (!enabled && !sync.authUser.value) {
        resetToBlankCloudState()
      }
    })

    document.documentElement.setAttribute('data-theme', theme.value)

    watch(
      [space, seasonHistory, travelers, postcards, todayQuestion, todayChallenge, seenQuestionIndices, seenChallengeIndices, hasOpenedTodayOrb, savedQuestions, savedChallenges, wishPool, theme, mapStyle, activePlayerId, hasCompletedOnboarding],
      () => {
        // 已登入雲端帳號時不覆寫本機示範模式快取，避免兩邊資料互染
        if (sync.authUser.value || (sync.isConfigured && !sync.bypassAuthForDemo.value)) return
        try {
          localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              space: space.value,
              seasonHistory: seasonHistory.value,
              travelers: travelers.value,
              postcards: postcards.value,
              todayQuestion: todayQuestion.value,
              todayChallenge: todayChallenge.value,
              seenQuestionIndices: seenQuestionIndices.value,
              seenChallengeIndices: seenChallengeIndices.value,
              hasOpenedTodayOrb: hasOpenedTodayOrb.value,
              savedQuestions: savedQuestions.value,
              savedChallenges: savedChallenges.value,
              wishPool: wishPool.value,
              theme: theme.value,
              mapStyle: mapStyle.value,
              activePlayerId: activePlayerId.value,
              hasCompletedOnboarding: hasCompletedOnboarding.value
            })
          )
        } catch {
          // Ignore quota errors
        }
      },
      { deep: true }
    )
  }

  const me = computed(() => travelers.value[activePlayerId.value])
  const partner = computed(() => travelers.value[activePlayerId.value === 'A' ? 'B' : 'A'])

  // 進行中的支線（跨日也保留！只要有人互動但尚未雙方完成）
  const pendingQuestions = computed(() => {
    const all = [todayQuestion.value, ...savedQuestions.value].filter(
      (q, i, arr) => arr.findIndex(x => x.id === q.id) === i
    )
    return all.filter(q => {
      const hasA = Boolean(q.answers.A)
      const hasB = Boolean(q.answers.B)
      return (hasA || hasB) && !(hasA && hasB)
    })
  })

  const completedQuestions = computed(() => {
    const all = [todayQuestion.value, ...savedQuestions.value].filter(
      (q, i, arr) => arr.findIndex(x => x.id === q.id) === i
    )
    return all.filter(q => Boolean(q.answers.A) && Boolean(q.answers.B))
  })

  const pendingChallenges = computed(() => {
    const all = [todayChallenge.value, ...savedChallenges.value].filter(
      (c, i, arr) => arr.findIndex(x => x.id === c.id) === i
    )
    return all.filter(c => {
      const engaged = c.acceptedBy.length > 0 || Boolean(c.submissions.A) || Boolean(c.submissions.B)
      const bothDone = Boolean(c.submissions.A) && Boolean(c.submissions.B)
      return engaged && !bothDone
    })
  })

  const completedChallenges = computed(() => {
    const all = [todayChallenge.value, ...savedChallenges.value].filter(
      (c, i, arr) => arr.findIndex(x => x.id === c.id) === i
    )
    return all.filter(c => Boolean(c.submissions.A) && Boolean(c.submissions.B))
  })

  // 等待「我」回應的支線數量（用來顯示在懸浮球上）
  const waitingForMeSideQuestCount = computed(() => {
    const qWait = pendingQuestions.value.filter(q => !q.answers[activePlayerId.value]).length
    const cWait = pendingChallenges.value.filter(c => !c.submissions[activePlayerId.value]).length
    return qWait + cWait
  })

  const TD_REPLY_PREFIX = '__TD_REPLY__:'
  const isInteractionCardRaw = (p: PostcardItem) =>
    p.postmarkLabel.startsWith('TRUTH ·') || p.postmarkLabel.startsWith('DARE ·')

  const regularPostcards = computed(() => postcards.value.filter(p => !isInteractionCardRaw(p)))

  const interactionCards = computed(() =>
    postcards.value
      .filter(p => isInteractionCardRaw(p))
      .map(p => {
        const type: 'truth' | 'dare' = p.postmarkLabel.startsWith('TRUTH ·') ? 'truth' : 'dare'
        let replyText = ''
        let replyPhotoUrl = ''
        let repliedAt = p.couponVerifiedAt || ''
        if (p.couponTitle?.startsWith(TD_REPLY_PREFIX)) {
          try {
            const parsed = JSON.parse(p.couponTitle.slice(TD_REPLY_PREFIX.length))
            replyText = parsed.text || ''
            replyPhotoUrl = parsed.photo || ''
            repliedAt = parsed.at || repliedAt
          } catch {
            // ignore malformed legacy reply
          }
        }
        return {
          id: p.id,
          type,
          fromId: p.fromId,
          toId: p.toId,
          prompt: p.message,
          createdAt: p.createdAt,
          replied: p.couponStatus === 'verified' || Boolean(replyText || replyPhotoUrl),
          replyText,
          replyPhotoUrl,
          repliedAt
        }
      })
  )

  const pendingInteractionCardCount = computed(() =>
    interactionCards.value.filter(c => c.toId === activePlayerId.value && !c.replied).length
  )

  const isPendingCouponForMe = (p: PostcardItem) =>
    Boolean(p.couponTitle) &&
    ((p.fromId === activePlayerId.value && p.couponStatus === 'requested') ||
      (p.toId === activePlayerId.value && p.couponStatus === 'fulfilled'))

  const couponAlertKey = (p: PostcardItem) => `${p.id}:${p.couponStatus || ''}`

  const pendingCouponAlertCount = computed(
    () =>
      regularPostcards.value.filter(
        p => isPendingCouponForMe(p) && !seenCouponAlertKeys.value.includes(couponAlertKey(p))
      ).length
  )

  const postcardAlertCount = computed(() =>
    regularPostcards.value.filter(
      p =>
        (p.toId === activePlayerId.value && !p.read) ||
        (isPendingCouponForMe(p) && !seenCouponAlertKeys.value.includes(couponAlertKey(p)))
    ).length
  )

  // 對方新丟進許願池、而我尚未回應（按「我也想去／幫你加油」）的數量
  const pendingWishResponseCount = computed(() =>
    wishPool.value.filter(
      w => !w.fulfilled && w.authorId !== activePlayerId.value && !w.resonatedBy.includes(activePlayerId.value)
    ).length
  )

  const unreadPostcardCount = computed(
    () =>
      postcardAlertCount.value +
      waitingForMeSideQuestCount.value +
      pendingInteractionCardCount.value +
      pendingWishResponseCount.value
  )

  const progressGap = computed(() => Math.round(me.value.mapProgress - partner.value.mapProgress))
  const isPartnerBehind = computed(() => partner.value.mapProgress < me.value.mapProgress - 3)
  const isMeBehind = computed(() => me.value.mapProgress < partner.value.mapProgress - 3)

  const isCoopCampfireLit = computed(() => {
    const meActive = me.value.isRechargingToday || me.value.habits.some(h => h.doneToday)
    const partnerActive = partner.value.isRechargingToday || partner.value.habits.some(h => h.doneToday)
    return meActive && partnerActive
  })

  // 本週旅途週報摘要數據
  const weeklySummary = computed(() => {
    const myMa = calculateMovingAverage(me.value.metricLogs, 7)
    const latest = myMa.length ? myMa[myMa.length - 1].avg : me.value.currentValue
    const weekAgo = myMa.length >= 7 ? myMa[myMa.length - 7].avg : (myMa[0]?.avg ?? me.value.startValue)
    const delta = Math.round((latest - weekAgo) * 100) / 100

    const myDoneHabits = me.value.habits.filter(h => h.doneToday).length
    const partnerDoneHabits = partner.value.habits.filter(h => h.doneToday).length

    return {
      myDelta: delta,
      myDeltaLabel:
        me.value.goalType === 'milestone_only'
          ? `已解鎖 ${me.value.stages.filter(s => s.unlocked).length} / 5 站`
          : `${delta > 0 ? '+' : ''}${delta} ${me.value.unit}`,
      myDoneHabits,
      myTotalHabits: me.value.habits.length,
      partnerDoneHabits,
      partnerTotalHabits: partner.value.habits.length,
      postcardsThisWeek: postcards.value.length,
      completedSideQuests: completedQuestions.value.length + completedChallenges.value.length,
      rechargeLeft: Math.max(0, me.value.weeklyRechargeQuota - me.value.rechargeUsedThisWeek)
    }
  })

  function showToast(msg: string) {
    toastMessage.value = msg
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      toastMessage.value = ''
    flightEffect.value = null
    if (flightEffectTimer) {
      clearTimeout(flightEffectTimer)
      flightEffectTimer = null
    }
    }, 3400)
  }

  function triggerFlightEffect(kind: 'postcard' | 'card' | 'stamp', color: string, label?: string) {
    if (!import.meta.client) return
    if (flightEffectTimer) clearTimeout(flightEffectTimer)
    flightEffect.value = {
      id: ++flightEffectSeq,
      kind,
      color,
      label
    }
    flightEffectTimer = setTimeout(() => {
      flightEffect.value = null
      flightEffectTimer = null
    }, 1350)
  }

  function fireWarmConfetti() {
    if (!import.meta.client) return
    confetti({
      particleCount: 55,
      spread: 68,
      origin: { y: 0.72 },
      colors: ['#d96b43', '#4f8a6e', '#e59a24', '#4a8db7', '#f6efe2']
    })
  }

  function notifyPartnerBg(title: string, body: string) {
    if (!import.meta.client || !sync.client || !sync.partnerUserId.value) return
    sync.client.auth.getSession().then(({ data }) => {
      const accessToken = data.session?.access_token
      if (!accessToken || !sync.partnerUserId.value) return
      $fetch('/api/notify/partner', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`
        },
        body: {
          toUserId: sync.partnerUserId.value,
          title,
          body
        }
      }).catch(() => {})
    }).catch(() => {})
  }

  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  const isUuid = (id: string) => UUID_RE.test(id)

  function slotToUuid(slot: 'A' | 'B'): string | null {
    if (slot === 'A') return sync.authUser.value?.id || null
    return sync.partnerUserId.value || null
  }

  function syncMyStagesToSupabase(t: TravelerProfile) {
    if (!sync.client || !sync.authUser.value || !sync.currentSpaceId.value) return
    if (t.id !== 'A') return
    const spaceId = sync.currentSpaceId.value
    const uid = sync.authUser.value.id
    const rows = t.stages.map(st => ({
      space_id: spaceId,
      user_id: uid,
      stage_index: st.index,
      title: st.title,
      target_label: st.targetLabel,
      target_value: st.targetValue,
      reward_title: st.rewardTitle,
      unlocked_at: st.unlocked ? (st.unlockedAt ? `${st.unlockedAt}T00:00:00Z` : new Date().toISOString()) : null,
      celebrated_at: st.unlocked && st.celebrated ? new Date().toISOString() : null
    }))
    sync.client.from('stages').upsert(rows, { onConflict: 'space_id,user_id,stage_index' }).then(() => {})
  }

  // 尚未展示過慶賀的已達標站點（每次只展示最新抵達的那一站）
  const pendingCelebrationStage = computed(() => {
    const uncelebrated = me.value.stages.filter(st => st.unlocked && !st.celebrated)
    return uncelebrated.length ? uncelebrated[uncelebrated.length - 1] : null
  })

  function dismissStageCelebration(shouldNotifyPartner: boolean) {
    const st = pendingCelebrationStage.value
    if (!st) return
    // 一併標記所有已解鎖站點為已慶賀，避免重整或關窗後連跳多張
    for (const s of me.value.stages) {
      if (s.unlocked) s.celebrated = true
    }
    syncMyStagesToSupabase(me.value)
    if (shouldNotifyPartner) {
      const biome = getThemeStation(mapStyle.value, st.index)
      const stationLabel = biome.name || st.title
      sendPostcard({
        message: `我已經順利抵達【${stationLabel}】囉！完成第 ${st.index} 階段目標（${st.targetLabel}），一起繼續往前走！`,
        stampEmoji: biome.emoji || '',
        theme: 'sage',
        stationIndexOverride: st.index,
        customToast: `已向 ${partner.value.name} 報喜並寄出【第 ${st.index} 站】紀念明信片！`,
        customPushTitle: `${me.value.name} 已抵達【${stationLabel}】！`
      })
    }
  }

  function previewStageCelebration() {
    const nextStage = me.value.stages.find(st => !st.unlocked) || me.value.stages[0]
    if (!nextStage) return
    nextStage.unlocked = true
    nextStage.unlockedAt = nextStage.unlockedAt || getRecentDate(0)
    nextStage.celebrated = false
    recomputeMapProgress(me.value)
  }

  function recomputeMapProgress(t: TravelerProfile) {
    if (t.goalType !== 'milestone_only') {
      // 直接以目前最新數值計算地圖進度與階段達標，避免歷史或階段小記的舊值污染解鎖狀態
      const latestVal = t.currentValue
      const newlyUnlockedStages: StageMilestone[] = []
      for (const st of t.stages) {
        const hit =
          t.goalType === 'weight_loss'
            ? latestVal <= st.targetValue
            : latestVal >= st.targetValue
        if (hit && !st.unlocked) {
          st.unlocked = true
          st.unlockedAt = getRecentDate(0)
          st.celebrated = false
          newlyUnlockedStages.push(st)
        } else if (!hit && st.unlocked) {
          // 若不小心輸入錯誤數值後改回，自動取消誤觸的達標狀態
          st.unlocked = false
          st.unlockedAt = undefined
          st.celebrated = false
        }
      }
      // 一次跨越多站時，只保留最高站跳一張慶賀卡，避免連彈 5 次
      if (newlyUnlockedStages.length > 1) {
        for (let i = 0; i < newlyUnlockedStages.length - 1; i++) {
          newlyUnlockedStages[i].celebrated = true
        }
      }
      const newlyUnlocked = newlyUnlockedStages.length
        ? newlyUnlockedStages[newlyUnlockedStages.length - 1].title
        : null
      // 地圖進度 100% 純由目標決定，與微習慣互動積分徹底分離
      t.mapProgress = calculateGoalProgress(t)
      return newlyUnlocked
    }

    t.mapProgress = calculateGoalProgress(t)
    return null
  }

  function toggleHabit(habitId: string) {
    const t = me.value
    const habit = t.habits.find(h => h.id === habitId)
    if (!habit) return

    habit.doneToday = !habit.doneToday
    if (habit.doneToday) {
      t.stepPoints += 1
      if (t.stepPoints >= 10) {
        showToast(`已完成「${habit.title}」！互動積分已滿 ${t.stepPoints} 點，可換真心話或大冒險`)
      } else {
        showToast(`已完成「${habit.title}」（互動積分 +1，目前 ${t.stepPoints}/10）`)
      }
      if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
        sync.client
          .from('checkins')
          .insert({
            space_id: sync.currentSpaceId.value,
            user_id: sync.authUser.value.id,
            habit_id: habit.id,
            log_date: getRecentDate(0)
          })
          .then(() => {})
        sync.client
          .from('space_members')
          .update({ step_points: t.stepPoints })
          .eq('space_id', sync.currentSpaceId.value)
          .eq('user_id', sync.authUser.value.id)
          .then(() => {})
      }
    } else {
      t.stepPoints = Math.max(0, t.stepPoints - 1)
      if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
        sync.client
          .from('checkins')
          .delete()
          .eq('space_id', sync.currentSpaceId.value)
          .eq('user_id', sync.authUser.value.id)
          .eq('habit_id', habit.id)
          .eq('log_date', getRecentDate(0))
          .then(() => {})
        sync.client
          .from('space_members')
          .update({ step_points: t.stepPoints })
          .eq('space_id', sync.currentSpaceId.value)
          .eq('user_id', sync.authUser.value.id)
          .then(() => {})
      }
    }
  }

  // 微習慣互動積分兌換（滿 10 點可換一張真心話或輕鬆大冒險送給旅伴）
  function redeemTruthOrDareCard(payload: { type: 'truth' | 'dare'; prompt: string }): boolean {
    const cost = 10
    const sender = me.value
    const receiver = partner.value
    if (sender.stepPoints < cost) {
      showToast(`互動積分還差 ${cost - sender.stepPoints} 點（滿 10 點可兌換）`)
      return false
    }
    const cleanPrompt = payload.prompt.trim()
    if (!cleanPrompt) return false

    sender.stepPoints -= cost
    const isTruth = payload.type === 'truth'
    const stationName = isTruth ? '微習慣真心話卡' : '微習慣大冒險卡'
    const postmarkLabel = isTruth ? 'TRUTH · 真心話指定卡' : 'DARE · 輕鬆大冒險卡'

    const card: PostcardItem = {
      id: `td-${Date.now()}`,
      fromId: sender.id,
      toId: receiver.id,
      stationIndex: getStationIndexFromProgress(sender.mapProgress),
      stationName,
      postmarkLabel,
      stampEmoji: '',
      theme: isTruth ? 'terracotta' : 'sage',
      message: cleanPrompt,
      couponTitle: '__TD_PENDING__',
      couponStatus: 'requested',
      createdAt: getRecentDate(0),
      read: false
    }

    postcards.value.unshift(card)
    triggerFlightEffect('card', sender.color, isTruth ? '真心話卡' : '輕鬆大冒險')
    showToast(`已兌換並送出【${isTruth ? '真心話卡' : '輕鬆大冒險卡'}】給 ${receiver.name}！`)
    notifyPartnerBg(
      `${sender.name} 用微習慣積分送來一張${isTruth ? '真心話卡' : '輕鬆大冒險卡'}！`,
      cleanPrompt.slice(0, 60)
    )

    if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      const uid = sync.authUser.value.id
      const spaceId = sync.currentSpaceId.value
      sync.client
        .from('space_members')
        .update({ step_points: sender.stepPoints })
        .eq('space_id', spaceId)
        .eq('user_id', uid)
        .then(() => {})

      const toUid = sync.partnerUserId.value || uid
      sync.client
        .from('postcards')
        .insert({
          space_id: spaceId,
          from_user_id: uid,
          to_user_id: toUid,
          station_index: card.stationIndex,
          station_name: stationName,
          postmark_label: postmarkLabel,
          message: cleanPrompt,
          coupon_title: '__TD_PENDING__',
          coupon_status: 'requested'
        })
        .select('id')
        .single()
        .then(({ data }) => {
          if (data?.id) card.id = data.id
        })
    }
    return true
  }

  // 對方在紀念冊「互動卡」直接打字／傳照片回覆，完成即永久收錄
  async function replyInteractionCard(cardId: string, replyText: string, photoDataUrl?: string) {
    const raw = postcards.value.find(p => p.id === cardId)
    if (!raw) return
    const cleanText = replyText.trim()
    if (!cleanText && !photoDataUrl) return

    let displayPhoto = photoDataUrl || ''
    let storedPhoto = toStoredMediaValue(displayPhoto)
    if (displayPhoto.startsWith('data:') && sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      const uploaded = await sync.uploadMediaToStorage(
        displayPhoto,
        `cards/${sync.currentSpaceId.value}/${cardId}-${Date.now()}.webp`
      )
      displayPhoto = uploaded.displayUrl
      storedPhoto = uploaded.storageRef
    }

    const todayStr = getRecentDate(0)
    const encodedForDisplay = `${TD_REPLY_PREFIX}${JSON.stringify({
      text: cleanText || '已完成互動挑戰！',
      photo: displayPhoto,
      at: todayStr
    })}`
    const encodedForDb = `${TD_REPLY_PREFIX}${JSON.stringify({
      text: cleanText || '已完成互動挑戰！',
      photo: storedPhoto,
      at: todayStr
    })}`

    raw.couponTitle = encodedForDisplay
    raw.couponStatus = 'verified'
    raw.couponVerifiedAt = todayStr
    raw.read = true

    const isTruth = raw.postmarkLabel.startsWith('TRUTH ·')
    triggerFlightEffect('stamp', me.value.color, '已收錄紀念冊')
    showToast(`已回覆${isTruth ? '真心話' : '大冒險'}，永久收錄進互動卡紀念冊！`)
    notifyPartnerBg(
      `${me.value.name} 回覆了你的${isTruth ? '真心話卡' : '輕鬆大冒險卡'}！`,
      (cleanText || '傳了一張完成照片給你').slice(0, 60)
    )

    if (sync.client && sync.authUser.value && isUuid(cardId)) {
      await sync.client
        .from('postcards')
        .update({
          coupon_title: encodedForDb,
          coupon_status: 'verified',
          coupon_verified_at: new Date().toISOString(),
          read_at: new Date().toISOString()
        })
        .eq('id', cardId)
    }
  }

  function addTestInteractionPoints(amount = 10) {
    me.value.stepPoints += amount
    showToast(`已補上 ${amount} 點測試用互動積分（目前 ${me.value.stepPoints} 點）`)
    if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      sync.client
        .from('space_members')
        .update({ step_points: me.value.stepPoints })
        .eq('space_id', sync.currentSpaceId.value)
        .eq('user_id', sync.authUser.value.id)
        .then(() => {})
    }
  }

  function activateRechargeDay(note: string) {
    const t = me.value
    if (t.isRechargingToday) return
    if (t.rechargeUsedThisWeek >= t.weeklyRechargeQuota) {
      showToast('本週的充電日額度已用完，下週一會自動補滿')
      return
    }
    t.isRechargingToday = true
    t.rechargeUsedThisWeek += 1
    t.todayRechargeNote = note.trim() || '今天先好好休息、補充能量！'
    t.todayMood = ''
    showToast(`已啟動今日充電日：「${t.todayRechargeNote}」`)
    notifyPartnerBg(`${t.name} 今天啟動了充電日`, `今日給自己的小放假：${t.todayRechargeNote}`)
    if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      sync.client
        .from('checkins')
        .insert({
          space_id: sync.currentSpaceId.value,
          user_id: sync.authUser.value.id,
          habit_id: null,
          log_date: getRecentDate(0),
          is_recharge_day: true,
          note: t.todayRechargeNote
        })
        .then(() => {})
    }
  }

  function logMetric(value: number, customDate?: string) {
    if (!Number.isFinite(value) || value < 0) return
    const t = me.value
    const targetDate = customDate || getRecentDate(0)
    const existing = t.metricLogs.find(m => m.date === targetDate)
    if (existing) {
      existing.value = value
    } else {
      t.metricLogs.push({ date: targetDate, value })
      t.metricLogs.sort((a, b) => a.date.localeCompare(b.date))
    }
    const latestEntry = t.metricLogs[t.metricLogs.length - 1]
    if (latestEntry) t.currentValue = latestEntry.value
    const unlockedStage = recomputeMapProgress(t)
    if (!unlockedStage) {
      showToast(`已記錄 ${targetDate}：${value} ${t.unit}`)
    }
    if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      sync.client
        .from('metric_logs')
        .upsert(
          {
            space_id: sync.currentSpaceId.value,
            user_id: sync.authUser.value.id,
            log_date: targetDate,
            value
          },
          { onConflict: 'space_id,user_id,log_date' }
        )
        .then(() => {})
      syncMyStagesToSupabase(t)
    }
  }

  async function logMilestoneNote(note: string, customDate?: string): Promise<{ ok: boolean; error?: string }> {
    const cleanNote = note.trim()
    if (!cleanNote) return { ok: false, error: '請輸入今日進度小記' }
    const t = me.value
    const targetDate = customDate || getRecentDate(0)
    const existing = t.metricLogs.find(m => m.date === targetDate)
    const preservedValue = existing
      ? existing.value
      : Number.isFinite(t.currentValue)
        ? t.currentValue
        : t.startValue
    if (existing) {
      existing.note = cleanNote
    } else {
      t.metricLogs.push({ date: targetDate, value: preservedValue, note: cleanNote })
      t.metricLogs.sort((a, b) => a.date.localeCompare(b.date))
    }

    if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      const { error } = await sync.client
        .from('metric_logs')
        .upsert(
          {
            space_id: sync.currentSpaceId.value,
            user_id: sync.authUser.value.id,
            log_date: targetDate,
            value: preservedValue,
            note: cleanNote
          },
          { onConflict: 'space_id,user_id,log_date' }
        )
      if (error) {
        showToast(`儲存進度小記失敗：${error.message}`)
        return { ok: false, error: error.message }
      }
    }

    showToast(`已記錄 ${targetDate} 進度小記！`)
    return { ok: true }
  }

  function toggleStageManual(travelerId: 'A' | 'B', stageIndex: number) {
    const t = travelers.value[travelerId]
    const st = t.stages.find(s => s.index === stageIndex)
    if (!st) return
    st.unlocked = !st.unlocked
    st.unlockedAt = st.unlocked ? getRecentDate(0) : undefined
    st.celebrated = st.unlocked ? false : true
    recomputeMapProgress(t)
    syncMyStagesToSupabase(t)
  }

  function sendPostcard(payload: {
    message: string
    stampEmoji: string
    theme: PostcardItem['theme']
    couponTitle?: string
    stationIndexOverride?: number
    customToast?: string
    customPushTitle?: string
  }) {
    const sender = me.value
    const receiver = partner.value
    const stationIdx =
      typeof payload.stationIndexOverride === 'number'
        ? payload.stationIndexOverride
        : getStationIndexFromProgress(sender.mapProgress)
    const station = getThemeStation(mapStyle.value, stationIdx)

    const card: PostcardItem = {
      id: `pc-${Date.now()}`,
      fromId: sender.id,
      toId: receiver.id,
      stationIndex: station.index,
      stationName: station.name,
      postmarkLabel: station.name,
      stampEmoji: payload.stampEmoji,
      theme: payload.theme,
      message: payload.message.trim(),
      couponTitle: payload.couponTitle?.trim() || undefined,
      couponStatus: payload.couponTitle?.trim() ? 'unused' : undefined,
      createdAt: getRecentDate(0),
      read: false
    }

    postcards.value.unshift(card)

    triggerFlightEffect('postcard', sender.color, station.name)
    showToast(payload.customToast || `已蓋上【${station.name}】郵戳寄給 ${receiver.name}！`)
    notifyPartnerBg(
      payload.customPushTitle || `${sender.name} 從【${station.name}】寄了一張明信片給你！`,
      card.message.slice(0, 60)
    )

    if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      const toUid = sync.partnerUserId.value || sync.authUser.value.id
      sync.client
        .from('postcards')
        .insert({
          space_id: sync.currentSpaceId.value,
          from_user_id: sync.authUser.value.id,
          to_user_id: toUid,
          station_index: station.index,
          station_name: station.name,
          postmark_label: station.name,
          message: card.message,
          coupon_title: card.couponTitle || null,
          coupon_status: card.couponStatus || null
        })
        .select('id')
        .single()
        .then(({ data }) => {
          if (data?.id) card.id = data.id
        })
    }
  }

  function markPostcardRead(id: string) {
    const card = postcards.value.find(p => p.id === id)
    if (!card || card.read) return
    card.read = true
    if (sync.client && sync.authUser.value && isUuid(id)) {
      sync.client
        .from('postcards')
        .update({ read_at: new Date().toISOString() })
        .eq('id', id)
        .then(() => {})
    }
  }

  function markAllRegularPostcardsRead() {
    const unreadIds: string[] = []
    for (const card of postcards.value) {
      if (!card.interactionCard && card.toId === activePlayerId.value && !card.read) {
        card.read = true
        if (isUuid(card.id)) unreadIds.push(card.id)
      }
    }
    if (unreadIds.length > 0 && sync.client && sync.authUser.value) {
      sync.client
        .from('postcards')
        .update({ read_at: new Date().toISOString() })
        .in('id', unreadIds)
        .then(() => {})
    }
  }

  function markPendingCouponAlertsSeen() {
    const keysToAdd: string[] = []
    for (const card of regularPostcards.value) {
      if (isPendingCouponForMe(card)) {
        const key = couponAlertKey(card)
        if (!seenCouponAlertKeys.value.includes(key)) {
          keysToAdd.push(key)
        }
      }
    }
    if (keysToAdd.length > 0) {
      seenCouponAlertKeys.value = [...seenCouponAlertKeys.value, ...keysToAdd].slice(-200)
      if (import.meta.client) {
        try {
          localStorage.setItem(SEEN_COUPON_ALERTS_KEY, JSON.stringify(seenCouponAlertKeys.value))
        } catch {
          // ignore storage quota errors
        }
      }
    }
  }

  function requestCouponRedeem(id: string) {
    const card = postcards.value.find(p => p.id === id)
    if (!card || !card.couponTitle) return
    card.couponStatus = 'requested'
    showToast(`已召喚 ${travelers.value[card.fromId].name} 兌現「${card.couponTitle}」`)
    notifyPartnerBg(`${me.value.name} 正在使用小券！`, `快去現實中幫對方兌現【${card.couponTitle}】`)
    if (sync.client && sync.authUser.value && isUuid(id)) {
      sync.client.from('postcards').update({ coupon_status: 'requested' }).eq('id', id).then(() => {})
    }
  }

  function fulfillCouponRedeem(id: string) {
    const card = postcards.value.find(p => p.id === id)
    if (!card || !card.couponTitle) return
    card.couponStatus = 'fulfilled'
    showToast(`已回報完成兌現，等待 ${travelers.value[card.toId].name} 驗收蓋章`)
    notifyPartnerBg(`${me.value.name} 已完成兌現【${card.couponTitle}】`, '快進來點「驗收蓋章」收進紀念冊')
    if (sync.client && sync.authUser.value && isUuid(id)) {
      sync.client.from('postcards').update({ coupon_status: 'fulfilled' }).eq('id', id).then(() => {})
    }
  }

  function verifyCouponRedeem(id: string) {
    const card = postcards.value.find(p => p.id === id)
    if (!card || !card.couponTitle) return
    card.couponStatus = 'verified'
    card.couponVerifiedAt = getRecentDate(0)
    fireWarmConfetti()
    showToast('已蓋上「已實現」紀念章！')
    if (sync.client && sync.authUser.value && isUuid(id)) {
      sync.client
        .from('postcards')
        .update({
          coupon_status: 'verified',
          coupon_verified_at: new Date().toISOString()
        })
        .eq('id', id)
        .then(() => {})
    }
  }

  function markTodayOrbOpened() {
    hasOpenedTodayOrb.value = true
  }

  async function syncQuestionToSupabase(target: DailyQuestionRecord) {
    if (!sync.client || !sync.authUser.value || !sync.currentSpaceId.value) return
    const answersDb: Record<string, string> = {}
    const answeredAtDb: Record<string, string> = {}
    for (const slot of ['A', 'B'] as const) {
      const uid = slotToUuid(slot)
      if (uid && target.answers[slot]) answersDb[uid] = target.answers[slot]!
      if (uid && target.answeredAt?.[slot]) answeredAtDb[uid] = target.answeredAt[slot]!
    }
    const promptIndex = Math.max(0, DAILY_QUESTIONS_365.indexOf(target.prompt))
    const { data } = await sync.client
      .from('daily_questions')
      .upsert(
        {
          space_id: sync.currentSpaceId.value,
          quest_date: target.date,
          prompt_index: promptIndex,
          prompt: target.prompt,
          answers: answersDb,
          answered_at: answeredAtDb
        },
        { onConflict: 'space_id,quest_date' }
      )
      .select('id')
      .single()
    if (data?.id) target.id = data.id
  }

  async function syncChallengeToSupabase(target: DailyChallengeRecord, newPhotoDataUrl?: string) {
    if (!sync.client || !sync.authUser.value || !sync.currentSpaceId.value) return
    const myUid = sync.authUser.value.id
    if (newPhotoDataUrl && newPhotoDataUrl.startsWith('data:')) {
      const uploaded = await sync.uploadMediaToStorage(
        newPhotoDataUrl,
        `challenges/${sync.currentSpaceId.value}/${target.date}-${myUid}.webp`
      )
      if (target.submissions[activePlayerId.value]) {
        target.submissions[activePlayerId.value]!.photoDataUrl = uploaded.displayUrl
      }
    }
    const acceptedDb = target.acceptedBy.map(slot => slotToUuid(slot)).filter((v): v is string => Boolean(v))
    const submissionsDb: Record<string, any> = {}
    for (const slot of ['A', 'B'] as const) {
      const uid = slotToUuid(slot)
      const sub = target.submissions[slot]
      if (uid && sub) {
        submissionsDb[uid] = {
          ...sub,
          photoDataUrl: sub.photoDataUrl ? toStoredMediaValue(sub.photoDataUrl) : undefined
        }
      }
    }
    const promptIndex = Math.max(0, DAILY_CHALLENGES_365.indexOf(target.prompt))
    const { data } = await sync.client
      .from('daily_challenges')
      .upsert(
        {
          space_id: sync.currentSpaceId.value,
          quest_date: target.date,
          prompt_index: promptIndex,
          prompt: target.prompt,
          accepted_by: acceptedDb,
          submissions: submissionsDb
        },
        { onConflict: 'space_id,quest_date' }
      )
      .select('id')
      .single()
    if (data?.id) target.id = data.id
  }

  // 回答今日或進行中的問答（只有答過才會進紀念冊，未答的跨日自動略過）
  function answerDailyQuestion(questionId: string, answer: string) {
    if (!answer.trim()) return
    const target =
      todayQuestion.value.id === questionId
        ? todayQuestion.value
        : savedQuestions.value.find(q => q.id === questionId)
    if (!target) return

    target.answers[activePlayerId.value] = answer.trim()
    if (!target.answeredAt) target.answeredAt = {}
    target.answeredAt[activePlayerId.value] = getRecentDate(0)

    const bothAnswered = Boolean(target.answers.A) && Boolean(target.answers.B)
    const pushTitle = bothAnswered
      ? `${me.value.name} 回覆了營火問答，已解鎖雙方答案！`
      : `${me.value.name} 回答了今日營火問答`
    const pushBody = bothAnswered
      ? `「${target.prompt.slice(0, 32)}…」快來看看對方寫了什麼`
      : `「${target.prompt.slice(0, 32)}…」快來答題解鎖`

    if (bothAnswered) {
      fireWarmConfetti()
      showToast(`雙方都作答完成！已解鎖 ${partner.value.name} 的回答並收入紀念冊`)
      markPersistentArrivalGiftSeen(
        sync.currentSpaceId.value || 'local',
        sync.authUser.value?.id || activePlayerId.value,
        `question-unlocked:${target.id}`
      )
    } else {
      showToast(`已送出回答並保留至「進行中」，等待 ${partner.value.name} 解鎖`)
    }

    syncQuestionToSupabase(target)
      .then(() => {
        if (bothAnswered) {
          markPersistentArrivalGiftSeen(
            sync.currentSpaceId.value || 'local',
            sync.authUser.value?.id || activePlayerId.value,
            `question-unlocked:${target.id}`
          )
        }
      })
      .catch(() => {})
      .finally(() => {
        notifyPartnerBg(pushTitle, pushBody)
      })
  }

  // 接受今日小挑戰（只要 1 人按下收藏，就會保留在進行中等雙方完成）
  function acceptDailyChallenge(challengeId: string) {
    const target =
      todayChallenge.value.id === challengeId
        ? todayChallenge.value
        : savedChallenges.value.find(c => c.id === challengeId)
    if (!target) return
    if (!target.acceptedBy.includes(activePlayerId.value)) {
      target.acceptedBy.push(activePlayerId.value)
      showToast(`已收藏這題小挑戰至紀念冊「進行中」`)
      syncChallengeToSupabase(target)
        .catch(() => {})
        .finally(() => {
          notifyPartnerBg(`${me.value.name} 收藏了今日小挑戰`, target.prompt.slice(0, 48))
        })
    }
  }

  // 提交小挑戰成果（支援文字＋壓縮後 WebP 照片）
  function submitDailyChallenge(challengeId: string, note: string, photoDataUrl?: string) {
    if (!note.trim() && !photoDataUrl) return
    const target =
      todayChallenge.value.id === challengeId
        ? todayChallenge.value
        : savedChallenges.value.find(c => c.id === challengeId)
    if (!target) return

    if (!target.acceptedBy.includes(activePlayerId.value)) {
      target.acceptedBy.push(activePlayerId.value)
    }
    target.submissions[activePlayerId.value] = {
      note: note.trim() || '完成今日小挑戰！',
      photoDataUrl,
      doneAt: getRecentDate(0)
    }

    const bothDone = Boolean(target.submissions.A) && Boolean(target.submissions.B)
    const pushTitle = bothDone
      ? `${me.value.name} 完成了小挑戰，雙方紀錄已解鎖！`
      : `${me.value.name} 完成了今日小挑戰`
    const pushBody = bothDone
      ? (photoDataUrl ? '對方還附上了照片，快來紀念冊看完整紀錄！' : '快來看看對方的挑戰紀錄並收進紀念冊')
      : (photoDataUrl ? '對方附上了照片，快來看看並接力完成！' : '快來看看對方傳了什麼並接力完成')

    if (bothDone) {
      fireWarmConfetti()
      showToast('兩人都完成小挑戰！已永久收進紀念冊')
      markPersistentArrivalGiftSeen(
        sync.currentSpaceId.value || 'local',
        sync.authUser.value?.id || activePlayerId.value,
        `challenge-unlocked:${target.id}`
      )
    } else {
      showToast(`已送出你的挑戰紀錄，保留在進行中等待 ${partner.value.name} 完成`)
    }

    syncChallengeToSupabase(target, photoDataUrl)
      .then(() => {
        if (bothDone) {
          markPersistentArrivalGiftSeen(
            sync.currentSpaceId.value || 'local',
            sync.authUser.value?.id || activePlayerId.value,
            `challenge-unlocked:${target.id}`
          )
        }
      })
      .catch(() => {})
      .finally(() => {
        notifyPartnerBg(pushTitle, pushBody)
      })
  }

  async function updateTravelerAdmin(
    travelerId: 'A' | 'B',
    payload: {
      name: string
      goalTitle: string
      goalType: GoalType
      startValue: number
      targetValue: number
      unit: string
      weeklyRechargeQuota: number
      stages: StageMilestone[]
      autoRecalcStages?: boolean
    }
  ): Promise<{ ok: boolean; error?: string }> {
    const t = travelers.value[travelerId]
    const prevUnit = t.unit
    t.name = payload.name.trim() || t.name
    t.goalTitle = payload.goalTitle.trim() || t.goalTitle
    t.goalType = payload.goalType
    t.startValue = payload.startValue
    t.targetValue = payload.targetValue
    t.unit = payload.unit.trim() || t.unit
    t.weeklyRechargeQuota = Math.max(0, Math.min(7, payload.weeklyRechargeQuota))

    const cfg = getGoalTypeConfig(t.goalType)
    if (cfg.usesNumericMetric) {
      if (payload.autoRecalcStages) {
        t.stages = buildEvenlySpacedStages({
          goalType: t.goalType,
          startValue: t.startValue,
          targetValue: t.targetValue,
          unit: t.unit,
          stages: payload.stages
        })
      } else {
        t.stages = payload.stages.map(st => {
          const numericVal = Number.isFinite(Number(st.targetValue)) ? Number(st.targetValue) : t.targetValue
          return {
            ...st,
            targetValue: numericVal,
            targetLabel: formatStageTargetLabel({
              goalType: t.goalType,
              targetValue: numericVal,
              unit: t.unit
            })
          }
        })
      }
    } else {
      t.stages = payload.stages.map(st => ({ ...st }))
    }

    recomputeMapProgress(t)

    if (sync.client && sync.authUser.value && sync.currentSpaceId.value && travelerId === 'A') {
      const uid = sync.authUser.value.id
      const spaceId = sync.currentSpaceId.value
      const { error: memberErr } = await sync.client
        .from('space_members')
        .update({
          goal_title: t.goalTitle,
          goal_type: t.goalType,
          goal_start_value: t.startValue,
          goal_target_value: t.targetValue,
          goal_unit: t.unit,
          weekly_recharge_quota: t.weeklyRechargeQuota
        })
        .eq('space_id', spaceId)
        .eq('user_id', uid)

      if (memberErr) {
        showToast(`儲存目標設定失敗：${memberErr.message}`)
        return { ok: false, error: memberErr.message }
      }

      const { error: profErr } = await sync.client
        .from('profiles')
        .update({ display_name: t.name, updated_at: new Date().toISOString() })
        .eq('id', uid)

      if (profErr) {
        showToast(`同步名稱失敗：${profErr.message}`)
        return { ok: false, error: profErr.message }
      }

      syncMyStagesToSupabase(t)
    }

    showToast(`已更新 ${t.name} 的目標與 5 階段設定`)
    return { ok: true }
  }

  function addHabit(payload: { title: string; subtitle?: string; icon: string; tier: 'core' | 'bonus' }): boolean {
    const t = me.value
    const cleanTitle = payload.title.trim()
    if (!cleanTitle) return false
    if (hasDuplicateHabitTitle(t.habits.map(h => h.title), cleanTitle)) {
      showToast('這個微習慣已經在清單裡囉！')
      return false
    }
    const newHabit: MicroHabit = {
      id: `${t.id.toLowerCase()}-${Date.now()}`,
      title: cleanTitle,
      subtitle: (payload.subtitle || '').trim(),
      icon: payload.icon || '',
      tier: payload.tier,
      points: 10,
      doneToday: false
    }
    t.habits.push(newHabit)
    showToast(`已新增微習慣「${newHabit.title}」`)
    if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      sync.client
        .from('habits')
        .insert({
          space_id: sync.currentSpaceId.value,
          user_id: sync.authUser.value.id,
          title: newHabit.title,
          subtitle: newHabit.subtitle,
          sort_order: t.habits.length - 1
        })
        .select('id')
        .single()
        .then(({ data }) => {
          if (data?.id) newHabit.id = data.id
        })
    }
    return true
  }

  function removeHabit(habitId: string) {
    me.value.habits = me.value.habits.filter(h => h.id !== habitId)
    if (sync.client && sync.authUser.value && isUuid(habitId)) {
      sync.client.from('habits').update({ active: false }).eq('id', habitId).then(() => {})
    }
  }

  function toggleTheme() {
    theme.value = theme.value === 'day' ? 'night' : 'day'
    if (import.meta.client) {
      document.documentElement.setAttribute('data-theme', theme.value)
    }
  }

  function switchDemoPlayer() {
    activePlayerId.value = activePlayerId.value === 'A' ? 'B' : 'A'
    showToast(`已切換視角為：${me.value.name}`)
  }

  async function updateMyProfile(payload: { name: string; avatarImage: string; color: string; mapCharacterId?: string }) {
    const t = me.value
    t.name = payload.name.trim() || t.name
    t.avatarImage = payload.avatarImage || t.avatarImage
    t.color = payload.color || t.color
    t.softColor = `${t.color}24`
    if (payload.mapCharacterId !== undefined) {
      t.mapCharacterId = payload.mapCharacterId
    }
    showToast('已更新個人資料與小旅人')

    if (sync.client && sync.authUser.value) {
      const uid = sync.authUser.value.id
      let storedAvatar = toStoredMediaValue(t.avatarImage)
      if (t.avatarImage.startsWith('data:')) {
        const uploaded = await sync.uploadMediaToStorage(t.avatarImage, `avatars/${uid}/avatar.webp`)
        t.avatarImage = uploaded.displayUrl
        storedAvatar = uploaded.storageRef
      }
      const { error: profUpdateErr } = await sync.client
        .from('profiles')
        .update({
          display_name: t.name,
          avatar_url: storedAvatar,
          map_character_id: t.mapCharacterId || 'traveler-beret',
          accent_color: t.color,
          map_style: mapStyle.value,
          updated_at: new Date().toISOString()
        })
        .eq('id', uid)
      if (profUpdateErr) {
        showToast(`更新個人資料失敗：${profUpdateErr.message}`)
        return
      }
    }
  }

  async function setDailyReminderEnabled(enabled: boolean): Promise<{ ok: boolean; error?: string }> {
    const prev = dailyReminderEnabled.value
    dailyReminderEnabled.value = enabled
    if (sync.client && sync.authUser.value) {
      const { error } = await sync.client
        .from('profiles')
        .update({
          daily_reminder_enabled: enabled,
          updated_at: new Date().toISOString()
        })
        .eq('id', sync.authUser.value.id)
      if (error) {
        dailyReminderEnabled.value = prev
        showToast('更新每日提醒設定失敗，請確認已完成資料庫遷移。')
        return { ok: false, error: error.message }
      }
    }
    showToast(enabled ? '已開啟每日 21:00 溫柔打卡提醒' : '已關閉每日 21:00 打卡提醒')
    return { ok: true }
  }

  function updateCurrentSeasonDates(startDate: string, endDate: string): { ok: boolean; error?: string } {
    const check = validateSeasonDateRange(startDate, endDate)
    if (!check.valid) {
      return { ok: false, error: check.error }
    }
    space.value.seasonStartDate = startDate
    space.value.seasonEndDate = endDate
    if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      sync.client
        .from('spaces')
        .update({
          season_start_date: startDate,
          season_end_date: endDate
        })
        .eq('id', sync.currentSpaceId.value)
        .then(() => {})
    }
    notifyPartnerBg(
      '本季旅程區間已調整',
      `${me.value.name} 將本季日期更新為 ${startDate} ～ ${endDate}（共 ${check.days} 天）`
    )
    showToast(`已更新本季區間：${startDate} ～ ${endDate}（共 ${check.days} 天）`)
    return { ok: true }
  }

  function updateSpaceMeta(payload: { name?: string; sharedWish?: string; mapStyle?: string }) {
    if (payload.name !== undefined && payload.name.trim()) {
      space.value.name = payload.name.trim()
    }
    if (payload.sharedWish !== undefined && payload.sharedWish.trim()) {
      space.value.sharedWish = payload.sharedWish.trim()
    }
    if (payload.mapStyle) {
      mapStyle.value = getMapTheme(payload.mapStyle).id
    }
    if (sync.client && sync.authUser.value) {
      if (sync.currentSpaceId.value && (payload.name !== undefined || payload.sharedWish !== undefined)) {
        sync.client
          .from('spaces')
          .update({
            name: space.value.name,
            shared_wish: space.value.sharedWish
          })
          .eq('id', sync.currentSpaceId.value)
          .then(({ error }) => {
            if (error) showToast(`更新旅程設定失敗：${error.message}`)
          })
      }
      if (payload.mapStyle) {
        sync.client
          .from('profiles')
          .update({ map_style: payload.mapStyle, updated_at: new Date().toISOString() })
          .eq('id', sync.authUser.value.id)
          .then(({ error }) => {
            if (error) showToast(`更新地圖風格失敗：${error.message}`)
          })
      }
    }
  }

  function addWishToPool(payload: { title: string; note?: string; scope: 'together' | 'personal' }) {
    if (!payload.title.trim()) return
    const item: WishPoolItem = {
      id: `w-${Date.now()}`,
      authorId: activePlayerId.value,
      scope: payload.scope,
      title: payload.title.trim(),
      note: payload.note?.trim() || undefined,
      resonatedBy: [activePlayerId.value],
      fulfilled: false,
      createdAt: getRecentDate(0)
    }
    wishPool.value.unshift(item)
    showToast('已把心願丟進許願池')
    notifyPartnerBg(`${me.value.name} 在許願池丟了一個新心願`, item.title)

    if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      const uid = sync.authUser.value.id
      sync.client
        .from('wish_pool')
        .insert({
          space_id: sync.currentSpaceId.value,
          author_id: uid,
          scope: item.scope,
          title: item.title,
          note: item.note || null,
          resonated_by: [uid]
        })
        .select('id')
        .single()
        .then(({ data }) => {
          if (data?.id) item.id = data.id
        })
    }
  }

  function toggleWishResonate(wishId: string) {
    const item = wishPool.value.find(w => w.id === wishId)
    if (!item || item.fulfilled || item.authorId === activePlayerId.value) return
    if (item.resonatedBy.includes(activePlayerId.value)) {
      item.resonatedBy = item.resonatedBy.filter(id => id !== activePlayerId.value)
    } else {
      item.resonatedBy.push(activePlayerId.value)
      const label = item.scope === 'together' ? '我也想去！' : '幫你加油！'
      showToast(`已回應對方：「${label}」`)
      notifyPartnerBg(`${me.value.name} 回應了你的許願池心願`, `「${item.title}」→ ${label}`)
    }
    if (sync.client && sync.authUser.value && isUuid(wishId)) {
      const resonatedUuids = item.resonatedBy.map(slot => slotToUuid(slot)).filter((v): v is string => Boolean(v))
      sync.client.from('wish_pool').update({ resonated_by: resonatedUuids }).eq('id', wishId).then(() => {})
    }
  }

  function toggleWishFulfilled(wishId: string) {
    const item = wishPool.value.find(w => w.id === wishId)
    if (!item) return
    item.fulfilled = !item.fulfilled
    item.fulfilledAt = item.fulfilled ? getRecentDate(0) : undefined
    if (item.fulfilled) {
      showToast(`已實現心願「${item.title}」`)
    }
    if (sync.client && sync.authUser.value && isUuid(wishId)) {
      sync.client
        .from('wish_pool')
        .update({
          fulfilled: item.fulfilled,
          fulfilled_at: item.fulfilledAt || null
        })
        .eq('id', wishId)
        .then(() => {})
    }
  }

  function removeWish(wishId: string) {
    const target = wishPool.value.find(w => w.id === wishId)
    if (!target || target.authorId !== activePlayerId.value) return
    wishPool.value = wishPool.value.filter(w => w.id !== wishId)
    if (sync.client && sync.authUser.value && isUuid(wishId)) {
      sync.client.from('wish_pool').delete().eq('id', wishId).then(() => {})
    }
  }

  async function completeOnboarding(payload?: {
    spaceName?: string
    name: string
    avatarImage: string
    mapCharacterId?: string
    color: string
    goalTitle: string
    goalType: GoalType
    startValue: number
    targetValue: number
    unit: string
    customMilestoneTitles?: string[]
    partnerInviteCode?: string
    sharedWish: string
    mapTheme?: string
    seasonStartDate?: string
    seasonEndDate?: string
    selectedHabits: { title: string; subtitle: string; tier: 'core' | 'bonus' }[]
  }): Promise<{ ok: boolean; error?: string }> {
    if (payload && sync.isConfigured && !sync.authUser.value && !sync.bypassAuthForDemo.value) {
      return { ok: false, error: '登入狀態已失效，請重新登入後再試。' }
    }
    if (payload) {
      const t = me.value
      t.name = payload.name.trim() || t.name
      t.avatarImage = payload.avatarImage || t.avatarImage
      if (payload.mapCharacterId) {
        t.mapCharacterId = payload.mapCharacterId
      }
      t.color = payload.color || t.color
      t.softColor = `${t.color}24`
      t.goalTitle = payload.goalTitle.trim() || t.goalTitle
      t.goalType = payload.goalType
      t.startValue = payload.startValue
      t.targetValue = payload.targetValue
      t.currentValue = payload.startValue
      t.unit = payload.unit.trim() || t.unit
      t.stepPoints = 0
      t.metricLogs = [{ date: getRecentDate(0), value: payload.startValue }]

      if (payload.goalType === 'milestone_only' && payload.customMilestoneTitles?.length === 5) {
        t.stages = t.stages.map((st, idx) => {
          const label = payload.customMilestoneTitles?.[idx]?.trim() || `階段 ${idx + 1}`
          return {
            ...st,
            title: label,
            targetLabel: label,
            unlocked: false,
            celebrated: false
          }
        })
      } else if (payload.goalType !== 'milestone_only') {
        const diff = (t.targetValue - t.startValue) / 5
        t.stages = t.stages.map((st, idx) => {
          const stepVal = Math.round((t.startValue + diff * (idx + 1)) * 10) / 10
          const delta = Math.round((stepVal - t.startValue) * 10) / 10
          return {
            ...st,
            targetValue: stepVal,
            targetLabel: t.goalType === 'weight_loss' ? `${delta}${t.unit}` : `${stepVal}${t.unit}`,
            unlocked: false,
            celebrated: false
          }
        })
      }

      t.habits = payload.selectedHabits.map((h, i) => ({
        id: `${t.id.toLowerCase()}-init-${i}-${Date.now()}`,
        title: h.title,
        subtitle: h.subtitle,
        icon: '',
        tier: h.tier,
        points: 10,
        doneToday: false
      }))

      if (payload.spaceName?.trim()) {
        space.value.name = payload.spaceName.trim()
      }
      if (payload.sharedWish.trim()) {
        space.value.sharedWish = payload.sharedWish.trim()
      }
      if (payload.mapTheme) {
        const resolvedTheme = getMapTheme(payload.mapTheme).id
        space.value.mapTheme = resolvedTheme
        mapStyle.value = resolvedTheme
      }
      const startStr = payload.seasonStartDate || getRecentDate(0)
      space.value.seasonNumber = space.value.seasonNumber || 1
      space.value.seasonStartDate = startStr
      space.value.seasonEndDate =
        payload.seasonEndDate && payload.seasonEndDate > startStr
          ? payload.seasonEndDate
          : getSmartSeasonEndDate(startStr, 90)
      recomputeMapProgress(t)

      // 雲端保存完成後才結束引導，失敗時保留表單供重試。
      if (sync.authUser.value) {
        const userId = sync.authUser.value.id
        try {
          const res = await sync.ensureSpaceAndSaveOnboarding({
            spaceName: space.value.name,
            name: t.name,
            avatarImage: t.avatarImage,
            mapCharacterId: t.mapCharacterId,
            color: t.color,
            goalTitle: t.goalTitle,
            goalType: t.goalType,
            startValue: t.startValue,
            targetValue: t.targetValue,
            unit: t.unit,
            sharedWish: space.value.sharedWish,
            mapTheme: space.value.mapTheme || mapStyle.value,
            seasonStartDate: space.value.seasonStartDate,
            seasonEndDate: space.value.seasonEndDate,
            partnerInviteCode: payload.partnerInviteCode,
            stages: t.stages,
            habits: t.habits.map(h => ({ title: h.title, subtitle: h.subtitle }))
          })
          if (!res) return { ok: false, error: '無法連線，請稍後再試。' }
          if (sync.authUser.value?.id !== userId) return { ok: false, error: '登入狀態已改變，請重新登入後再試。' }
          space.value.inviteCode = res.inviteCode
          if (sync.authUser.value) await hydrateFromSupabase(sync.authUser.value)
        } catch (error) {
          return { ok: false, error: error instanceof Error ? error.message : '儲存失敗，請稍後再試。' }
        }
      }
    }
    hasCompletedOnboarding.value = true
    if (sync.authUser.value && !payload?.partnerInviteCode) {
      shouldOpenInviteModal.value = true
    }
    showToast(`歡迎啟程，${me.value.name}！`)
    return { ok: true }
  }

  // ============ 賽季制、旅程護照與年度總回顧 ============
  const seasonDaysUntilStart = computed(() => {
    const today = currentLocalDate.value
    return Math.max(0, getDaysBetween(today, space.value.seasonStartDate || today))
  })

  const seasonDaysRemaining = computed(() => {
    const today = currentLocalDate.value
    return Math.max(0, getDaysBetween(today, space.value.seasonEndDate || today))
  })

  const isSeasonExpired = computed(() => {
    const today = currentLocalDate.value
    // 結束日當天仍屬最後衝刺日，過了結束日（隔天）才算到期並跳出結算提醒
    return Boolean(space.value.seasonEndDate && today > space.value.seasonEndDate)
  })

  const shouldShowSeasonSettlement = computed(() => {
    const key = `${space.value.seasonNumber}-${space.value.seasonEndDate}`
    return isSeasonExpired.value && dismissedSeasonReminderFor.value !== key
  })

  function dismissSeasonReminder() {
    dismissedSeasonReminderFor.value = `${space.value.seasonNumber}-${space.value.seasonEndDate}`
  }

  function makePlayerSnapshot(t: TravelerProfile): SeasonPlayerSnapshot {
    return {
      id: t.id,
      name: t.name,
      avatarImage: t.avatarImage,
      color: t.color,
      goalTitle: t.goalTitle,
      goalType: t.goalType,
      startValue: t.startValue,
      endValue: t.currentValue,
      targetValue: t.targetValue,
      unit: t.unit,
      progress: Math.round(t.mapProgress),
      unlockedStages: t.stages.filter(s => s.unlocked).length
    }
  }

  const currentSeasonStats = computed(() => {
    const start = space.value.seasonStartDate || '2000-01-01'
    const pc = regularPostcards.value.filter(p => p.createdAt >= start).length
    const sq =
      completedQuestions.value.filter(q => q.date >= start).length +
      completedChallenges.value.filter(c => c.date >= start).length
    const ic = interactionCards.value.filter(c => c.createdAt >= start).length
    return { postcards: pc, sideQuests: sq, interactionCards: ic }
  })

  const availableRecapYears = computed<string[]>(() => {
    const years = new Set<string>()
    const currentStartYear = (space.value.seasonStartDate || getRecentDate(0)).slice(0, 4)
    if (currentStartYear) years.add(currentStartYear)
    for (const s of seasonHistory.value) {
      if (s.startDate) years.add(s.startDate.slice(0, 4))
      if (s.endDate) years.add(s.endDate.slice(0, 4))
    }
    return [...years].sort((a, b) => b.localeCompare(a))
  })

  function getAnnualRecapForYear(year: string) {
    const pastInYear = seasonHistory.value.filter(s => s.startDate.startsWith(year) || s.endDate.startsWith(year))
    const currentInYear =
      (space.value.seasonStartDate || '').startsWith(year) ||
      (space.value.seasonEndDate || '').startsWith(year)

    const summarizePlayer = (slot: 'A' | 'B') => {
      const current = makePlayerSnapshot(travelers.value[slot])
      const snapshots = [
        ...pastInYear
          .slice()
          .reverse()
          .map(s => s.players[slot])
          .filter((p): p is SeasonPlayerSnapshot => Boolean(p)),
        ...(currentInYear ? [current] : [])
      ]
      const summary = summarizeAnnualPlayerSeasons(snapshots)
      return {
        ...summary,
        name: current.name,
        color: current.color
      }
    }

    const totalPostcards = regularPostcards.value.filter(p => p.createdAt.startsWith(year)).length
    const totalSideQuests =
      completedQuestions.value.filter(q => q.date.startsWith(year)).length +
      completedChallenges.value.filter(c => c.date.startsWith(year)).length
    const totalInteractionCards = interactionCards.value.filter(c => c.createdAt.startsWith(year)).length
    const fulfilledWishItems = wishPool.value
      .filter(w => w.fulfilled && (w.fulfilledAt || w.createdAt).startsWith(year))
      .map(w => w.title)
    const fulfilledSeasonWishes = pastInYear.filter(s => s.wishFulfilled).map(s => s.sharedWish)
    const fulfilledWishTitles = [...fulfilledSeasonWishes, ...fulfilledWishItems].filter(Boolean)
    const totalFulfilledWishes = fulfilledWishTitles.length
    const playerA = summarizePlayer('A')
    const playerB = summarizePlayer('B')
    const seasonNames = [
      ...pastInYear.slice().reverse().map(s => s.name),
      ...(currentInYear ? [space.value.name] : [])
    ].filter(Boolean)
    const rawThemeIds = [
      ...pastInYear.slice().reverse().map(s => s.mapTheme || 'fresh'),
      ...(currentInYear ? [space.value.mapTheme || mapStyle.value || 'fresh'] : [])
    ].filter(Boolean)
    const mapThemeIds = [...new Set(rawThemeIds)]

    return {
      year,
      totalSeasons: pastInYear.length + (currentInYear ? 1 : 0),
      seasonNames,
      mapThemeIds,
      playerA,
      playerB,
      totalUnlockedStages: playerA.unlockedStages + playerB.unlockedStages,
      totalPostcards,
      totalSideQuests,
      totalInteractionCards,
      totalFulfilledWishes,
      fulfilledWishTitles
    }
  }

  const annualRecap = computed(() =>
    getAnnualRecapForYear(availableRecapYears.value[0] || getRecentDate(0).slice(0, 4))
  )

  function extendCurrentSeason(extraDays = 14) {
    const base =
      space.value.seasonEndDate && space.value.seasonEndDate > getRecentDate(0)
        ? space.value.seasonEndDate
        : getRecentDate(0)
    const nextEnd = addDaysToDate(base, extraDays)
    space.value.seasonEndDate = nextEnd
    dismissSeasonReminder()
    showToast(`已為本季延長 ${extraDays} 天衝刺期（新結束日 ${nextEnd}）`)
    if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      sync.client
        .from('spaces')
        .update({ season_end_date: nextEnd })
        .eq('id', sync.currentSpaceId.value)
        .then(() => {})
    }
  }

  function settleAndStartNextSeason(payload: {
    nextName: string
    nextSharedWish: string
    nextMapTheme?: string
    nextStartDate?: string
    nextEndDate: string
    goalTitle: string
    goalType: GoalType
    startValue: number
    targetValue: number
    unit: string
    customMilestoneTitles?: string[]
  }) {
    const today = getRecentDate(0)
    const isPartnerJoined = !sync.authUser.value || Boolean(sync.partnerUserId.value)

    // 1. 將本季蓋上旅途印章並收進「走過的旅途篇章」
    const record: SeasonRecord = {
      id: `season-${space.value.seasonNumber}-${Date.now()}`,
      number: space.value.seasonNumber,
      name: space.value.name,
      mapTheme: space.value.mapTheme || mapStyle.value,
      startDate: space.value.seasonStartDate,
      endDate: space.value.seasonEndDate,
      sharedWish: space.value.sharedWish,
      wishFulfilled: false,
      settledAt: today,
      players: {
        A: makePlayerSnapshot(travelers.value.A),
        ...(isPartnerJoined ? { B: makePlayerSnapshot(travelers.value.B) } : {})
      },
      stats: { ...currentSeasonStats.value }
    }
    seasonHistory.value = [record, ...seasonHistory.value]

    // 2. 開啟下一季（明信片、支線、互動卡、許願池、微習慣積分、體重歷史全部永久保留！）
    const nextNumber = space.value.seasonNumber + 1
    const nextStart = payload.nextStartDate || today
    const nextTheme = getMapTheme(payload.nextMapTheme || space.value.mapTheme || mapStyle.value).id
    space.value.seasonNumber = nextNumber
    space.value.name = payload.nextName.trim() || `第 ${nextNumber} 季旅途`
    space.value.sharedWish = payload.nextSharedWish.trim() || space.value.sharedWish
    space.value.mapTheme = nextTheme
    mapStyle.value = nextTheme
    space.value.seasonStartDate = nextStart
    space.value.seasonEndDate =
      payload.nextEndDate && payload.nextEndDate > nextStart
        ? payload.nextEndDate
        : getSmartSeasonEndDate(nextStart, 90)
    dismissedSeasonReminderFor.value = ''

    // 3. 更新我的新一季目標與 5 站（保留歷史體重明細與微習慣積分）
    const t = me.value
    t.goalTitle = payload.goalTitle.trim() || t.goalTitle
    t.goalType = payload.goalType
    t.startValue = payload.startValue
    t.targetValue = payload.targetValue
    t.currentValue = payload.startValue
    t.unit = payload.unit.trim() || t.unit

    if (payload.goalType === 'milestone_only' && payload.customMilestoneTitles?.length === 5) {
      t.stages = t.stages.map((st, idx) => {
        const label = payload.customMilestoneTitles?.[idx]?.trim() || `階段 ${idx + 1}`
        return { ...st, title: label, targetLabel: label, unlocked: false, unlockedAt: undefined, celebrated: false }
      })
    } else if (payload.goalType !== 'milestone_only') {
      const diff = (t.targetValue - t.startValue) / 5
      t.stages = t.stages.map((st, idx) => {
        const stepVal = Math.round((t.startValue + diff * (idx + 1)) * 10) / 10
        const delta = Math.round((stepVal - t.startValue) * 10) / 10
        return {
          ...st,
          targetValue: stepVal,
          targetLabel: t.goalType === 'weight_loss' ? `${delta}${t.unit}` : `${stepVal}${t.unit}`,
          unlocked: false,
          unlockedAt: undefined,
          celebrated: false
        }
      })
    }
    recomputeMapProgress(t)

    fireWarmConfetti()
    showToast(`已蓋上第 ${record.number} 季旅途印章，正式啟程「${space.value.name}」！`)

    if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      const spaceId = sync.currentSpaceId.value
      const uid = sync.authUser.value.id
      sync.client
        .from('spaces')
        .update({
          name: space.value.name,
          shared_wish: space.value.sharedWish,
          map_theme: space.value.mapTheme || mapStyle.value,
          season_number: space.value.seasonNumber,
          season_start_date: space.value.seasonStartDate,
          season_end_date: space.value.seasonEndDate,
          season_history: seasonHistory.value
        })
        .eq('id', spaceId)
        .then(({ error }) => {
          if (error && error.message?.includes('map_theme')) {
            sync.client
              ?.from('spaces')
              .update({
                name: space.value.name,
                shared_wish: space.value.sharedWish,
                season_number: space.value.seasonNumber,
                season_start_date: space.value.seasonStartDate,
                season_end_date: space.value.seasonEndDate,
                season_history: seasonHistory.value
              })
              .eq('id', spaceId)
              .then(() => {})
          }
        })

      sync.client
        .from('space_members')
        .update({
          goal_title: t.goalTitle,
          goal_type: t.goalType,
          goal_start_value: t.startValue,
          goal_target_value: t.targetValue,
          goal_unit: t.unit
        })
        .eq('space_id', spaceId)
        .eq('user_id', uid)
        .then(() => {})

      syncMyStagesToSupabase(t)
    }
  }

  function toggleSeasonWishFulfilled(seasonId: string) {
    const target = seasonHistory.value.find(s => s.id === seasonId)
    if (!target) return
    target.wishFulfilled = !target.wishFulfilled
    target.wishFulfilledAt = target.wishFulfilled ? getRecentDate(0) : undefined
    if (target.wishFulfilled) {
      fireWarmConfetti()
      showToast(`已蓋上慶功心願實現章：「${target.sharedWish}」`)
    }
    if (sync.client && sync.authUser.value && sync.currentSpaceId.value) {
      sync.client
        .from('spaces')
        .update({ season_history: seasonHistory.value })
        .eq('id', sync.currentSpaceId.value)
        .then(() => {})
    }
  }

  function reopenOnboarding() {
    hasCompletedOnboarding.value = false
  }

  async function joinPartnerSpace(code: string): Promise<{ ok: boolean; error?: string; spaceId?: string }> {
    const res = await sync.joinSpaceByCode(code)
    if (res.ok && sync.authUser.value) {
      await hydrateFromSupabase(sync.authUser.value)
      hasCompletedOnboarding.value = true
    }
    return res
  }

  async function leaveJourney(): Promise<{ ok: boolean; archived?: boolean; error?: string }> {
    const myProfileSnapshot = {
      name: travelers.value.A.name,
      avatarImage: travelers.value.A.avatarImage,
      color: travelers.value.A.color,
      softColor: travelers.value.A.softColor
    }
    const res = await sync.leaveCurrentSpace()
    if (!res.ok) return res

    resetToBlankCloudState()
    travelers.value.A.name = myProfileSnapshot.name
    travelers.value.A.avatarImage = myProfileSnapshot.avatarImage
    travelers.value.A.color = myProfileSnapshot.color
    travelers.value.A.softColor = myProfileSnapshot.softColor
    sync.pendingAdventureMode.value = 'create'
    sync.pendingInviteCode.value = ''
    hasCompletedOnboarding.value = false
    showToast(
      res.archived
        ? '已離開並封存原旅程，現在可以開啟或加入新旅途。'
        : '已離開原旅程，你可以隨時開啟或加入新旅途。'
    )
    return res
  }

  async function archiveJourney(): Promise<{ ok: boolean; archived?: boolean; error?: string }> {
    const myProfileSnapshot = {
      name: travelers.value.A.name,
      avatarImage: travelers.value.A.avatarImage,
      color: travelers.value.A.color,
      softColor: travelers.value.A.softColor
    }
    const res = await sync.archiveCurrentSpace()
    if (!res.ok) return res

    resetToBlankCloudState()
    travelers.value.A.name = myProfileSnapshot.name
    travelers.value.A.avatarImage = myProfileSnapshot.avatarImage
    travelers.value.A.color = myProfileSnapshot.color
    travelers.value.A.softColor = myProfileSnapshot.softColor
    sync.pendingAdventureMode.value = 'create'
    sync.pendingInviteCode.value = ''
    hasCompletedOnboarding.value = false
    showToast('原旅程已封存，現在可以開啟新的雙人冒險！')
    return res
  }

  function resetDemoData() {
    const fresh = createInitialState()
    space.value = fresh.space
    travelers.value = fresh.travelers
    postcards.value = fresh.postcards
    todayQuestion.value = fresh.todayQuestion
    todayChallenge.value = fresh.todayChallenge
    hasOpenedTodayOrb.value = false
    dailyReminderEnabled.value = false
    savedQuestions.value = fresh.savedQuestions
    savedChallenges.value = fresh.savedChallenges
    wishPool.value = fresh.wishPool
    hasCompletedOnboarding.value = true
    showToast('已重置示範旅途資料')
  }

  return {
    appScreen,
    isClientReady,
    markClientReady,
    activeTab,
    activePlayerId,
    theme,
    mapStyle,
    dailyReminderEnabled,
    setDailyReminderEnabled,
    toastMessage,
    flightEffect,
    hasCompletedOnboarding,
    space,
    seasonHistory,
    currentLocalDate,
    seasonDaysUntilStart,
    seasonDaysRemaining,
    isSeasonExpired,
    shouldShowSeasonSettlement,
    currentSeasonStats,
    availableRecapYears,
    getAnnualRecapForYear,
    annualRecap,
    extendCurrentSeason,
    dismissSeasonReminder,
    settleAndStartNextSeason,
    toggleSeasonWishFulfilled,
    travelers,
    postcards,
    regularPostcards,
    interactionCards,
    todayQuestion,
    todayChallenge,
    hasOpenedTodayOrb,
    pendingQuestions,
    completedQuestions,
    pendingChallenges,
    completedChallenges,
    wishPool,
    postcardAlertCount,
    pendingCouponAlertCount,
    waitingForMeSideQuestCount,
    pendingInteractionCardCount,
    pendingWishResponseCount,
    weeklySummary,
    pendingCelebrationStage,
    dismissStageCelebration,
    previewStageCelebration,
    me,
    partner,
    unreadPostcardCount,
    progressGap,
    isPartnerBehind,
    isMeBehind,
    isCoopCampfireLit,
    showToast,
    toggleHabit,
    activateRechargeDay,
    logMetric,
    logMilestoneNote,
    toggleStageManual,
    sendPostcard,
    redeemTruthOrDareCard,
    replyInteractionCard,
    addTestInteractionPoints,
    markPostcardRead,
    markAllRegularPostcardsRead,
    markPendingCouponAlertsSeen,
    shouldOpenInviteModal,
    requestCouponRedeem,
    fulfillCouponRedeem,
    verifyCouponRedeem,
    markTodayOrbOpened,
    answerDailyQuestion,
    acceptDailyChallenge,
    submitDailyChallenge,
    addWishToPool,
    toggleWishResonate,
    toggleWishFulfilled,
    removeWish,
    updateTravelerAdmin,
    updateMyProfile,
    updateSpaceMeta,
    updateCurrentSeasonDates,
    completeOnboarding,
    reopenOnboarding,
    joinPartnerSpace,
    leaveJourney,
    archiveJourney,
    addHabit,
    removeHabit,
    toggleTheme,
    switchDemoPlayer,
    resetDemoData
  }
}
