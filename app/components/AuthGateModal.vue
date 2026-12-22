<template>
  <Transition
    leave-active-class="transition duration-300 ease-out"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="showBackdrop"
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#121621]/74 backdrop-blur-md p-4"
    >
      <!-- 檢查登入狀態或前端掛載中：維持同一個霧化背景，避免畫面先清楚再閃模糊 -->
      <div
        v-if="appScreen === 'loading'"
        class="m-auto flex flex-col items-center gap-3 text-[#f8f3e8]/85"
      >
        <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/12 border border-white/15 animate-pulse">
          <Compass class="h-6 w-6" :stroke-width="1.8" />
        </div>
        <div class="text-xs font-bold tracking-widest uppercase text-white/75">WishCraft</div>
      </div>

      <Transition
        v-else
        appear
        enter-active-class="transition duration-250 ease-out"
        enter-from-class="opacity-0 translate-y-3"
        enter-to-class="opacity-100 translate-y-0"
      >
        <div
          v-if="shouldShow"
          class="w-full max-w-sm rounded-[28px] bg-[var(--bg-paper)] border border-[var(--border-strong)] shadow-[0_24px_64px_rgba(0,0,0,0.55)] p-6 space-y-5"
        >
          <!-- 狀態 R：從重設密碼信點進來 → 設定新密碼 -->
          <template v-if="isPasswordRecovery">
            <div class="space-y-1.5">
              <h2 class="text-base font-black text-[var(--ink-primary)]">設定新密碼</h2>
              <p class="text-xs text-[var(--ink-secondary)]">
                請輸入一組新的密碼（至少 6 碼），設定完成後會自動登入你的旅途。
              </p>
            </div>
            <div class="space-y-3">
              <input
                v-model="newPassword"
                type="password"
                autocomplete="new-password"
                placeholder="輸入新密碼（至少 6 位）"
                class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--sage)]"
                @keydown.enter.prevent="handleUpdatePassword"
              />
              <p v-if="errorMsg" class="text-xs font-bold text-[var(--terracotta)]">{{ errorMsg }}</p>
              <button
                type="button"
                :disabled="newPassword.length < 6 || busy"
                class="btn-tactile w-full rounded-2xl bg-[var(--sage)] py-3 text-xs font-black text-white cursor-pointer disabled:opacity-45"
                @click="handleUpdatePassword"
              >
                {{ busy ? '更新中…' : '儲存新密碼並進入旅途' }}
              </button>
            </div>
          </template>

          <!-- 狀態 0：乾淨啟程首頁（開啟新挑戰 / 用邀請碼加入 / 已有帳號登入） -->
          <template v-else-if="mode === 'welcome'">
            <div class="text-center space-y-2">
              <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ink-primary)] text-[var(--bg-paper)]">
                <Compass class="h-6 w-6" :stroke-width="1.8" />
              </div>
              <h2 class="text-lg font-black text-[var(--ink-primary)] tracking-tight">WishCraft</h2>
              <p class="text-xs text-[var(--ink-secondary)] leading-relaxed">
                各自訂下目標，在同一張地圖上並肩前行。<br />
                看見彼此的步伐，在路上互寄明信片、一起走到終點。
              </p>
            </div>

            <div class="space-y-2.5">
              <button
                type="button"
                class="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--sage)] py-3.5 px-4 text-xs font-black text-white cursor-pointer"
                @click="mode = 'create'"
              >
                <Flag class="h-4 w-4" />
                <span>開啟新的雙人冒險</span>
              </button>

              <button
                type="button"
                class="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] py-3.5 px-4 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
                @click="mode = 'join'"
              >
                <KeyRound class="h-4 w-4" />
                <span>我有邀請碼，加入夥伴的冒險</span>
              </button>
            </div>

            <div class="space-y-2.5 pt-2 border-t border-[var(--border-warm)]">
              <button
                type="button"
                class="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--ink-primary)] py-3 px-4 text-xs font-black text-[var(--bg-paper)] cursor-pointer"
                @click="mode = 'login'"
              >
                <span>已經有帳號？登入回到我的冒險</span>
              </button>
              <button
                type="button"
                class="w-full py-1 text-[11px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer text-center"
                @click="bypassAuthForDemo = true"
              >
                先用本機示範模式逛逛
              </button>
            </div>
          </template>

          <!-- 狀態 F：忘記密碼 → 寄出重設信 -->
          <template v-else-if="mode === 'forgot'">
            <div class="flex items-center justify-between">
              <button
                type="button"
                class="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                @click="mode = 'login'; errorMsg = ''; resetSent = false"
              >
                <ChevronLeft class="h-4 w-4" />
                <span>返回登入</span>
              </button>
              <span class="text-xs font-black text-[var(--ink-primary)]">重設密碼</span>
            </div>

            <div v-if="resetSent" class="space-y-3 text-center py-2">
              <p class="text-xs font-bold text-[var(--sage)] leading-relaxed">
                已寄出重設密碼信到 {{ email }}！<br />
                請點開信件中的連結來設定新密碼（若沒看到可檢查垃圾信件匣）。
              </p>
              <button
                type="button"
                class="w-full rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] py-2.5 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
                @click="mode = 'login'; resetSent = false"
              >
                回到登入頁
              </button>
            </div>

            <div v-else class="space-y-3">
              <p class="text-xs text-[var(--ink-secondary)] leading-relaxed">
                輸入當初註冊的電子信箱，我們會寄一封重設密碼連結給你。
              </p>
              <input
                v-model="email"
                type="email"
                autocomplete="email"
                placeholder="you@example.com"
                class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--sage)]"
                @keydown.enter.prevent="handleSendReset"
              />
              <p v-if="errorMsg" class="text-xs font-bold text-[var(--terracotta)]">{{ errorMsg }}</p>
              <button
                type="button"
                :disabled="!email.trim() || busy"
                class="btn-tactile w-full rounded-2xl bg-[var(--sage)] py-3 text-xs font-black text-white cursor-pointer disabled:opacity-45"
                @click="handleSendReset"
              >
                {{ busy ? '寄送中…' : '寄送重設密碼信' }}
              </button>
            </div>
          </template>

          <!-- 狀態 1：建立新挑戰 / 加入夥伴旅途 / 直接登入表單 -->
          <template v-else>
            <div class="flex items-center justify-between gap-2">
              <button
                type="button"
                class="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                @click="mode = 'welcome'; errorMsg = ''"
              >
                <ChevronLeft class="h-4 w-4" />
                <span>返回</span>
              </button>
              <span class="text-xs font-black text-[var(--ink-primary)]">
                {{
                  mode === 'create'
                    ? '開啟新的雙人冒險'
                    : mode === 'join'
                      ? '用邀請碼加入夥伴的冒險'
                      : '登入既有帳號'
                }}
              </span>
            </div>

            <div class="space-y-3">
              <!-- 加入模式才顯示邀請碼輸入 -->
              <div v-if="mode === 'join'">
                <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">對方給你的 6 碼邀請碼</label>
                <input
                  v-model="inviteCode"
                  type="text"
                  maxlength="8"
                  placeholder="例如：WC2027"
                  class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-center font-display text-base font-bold uppercase tracking-[0.25em] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--sage)]"
                />
              </div>

              <div>
                <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">電子信箱</label>
                <input
                  v-model="email"
                  type="email"
                  autocomplete="email"
                  placeholder="you@example.com"
                  class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--sage)]"
                />
              </div>

              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="block text-xs font-bold text-[var(--ink-secondary)]">
                    {{ mode === 'login' ? '密碼' : '設定密碼（至少 6 碼，手機會自動記住）' }}
                  </label>
                  <button
                    v-if="mode === 'login'"
                    type="button"
                    class="text-[11px] font-bold text-[var(--ink-muted)] hover:text-[var(--terracotta)] cursor-pointer"
                    @click="mode = 'forgot'; errorMsg = ''; resetSent = false"
                  >
                    忘記密碼？
                  </button>
                </div>
                <input
                  v-model="password"
                  type="password"
                  :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
                  placeholder="至少 6 位英數字"
                  class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--sage)]"
                  @keydown.enter.prevent="handleSubmit"
                />
              </div>

              <p v-if="errorMsg" class="text-xs font-bold text-[var(--terracotta)] leading-relaxed">{{ errorMsg }}</p>

              <button
                type="button"
                :disabled="!canSubmit || busy"
                class="btn-tactile w-full rounded-2xl bg-[var(--sage)] py-3 text-xs font-black text-white cursor-pointer disabled:opacity-45"
                @click="handleSubmit"
              >
                {{
                  busy
                    ? '處理中…'
                    : mode === 'login'
                      ? '登入旅途'
                      : mode === 'join'
                        ? '建立帳號並加入旅途'
                        : '建立帳號，下一步設定目標'
                }}
              </button>
            </div>
          </template>
        </div>
      </Transition>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ChevronLeft, Compass, Flag, KeyRound } from 'lucide-vue-next'
