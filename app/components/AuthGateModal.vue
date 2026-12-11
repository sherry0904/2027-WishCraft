<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="shouldShow"
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#121621]/72 backdrop-blur-md p-4"
      >
        <div class="w-full max-w-sm rounded-[28px] bg-[var(--bg-paper)] border border-[var(--border-strong)] shadow-[0_24px_64px_rgba(0,0,0,0.55)] p-6 space-y-5">
          <!-- 狀態 0：乾淨啟程首頁（開啟新挑戰 / 用邀請碼加入 / 已有帳號登入） -->
          <template v-if="mode === 'welcome'">
            <div class="text-center space-y-2">
              <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ink-primary)] text-[var(--bg-paper)]">
                <Compass class="h-6 w-6" :stroke-width="1.8" />
              </div>
              <h2 class="text-lg font-black text-[var(--ink-primary)]">WishCraft 2027</h2>
              <p class="text-xs text-[var(--ink-secondary)] leading-relaxed">
                把兩人的年度目標走成一張冒險地圖，分階段前進、互寄明信片、不委屈自己。
              </p>
            </div>

            <div class="space-y-2.5">
              <button
                type="button"
                class="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--sage)] py-3.5 px-4 text-xs font-black text-white cursor-pointer"
                @click="mode = 'create'"
              >
                <Flag class="h-4 w-4" />
                <span>開啟新的夥伴目標挑戰</span>
              </button>

              <button
                type="button"
                class="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] py-3.5 px-4 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
                @click="mode = 'join'"
              >
                <KeyRound class="h-4 w-4" />
                <span>我有邀請碼，加入夥伴旅途</span>
              </button>
            </div>

            <div class="flex flex-col items-center gap-2 pt-2 border-t border-[var(--border-warm)]">
              <button
                type="button"
                class="text-xs font-bold text-[var(--ink-primary)] hover:underline cursor-pointer"
                @click="mode = 'login'"
              >
                已經有帳號？直接登入
              </button>
              <button
                type="button"
                class="text-[11px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                @click="bypassAuthForDemo = true"
              >
                先用本機示範模式逛逛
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
                    ? '開啟新的夥伴目標挑戰'
                    : mode === 'join'
                      ? '用邀請碼加入夥伴旅途'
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
                <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">
                  {{ mode === 'login' ? '密碼' : '設定密碼（至少 6 碼，手機會自動記住）' }}
                </label>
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
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ChevronLeft, Compass, Flag, KeyRound } from 'lucide-vue-next'
import { useSupabaseSync } from '~/composables/useSupabaseSync'
import { useWishcraftStore } from '~/composables/useWishcraftStore'

const {
  isConfigured,
  authUser,
  authLoading,
  bypassAuthForDemo,
  pendingInviteCode,
  pendingAdventureMode,
  signUpWithPassword,
  signInWithPassword
} = useSupabaseSync()
const { showToast } = useWishcraftStore()

const mode = ref<'welcome' | 'create' | 'join' | 'login'>('welcome')
const inviteCode = ref('')
const email = ref('')
const password = ref('')
const busy = ref(false)
const errorMsg = ref('')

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

const shouldShow = computed(
  () => isConfigured && !authLoading.value && !authUser.value && !bypassAuthForDemo.value
)

const canSubmit = computed(() => {
  if (!email.value.trim() || password.value.length < 6) return false
  if (mode.value === 'join' && inviteCode.value.trim().length < 4) return false
  return true
})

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
