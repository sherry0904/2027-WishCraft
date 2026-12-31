import { ref } from 'vue'
import type { RealtimeChannel, User } from '@supabase/supabase-js'
import { useSupabaseClient } from '~/composables/useSupabaseClient'
import { joinExistingSpace } from '~/utils/joinExistingSpace'
import {
  STORAGE_MEDIA_BUCKET,
  createSignedUrlCache,
  extractPrivateMediaPath,
  normalizeMediaPath,
  toStorageRef
} from '~/utils/mediaPath'
import { getMapTheme } from '~/config/mapThemes'
import type { GoalType, StageMilestone } from '~/types/wishcraft'

const authUser = ref<User | null>(null)
const authLoading = ref(true)
const bypassAuthForDemo = ref(false)
const currentSpaceId = ref<string | null>(null)
const partnerUserId = ref<string | null>(null)
const partnerStatus = ref<'none' | 'active' | 'left'>('none')
const isCloudSynced = ref(false)
const isCreatingSpace = ref(false)
const isPasswordRecovery = ref(false)
const pendingInviteCode = ref('')
const pendingAdventureMode = ref<'create' | 'join'>('create')

let authListenerBound = false
let realtimeChannel: RealtimeChannel | null = null
let realtimeSpaceId: string | null = null
let realtimeChangeHandler: (() => void) | null = null
let realtimeChannelSeq = 0
let realtimeDebounceTimer: ReturnType<typeof setTimeout> | null = null
let authRevision = 0
const signedUrlCache = createSignedUrlCache()

function clearRealtimeDebounce() {
  if (realtimeDebounceTimer) {
    clearTimeout(realtimeDebounceTimer)
    realtimeDebounceTimer = null
  }
}

function setAuthUser(user: User | null) {
  if (authUser.value?.id !== user?.id) {
    authRevision++
    signedUrlCache.clear()
  }
  authUser.value = user
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',')
  const mime = header.match(/:(.*?);/)?.[1] || 'image/webp'
  const binary = atob(base64)
  const arr = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i)
  return new Blob([arr], { type: mime })
}