import { useSupabaseSync } from '~/composables/useSupabaseSync'
import { useWishcraftStore } from '~/composables/useWishcraftStore'

const {
  authUser,
  bypassAuthForDemo,
  isPasswordRecovery,
  pendingInviteCode,
  pendingAdventureMode,
  signUpWithPassword,
  signInWithPassword,
  sendPasswordResetEmail,
  updateUserPassword
} = useSupabaseSync()
const { appScreen, showToast } = useWishcraftStore()

const mode = ref<'welcome' | 'create' | 'join' | 'login' | 'forgot'>('welcome')
const inviteCode = ref('')
const email = ref('')
const password = ref('')
const newPassword = ref('')
const resetSent = ref(false)
const busy = ref(false)
const errorMsg = ref('')

watch(() => authUser.value?.id, (userId, previousUserId) => {
  if (userId) password.value = ''
  if (previousUserId && !userId) {
    mode.value = 'welcome'
    email.value = ''
    password.value = ''
    newPassword.value = ''
    inviteCode.value = ''
    pendingInviteCode.value = ''
    pendingAdventureMode.value = 'create'
    errorMsg.value = ''
    resetSent.value = false
  }
}, { flush: 'sync' })

onMounted(() => {
  // 支援邀請連結自動帶入（例如 https://.../?invite=AB12CD）
  const params = new URLSearchParams(window.location.search)
  const codeFromUrl = params.get('invite')
  if (codeFromUrl) {
    inviteCode.value = codeFromUrl.trim().toUpperCase()
    pendingInviteCode.value = inviteCode.value
    pendingAdventureMode.value = 'join'
    mode.value = 'join'
  }
})

const showBackdrop = computed(
  () => appScreen.value === 'loading' || appScreen.value === 'auth'
)

const shouldShow = computed(() => appScreen.value === 'auth')

const canSubmit = computed(() => {
  if (!email.value.trim() || password.value.length < 6) return false
  if (mode.value === 'join' && inviteCode.value.trim().length < 4) return false
  return true
})

async function handleSendReset() {
  if (!email.value.trim() || busy.value) return
  busy.value = true
  errorMsg.value = ''
  const res = await sendPasswordResetEmail(email.value)
  busy.value = false
  if (!res.ok) {
    errorMsg.value = res.error || '寄送重設信失敗，請稍後再試'
    return
  }
  resetSent.value = true
}

async function handleUpdatePassword() {
  if (newPassword.value.length < 6 || busy.value) return
  busy.value = true
  errorMsg.value = ''
  const res = await updateUserPassword(newPassword.value)
  busy.value = false
  if (!res.ok) {
    errorMsg.value = res.error || '更新密碼失敗，請再試一次'
    return
  }
  newPassword.value = ''
  showToast('密碼已更新！歡迎回到旅途')
}

async function handleSubmit() {
  if (!canSubmit.value || busy.value) return
  busy.value = true
  errorMsg.value = ''

  if (mode.value === 'login') {
    const res = await signInWithPassword(email.value, password.value)
    busy.value = false
    if (!res.ok) {
      errorMsg.value = res.error || '信箱或密碼不正確，請再試一次'
      return
    }
    showToast('歡迎回來！正在同步你們的旅途')
    return
  }

  pendingAdventureMode.value = mode.value === 'join' ? 'join' : 'create'
  pendingInviteCode.value = mode.value === 'join' ? inviteCode.value.trim().toUpperCase() : ''

  const res = await signUpWithPassword(email.value, password.value)
  busy.value = false
  if (!res.ok) {
    errorMsg.value = res.error || '建立帳號失敗，請確認信箱是否已註冊過'
    return
  }
  showToast('帳號已建立！接著設定你的旅人檔案與目標')
}
</script>