export function useSupabaseSync() {
  const { client, isConfigured } = useSupabaseClient()

  async function initAuth(onSignedIn?: (user: User) => Promise<void>) {
    if (!import.meta.client) return
    if (!isConfigured || !client) {
      authLoading.value = false
      return
    }

    try {
      const { data } = await client.auth.getSession()
      setAuthUser(data.session?.user ?? null)

      if (authUser.value && onSignedIn) {
        await onSignedIn(authUser.value)
      }
    } finally {
      authLoading.value = false
    }

    if (!authListenerBound) {
      authListenerBound = true
      let hydrationSeq = 0
      client.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          isPasswordRecovery.value = true
        }
        const previousUserId = authUser.value?.id ?? null
        const nextUser = session?.user ?? null
        const userChanged = previousUserId !== (nextUser?.id ?? null)
        setAuthUser(nextUser)

        if (nextUser && onSignedIn) {
          // initAuth 已處理初始會話；同帳號背景換發 token 或從背景切回重發的 SIGNED_IN 不重跑阻塞載入，避免表單／引導頁被卸載重設
          if (!userChanged && (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN')) {
            return
          }
          const needsBlockingHydration = userChanged || !isCloudSynced.value
          const seq = ++hydrationSeq
          if (needsBlockingHydration) {
            authLoading.value = true
          }
          // 必須脫離 onAuthStateChange 回呼再查詢 Supabase，避免 supabase-js v2 auth lock 死鎖
          setTimeout(async () => {
            try {
              if (authUser.value?.id === nextUser.id) {
                await onSignedIn(nextUser)
              }
            } finally {
              if (needsBlockingHydration && seq === hydrationSeq) {
                authLoading.value = false
              }
            }
          }, 0)
        } else if (!nextUser) {
          hydrationSeq++
          currentSpaceId.value = null
          partnerUserId.value = null
          partnerStatus.value = 'none'
          isCloudSynced.value = false
          authLoading.value = false
          if (realtimeChannel) {
            client.removeChannel(realtimeChannel)
            realtimeChannel = null
            realtimeSpaceId = null
            realtimeChangeHandler = null
          }
        }
      })
    }
  }

  async function sendPasswordResetEmail(email: string): Promise<{ ok: boolean; error?: string }> {
    if (!client) return { ok: false, error: '尚未設定 Supabase 連線' }
    const redirectTo = import.meta.client ? window.location.origin : undefined
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo })
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  }

  async function updateUserPassword(newPassword: string): Promise<{ ok: boolean; error?: string }> {
    if (!client) return { ok: false, error: '尚未設定 Supabase 連線' }
    const { error } = await client.auth.updateUser({ password: newPassword })
    if (error) return { ok: false, error: error.message }
    isPasswordRecovery.value = false
    return { ok: true }
  }

  async function signUpWithPassword(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
    if (!client) return { ok: false, error: '尚未設定 Supabase 連線' }
    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password
    })
    if (error) return { ok: false, error: error.message }
    if (!data.session) {
      return {
        ok: false,
        error: '帳號已建立，請至 Supabase 的 Authentication → Providers → Email 關閉 Confirm email，即可 0 秒免驗證信直接登入！'
      }
    }
    return { ok: true }
  }

  async function signInWithPassword(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
    if (!client) return { ok: false, error: '尚未設定 Supabase 連線' }
    const { error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password
    })
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  }

  async function signOut() {
    if (!client) return
    const startedAtRevision = authRevision
    const { error } = await client.auth.signOut()
    if (error) throw new Error('登出失敗，請稍後再試。')
    if (authUser.value && authRevision !== startedAtRevision) {
      throw new Error('登入狀態已改變，請重新確認。')
    }
    setAuthUser(null)
    clearRealtimeDebounce()
    bypassAuthForDemo.value = false
    currentSpaceId.value = null
    partnerUserId.value = null
    partnerStatus.value = 'none'
    isCloudSynced.value = false
  }

  async function uploadMediaToStorage(
    dataUrl: string,
    path: string
  ): Promise<{ ok: boolean; storageRef: string; displayUrl: string }> {
    if (!client || !authUser.value || !dataUrl.startsWith('data:')) {
      return { ok: false, storageRef: dataUrl, displayUrl: dataUrl }
    }
    try {
      const cleanPath = normalizeMediaPath(path)
      const blob = dataUrlToBlob(dataUrl)
      const { error } = await client.storage
        .from(STORAGE_MEDIA_BUCKET)
        .upload(cleanPath, blob, { upsert: true, contentType: blob.type })
      if (error) return { ok: false, storageRef: dataUrl, displayUrl: dataUrl }
      signedUrlCache.invalidate(cleanPath)
      const storageRef = toStorageRef(cleanPath)
      const { data: signed } = await client.storage
        .from(STORAGE_MEDIA_BUCKET)
        .createSignedUrl(cleanPath, 60 * 60)
      if (signed?.signedUrl) {
        signedUrlCache.set(cleanPath, signed.signedUrl)
      }
      return {
        ok: true,
        storageRef,
        displayUrl: signed?.signedUrl || dataUrl
      }
    } catch {
      return { ok: false, storageRef: dataUrl, displayUrl: dataUrl }
    }
  }

  async function resolveSignedMediaUrls(
    rawValues: Array<string | undefined | null>
  ): Promise<Map<string, string>> {
    const result = new Map<string, string>()
    if (!client || !authUser.value) return result

    const uniquePaths = Array.from(
      new Set(
        rawValues
          .map(v => extractPrivateMediaPath(v))
          .filter((p): p is string => Boolean(p))
      )
    )
    if (!uniquePaths.length) return result

    const missingPaths: string[] = []
    for (const path of uniquePaths) {
      const cached = signedUrlCache.get(path)
      if (cached) {
        result.set(path, cached)
      } else {
        missingPaths.push(path)
      }
    }
    if (!missingPaths.length) return result

    try {
      const { data, error } = await client.storage
        .from(STORAGE_MEDIA_BUCKET)
        .createSignedUrls(missingPaths, 60 * 60)
      if (!error && Array.isArray(data)) {
        for (const item of data) {
          if (item.path && item.signedUrl) {
            signedUrlCache.set(item.path, item.signedUrl)
            result.set(item.path, item.signedUrl)
          }
        }
      }
    } catch {
      // ignore batch error and fall back silently
    }
    return result
  }

  async function ensureSpaceAndSaveOnboarding(payload: {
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
    sharedWish: string
    mapTheme?: string
    seasonStartDate?: string
    seasonEndDate?: string
    partnerInviteCode?: string
    stages: StageMilestone[]
    habits: { title: string; subtitle: string }[]
  }): Promise<{ spaceId: string; inviteCode: string } | null> {
    if (!client || !authUser.value) return null
    isCreatingSpace.value = true
    try {
    const uid = authUser.value.id
    const startedAtRevision = authRevision
    const requireSameUser = () => {
      if (authUser.value?.id !== uid || authRevision !== startedAtRevision) {
        throw new Error('登入狀態已改變，請重新登入後再試。')
      }
    }

    let spaceId = currentSpaceId.value
    let inviteCode = ''
    if (payload.partnerInviteCode?.trim()) {
      const joined = await joinExistingSpace(client, uid, payload.partnerInviteCode)
      requireSameUser()
      if (!joined.ok || !joined.spaceId) throw new Error(joined.error || '無法加入旅途，請稍後再試。')
      spaceId = joined.spaceId
    }

    // 若頭像是 data URL，自動上傳到 Supabase 私有 Storage，資料庫存 storage:// 路徑
    let finalAvatar = payload.avatarImage
    if (finalAvatar.startsWith('data:')) {
      const uploaded = await uploadMediaToStorage(finalAvatar, `avatars/${uid}/avatar.webp`)
      requireSameUser()
      if (!uploaded.ok) throw new Error('無法上傳頭像，請稍後再試。')
      finalAvatar = uploaded.storageRef
    }

    // 否則透過原子 RPC 查詢現有進行中旅程，或建立一間新的雙人空間
    if (!spaceId) {
      const { data: createdRows, error: createSpaceErr } = await client.rpc('create_space_for_user', {
        p_name: payload.spaceName?.trim() || '我們的新旅程',
        p_shared_wish: payload.sharedWish || '一起去一趟不趕行程的小旅行',
        p_season_start_date: payload.seasonStartDate || null,
        p_season_end_date: payload.seasonEndDate || null
      })
      requireSameUser()

      const createdSpace = Array.isArray(createdRows) ? createdRows[0] : createdRows
      if (createSpaceErr || !createdSpace?.space_id) {
        throw new Error(createSpaceErr?.message || '無法建立旅途，請稍後再試。')
      }
      spaceId = createdSpace.space_id as string
      inviteCode = (createdSpace.invite_code as string) || ''

      // 儲存本季共同地圖目的地（若尚未執行 20261230_space_map_theme.sql 遷移則靜默略過，不阻斷開局）
      const resolvedTheme = getMapTheme(payload.mapTheme).id
      await client
        .from('spaces')
        .update({ map_theme: resolvedTheme })
        .eq('id', spaceId)
        .then(() => {})
    }

    if (!spaceId) throw new Error('無法取得旅途資料，請稍後再試。')
    currentSpaceId.value = spaceId

    if (!inviteCode) {
      const { data: sp, error: spaceLookupError } = await client.from('spaces').select('invite_code').eq('id', spaceId).maybeSingle()
      requireSameUser()
      if (spaceLookupError || !sp) throw new Error('無法讀取旅途資料，請稍後再試。')
      inviteCode = sp?.invite_code || ''
    }

    // 更新自己的目標欄位（成員列已由 create_space_for_user 或 join_space_by_code 原子建立）
    const { error: memberError } = await client
      .from('space_members')
      .update({
        goal_title: payload.goalTitle,
        goal_type: payload.goalType,
        goal_start_value: payload.startValue,
        goal_target_value: payload.targetValue,
        goal_unit: payload.unit
      })
      .eq('space_id', spaceId)
      .eq('user_id', uid)
    requireSameUser()
    if (memberError) throw new Error('無法儲存旅途成員資料，請稍後再試。')

    // 寫入 5 個階段站點
    const stageRows = payload.stages.map(st => ({
      space_id: spaceId,
      user_id: uid,
      stage_index: st.index,
      title: st.title,
      target_label: st.targetLabel,
      target_value: st.targetValue,
      reward_title: st.rewardTitle
    }))
    const { error: stagesError } = await client.from('stages').upsert(stageRows, { onConflict: 'space_id,user_id,stage_index' })
    requireSameUser()
    if (stagesError) throw new Error('無法儲存階段目標，請稍後再試。')

    // 寫入初始微習慣（若使用者選擇 0 個微習慣則不寫入）
    if (payload.habits.length > 0) {
      const { data: existingHabits, error: habitsLookupError } = await client
        .from('habits')
        .select('id')
        .eq('space_id', spaceId)
        .eq('user_id', uid)
      requireSameUser()
      if (habitsLookupError) throw new Error('無法確認微習慣資料，請稍後再試。')
      if (!existingHabits || existingHabits.length === 0) {
        const { error: habitsError } = await client.from('habits').insert(
          payload.habits.map((h, i) => ({
            space_id: spaceId,
            user_id: uid,
            title: h.title,
            subtitle: h.subtitle,
            sort_order: i
          }))
        )
        requireSameUser()
        if (habitsError) throw new Error('無法儲存微習慣，請稍後再試。')
      }
    }

    // 寫入第一筆起始數值紀錄
    if (payload.goalType !== 'milestone_only') {
      const today = new Date().toISOString().slice(0, 10)
      const { error: metricError } = await client.from('metric_logs').upsert(
        {
          space_id: spaceId,
          user_id: uid,
          log_date: today,
          value: payload.startValue
        },
        { onConflict: 'space_id,user_id,log_date' }
      )
      requireSameUser()
      if (metricError) throw new Error('無法儲存起始紀錄，請稍後再試。')
    }

    const { error: profileError } = await client.from('profiles').upsert({
      id: uid,
      display_name: payload.name,
      avatar_url: finalAvatar,
      map_character_id: payload.mapCharacterId || 'traveler-beret',
      accent_color: payload.color,
      has_completed_onboarding: true,
      updated_at: new Date().toISOString()
    })
    requireSameUser()
    if (profileError) throw new Error('無法儲存旅人資料，請稍後再試。')

    isCloudSynced.value = true
    return { spaceId, inviteCode }
    } finally {
      isCreatingSpace.value = false
    }
  }

  async function joinSpaceByCode(code: string): Promise<{ ok: boolean; error?: string; spaceId?: string }> {
    const userId = authUser.value?.id
    const startedAtRevision = authRevision
    const result = await joinExistingSpace(client, userId, code)
    if (authUser.value?.id !== userId || authRevision !== startedAtRevision) {
      return { ok: false, error: '登入狀態已改變，請重新登入後再試。' }
    }
    if (result.ok && result.spaceId) currentSpaceId.value = result.spaceId
    return result
  }

  async function leaveCurrentSpace(): Promise<{ ok: boolean; archived?: boolean; error?: string }> {
    if (!client || !authUser.value || !currentSpaceId.value) {
      return { ok: false, error: '目前沒有進行中的雲端旅程。' }
    }
    const uid = authUser.value.id
    const startedAtRevision = authRevision
    const { data, error } = await client.rpc('leave_current_space', {
      p_space_id: currentSpaceId.value
    })
    if (authUser.value?.id !== uid || authRevision !== startedAtRevision) {
      return { ok: false, error: '登入狀態已改變，請重新確認。' }
    }
    if (error) {
      return { ok: false, error: error.message || '離開旅程失敗，請稍後再試。' }
    }
    const row = Array.isArray(data) ? data[0] : data
    currentSpaceId.value = null
    partnerUserId.value = null
    partnerStatus.value = 'none'
    isCloudSynced.value = false
    if (realtimeChannel) {
      clearRealtimeDebounce()
      client.removeChannel(realtimeChannel)
      realtimeChannel = null
      realtimeSpaceId = null
      realtimeChangeHandler = null
    }
    return { ok: true, archived: Boolean(row?.archived) }
  }

  async function archiveCurrentSpace(): Promise<{ ok: boolean; archived?: boolean; error?: string }> {
    if (!client || !authUser.value || !currentSpaceId.value) {
      return { ok: false, error: '目前沒有進行中的雲端旅程。' }
    }
    const uid = authUser.value.id
    const startedAtRevision = authRevision
    const { error } = await client.rpc('archive_current_space', {
      p_space_id: currentSpaceId.value
    })
    if (authUser.value?.id !== uid || authRevision !== startedAtRevision) {
      return { ok: false, error: '登入狀態已改變，請重新確認。' }
    }
    if (error) {
      return { ok: false, error: error.message || '封存旅程失敗，請稍後再試。' }
    }
    currentSpaceId.value = null
    partnerUserId.value = null
    partnerStatus.value = 'none'
    isCloudSynced.value = false
    if (realtimeChannel) {
      clearRealtimeDebounce()
      client.removeChannel(realtimeChannel)
      realtimeChannel = null
      realtimeSpaceId = null
      realtimeChangeHandler = null
    }
    return { ok: true, archived: true }
  }

  function subscribeSpaceRealtime(spaceId: string, onChange: () => void) {
    if (!client) return
    realtimeChangeHandler = onChange

    // 若已訂閱同一個 space 的頻道，直接沿用即可（避免每次 hydrate 或收到事件就重複拆建頻道）
    if (realtimeChannel && realtimeSpaceId === spaceId && realtimeChannel.state !== 'closed' && realtimeChannel.state !== 'errored') {
      return
    }

    if (realtimeChannel) {
      clearRealtimeDebounce()
      client.removeChannel(realtimeChannel)
      realtimeChannel = null
      realtimeSpaceId = null
    }

    // 清除 HMR 熱重載殘留在單例 client 裡的舊頻道
    for (const existing of client.getChannels()) {
      if (existing.topic.startsWith(`realtime:space:${spaceId}`)) {
        client.removeChannel(existing)
      }
    }

    const tables = ['checkins', 'metric_logs', 'postcards', 'daily_questions', 'daily_challenges', 'wish_pool']
    const uniqueTopic = `space:${spaceId}:${++realtimeChannelSeq}-${Date.now()}`
    let channel = client.channel(uniqueTopic)
    for (const table of tables) {
      channel = channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table, filter: `space_id=eq.${spaceId}` },
        () => {
          // 合併短時間內連續多筆 DB 異動（例如批次已讀多張明信片），避免連環重跑 hydrate 導致畫面重繪閃爍
          clearRealtimeDebounce()
          realtimeDebounceTimer = setTimeout(() => {
            realtimeDebounceTimer = null
            realtimeChangeHandler?.()
          }, 250)
        }
      )
    }
    realtimeSpaceId = spaceId
    realtimeChannel = channel.subscribe()
  }

  return {
    client,
    isConfigured,
    authUser,
    authLoading,
    bypassAuthForDemo,
    currentSpaceId,
    partnerUserId,
    partnerStatus,
    isCloudSynced,
    isCreatingSpace,
    isPasswordRecovery,
    pendingInviteCode,
    pendingAdventureMode,
    initAuth,
    signUpWithPassword,
    signInWithPassword,
    sendPasswordResetEmail,
    updateUserPassword,
    signOut,
    uploadMediaToStorage,
    resolveSignedMediaUrls,
    ensureSpaceAndSaveOnboarding,
    joinSpaceByCode,
    leaveCurrentSpace,
    archiveCurrentSpace,
    subscribeSpaceRealtime
  }
}
