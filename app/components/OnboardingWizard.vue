<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-300 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="!hasCompletedOnboarding"
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141720]/70 backdrop-blur-md p-3 sm:p-5"
      >
        <div class="w-full max-w-md rounded-[28px] bg-[var(--bg-paper)] border border-[var(--border-strong)] shadow-[0_24px_64px_rgba(0,0,0,0.55)] overflow-hidden flex flex-col max-h-[90dvh]">
          <!-- 頂部步驟進度條與略過鈕 -->
          <div class="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[var(--border-warm)]">
            <div class="flex items-center gap-1.5">
              <span
                v-for="s in 4"
                :key="s"
                class="h-1.5 rounded-full transition-all duration-300"
                :class="
                  s === step
                    ? 'w-6 bg-[var(--ink-primary)]'
                    : s < step
                      ? 'w-2.5 bg-[var(--sage)]'
                      : 'w-2 bg-[var(--border-strong)]'
                "
              />
            </div>
            <button
              type="button"
              class="text-[11px] font-bold text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
              @click="completeOnboarding()"
            >
              略過，直接進入地圖
            </button>
          </div>

          <!-- 步驟內容區 -->
          <div class="flex-1 overflow-y-auto px-5 py-5 space-y-4 no-scrollbar">
            <!-- Step 1: 名稱、頭像與代表色 -->
            <template v-if="step === 1">
              <div>
                <h2 class="text-lg font-black text-[var(--ink-primary)]">建立你的旅人檔案</h2>
                <p class="text-xs text-[var(--ink-secondary)] mt-1">
                  設定你的名稱與頭像，這會顯示在冒險地圖與寄給對方的明信片上。
                </p>
              </div>

              <!-- 頭像選擇（內建手繪角色＋自行上傳照片） -->
              <div class="flex flex-col items-center gap-3 py-2">
                <div class="relative">
                  <img
                    :src="form.avatarImage"
                    alt="旅人頭像預覽"
                    class="h-24 w-24 rounded-full object-cover border-[3px] shadow-md"
                    :style="{ borderColor: form.color }"
                  />
                  <label
                    class="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--ink-primary)] text-[var(--bg-paper)] shadow cursor-pointer"
                    title="上傳自己的照片"
                  >
                    <Camera class="h-4 w-4" />
                    <input type="file" accept="image/*" class="hidden" @change="onUploadAvatar" />
                  </label>
                </div>

                <div class="flex items-center gap-2.5">
                  <button
                    v-for="preset in avatarPresets"
                    :key="preset.src"
                    type="button"
                    class="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border cursor-pointer transition-colors"
                    :class="
                      form.avatarImage === preset.src
                        ? 'bg-[var(--bg-paper-soft)] border-[var(--ink-primary)] text-[var(--ink-primary)]'
                        : 'bg-transparent border-[var(--border-warm)] text-[var(--ink-secondary)]'
                    "
                    @click="form.avatarImage = preset.src"
                  >
                    <img :src="preset.src" :alt="preset.label" class="h-5 w-5 rounded-full object-cover" />
                    <span>{{ preset.label }}</span>
                  </button>
                </div>
              </div>

              <div class="space-y-3">
                <div>
                  <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">你的暱稱</label>
                  <input
                    v-model="form.name"
                    type="text"
                    maxlength="12"
                    placeholder="輸入你想顯示的名稱"
                    class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm font-bold text-[var(--ink-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1.5">代表色（地圖標記與曲線顏色）</label>
                  <div class="flex items-center gap-2.5">
                    <button
                      v-for="c in colorPalette"
                      :key="c"
                      type="button"
                      class="h-8 w-8 rounded-full cursor-pointer border-2 transition-transform"
                      :class="form.color === c ? 'scale-110 border-[var(--ink-primary)]' : 'border-transparent'"
                      :style="{ backgroundColor: c }"
                      @click="form.color = c"
                    />
                  </div>
                </div>
              </div>
            </template>

            <!-- Step 2: 2027 明確目標與目標類型 -->
            <template v-else-if="step === 2">
              <div>
                <h2 class="text-lg font-black text-[var(--ink-primary)]">訂一個 2027 階段目標</h2>
                <p class="text-xs text-[var(--ink-secondary)] mt-1">
                  系統會幫你把大目標自動拆成地圖上的 5 個階段站點，一步步達成。
                </p>
              </div>

              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="gt in goalTypes"
                  :key="gt.key"
                  type="button"
                  class="rounded-xl p-2.5 text-left border cursor-pointer transition-colors"
                  :class="
                    form.goalType === gt.key
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
                      : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
                  "
                  @click="selectGoalType(gt.key)"
                >
                  <div class="text-xs font-bold">{{ gt.label }}</div>
                  <div class="text-[10px] opacity-75 mt-0.5">{{ gt.hint }}</div>
                </button>
              </div>

              <div class="space-y-3">
                <div>
                  <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">目標名稱</label>
                  <input
                    v-model="form.goalTitle"
                    type="text"
                    placeholder="例如：不委屈自己瘦下 10 公斤"
                    class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-xs font-bold text-[var(--ink-primary)]"
                  />
                </div>

                <div v-if="form.goalType !== 'milestone_only'" class="grid grid-cols-3 gap-2">
                  <div>
                    <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">目前起點</label>
                    <input
                      v-model.number="form.startValue"
                      type="number"
                      step="0.1"
                      class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-2.5 py-2 text-xs font-display font-bold"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">終點目標</label>
                    <input
                      v-model.number="form.targetValue"
                      type="number"
                      step="0.1"
                      class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-2.5 py-2 text-xs font-display font-bold"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">單位</label>
                    <input
                      v-model="form.unit"
                      type="text"
                      class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-2.5 py-2 text-xs font-bold"
                    />
                  </div>
                </div>

                <div v-if="form.goalType === 'milestone_only'" class="space-y-2">
                  <label class="block text-[11px] font-bold text-[var(--ink-secondary)]">
                    填寫你的 5 個階段站點（會直接顯示在地圖上）
                  </label>
                  <div v-for="(_, idx) in form.customMilestoneTitles" :key="idx" class="flex items-center gap-2">
                    <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bg-paper-soft)] font-display text-[11px] font-bold text-[var(--ink-secondary)]">
                      {{ idx + 1 }}
                    </span>
                    <input
                      v-model="form.customMilestoneTitles[idx]"
                      type="text"
                      :placeholder="`第 ${idx + 1} 站達成條件`"
                      class="flex-1 rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3 py-1.5 text-xs text-[var(--ink-primary)]"
                    />
                  </div>
                </div>

                <div v-else class="rounded-xl bg-[var(--bg-paper-soft)] p-3 text-[11px] text-[var(--ink-secondary)]">
                  系統將自動切分 5 個階段站點，每站推進約
                  <b class="text-[var(--ink-primary)]">
                    {{ Math.abs(Math.round(((form.targetValue - form.startValue) / 5) * 10) / 10) }} {{ form.unit }}
                  </b>
                  ，之後隨時可在設定後台微調每站獎勵。
                </div>
              </div>
            </template>

            <!-- Step 3: 挑選預設微習慣＋自訂新增 -->
            <template v-else-if="step === 3">
              <div>
                <h2 class="text-lg font-black text-[var(--ink-primary)]">挑選或自訂日常微習慣</h2>
                <p class="text-xs text-[var(--ink-secondary)] mt-1">
                  先從預設挑 3～4 個輕鬆的保底習慣，也可以直接在下方自訂屬於自己的項目。
                </p>
              </div>

              <!-- 自訂微習慣輸入列 -->
              <div class="flex flex-wrap gap-1.5 rounded-2xl bg-[var(--bg-paper-soft)] p-2.5 border border-[var(--border-warm)]">
                <input
                  v-model="customHabitInput"
                  type="text"
                  placeholder="自訂微習慣（例如：晚餐後不碰零食）"
                  class="flex-1 min-w-[160px] rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-3 py-2 text-xs text-[var(--ink-primary)]"
                  @keydown.enter.prevent="addCustomHabit"
                />
                <select
                  v-model="customHabitTier"
                  class="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-2 py-2 text-xs text-[var(--ink-primary)]"
                >
                  <option value="core">保底</option>
                  <option value="bonus">加分</option>
                </select>
                <button
                  type="button"
                  class="rounded-xl bg-[var(--ink-primary)] px-3 py-2 text-xs font-bold text-[var(--bg-paper)] cursor-pointer"
                  @click="addCustomHabit"
                >
                  加入
                </button>
              </div>

              <div class="space-y-2">
                <button
                  v-for="item in allHabitChoices"
                  :key="item.title"
                  type="button"
                  class="w-full flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-left border cursor-pointer transition-colors"
                  :class="
                    isHabitPicked(item.title)
                      ? 'bg-[var(--sage-soft)] border-[var(--sage)] text-[var(--ink-primary)]'
                      : 'bg-[var(--bg-paper-soft)] border-[var(--border-warm)] text-[var(--ink-secondary)]'
                  "
                  @click="toggleHabitPreset(item)"
                >
                  <div class="pr-2">
                    <div class="flex items-center gap-1.5">
                      <span class="text-xs font-bold">{{ item.title }}</span>
                      <span
                        class="rounded px-1.5 py-0.5 text-[9px] font-bold border"
                        :class="item.tier === 'core' ? 'border-[var(--sage)]/35 text-[var(--sage)]' : 'border-[var(--border-strong)] text-[var(--ink-muted)]'"
                      >
                        {{ item.tier === 'core' ? '保底' : '加分' }}
                      </span>
                    </div>
                    <div class="text-[11px] opacity-75 mt-0.5">{{ item.subtitle }}</div>
                  </div>
                  <span
                    class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border"
                    :class="isHabitPicked(item.title) ? 'bg-[var(--sage)] border-[var(--sage)] text-white' : 'border-[var(--border-strong)]'"
                  >
                    <Check v-if="isHabitPicked(item.title)" class="h-3.5 w-3.5" />
                  </span>
                </button>
              </div>
            </template>

            <!-- Step 4: 共同終點心願與旅伴配對 -->
            <template v-else>
              <div>
                <h2 class="text-lg font-black text-[var(--ink-primary)]">設定雙人共同終點與配對</h2>
                <p class="text-xs text-[var(--ink-secondary)] mt-1">
                  把邀請碼傳給對方，你們就能在同一張地圖並肩前進、互寄明信片。
                </p>
              </div>

              <div>
                <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">2027 兩人一起實現的終點心願</label>
                <input
                  v-model="form.sharedWish"
                  type="text"
                  placeholder="例如：一起去日本來一趟溫泉小旅行"
                  class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-xs font-bold text-[var(--ink-primary)]"
                />
              </div>

              <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-4 border border-[var(--border-warm)] flex items-center justify-between">
                <div>
                  <div class="text-[11px] text-[var(--ink-muted)]">你們的專屬 6 碼邀請碼</div>
                  <div class="font-display text-2xl font-bold tracking-widest text-[var(--ink-primary)] mt-0.5">
                    {{ space.inviteCode }}
                  </div>
                </div>
                <button
                  type="button"
                  class="inline-flex items-center gap-1 rounded-xl bg-[var(--ink-primary)] px-3 py-2 text-xs font-bold text-[var(--bg-paper)] cursor-pointer"
                  @click="copyCode"
                >
                  <Copy class="h-3.5 w-3.5" />
                  <span>複製</span>
                </button>
              </div>

              <div>
                <label class="block text-[11px] font-bold text-[var(--ink-muted)] mb-1">或輸入對方給你的邀請碼（選填）</label>
                <input
                  v-model="partnerCodeInput"
                  type="text"
                  maxlength="8"
                  placeholder="例如：WC2027"
                  class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3.5 py-2 text-xs uppercase tracking-widest"
                />
              </div>
            </template>
          </div>

          <!-- 底部上一步 / 下一步 -->
          <div class="flex items-center justify-between gap-2.5 px-5 py-4 border-t border-[var(--border-warm)] bg-[var(--bg-paper)]">
            <button
              v-if="step > 1"
              type="button"
              class="rounded-2xl bg-[var(--bg-paper-soft)] px-4 py-2.5 text-xs font-bold text-[var(--ink-secondary)] cursor-pointer"
              @click="step--"
            >
              上一步
            </button>
            <div v-else />

            <button
              v-if="step < 4"
              type="button"
              class="btn-tactile rounded-2xl bg-[var(--ink-primary)] px-6 py-2.5 text-xs font-bold text-[var(--bg-paper)] cursor-pointer"
              @click="step++"
            >
              下一步
            </button>
            <button
              v-else
              type="button"
              class="btn-tactile rounded-2xl bg-[var(--sage)] px-6 py-2.5 text-xs font-bold text-white cursor-pointer"
              @click="finish"
            >
              踏上 2027 旅途
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { Camera, Check, Copy } from 'lucide-vue-next'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { compressImageToWebP } from '~/utils/imageCompress'
import type { GoalType } from '~/types/wishcraft'

const { hasCompletedOnboarding, space, me, completeOnboarding, showToast } = useWishcraftStore()

const step = ref(1)
const partnerCodeInput = ref('')

const avatarPresets = [
  { label: '狐狸旅人', src: '/images/avatar-a.jpg' },
  { label: '小熊旅人', src: '/images/avatar-b.jpg' }
]

const colorPalette = ['#d96b43', '#4f8a6e', '#4a8db7', '#e59a24', '#8d6cab']

const goalTypes: { key: GoalType; label: string; hint: string }[] = [
  { key: 'weight_loss', label: '數值遞減', hint: '減重、省錢' },
  { key: 'numeric_up', label: '數值累積', hint: '慢跑、存錢' },
  { key: 'milestone_only', label: '階段事件', hint: '作品、考照' }
]

const habitPresets: { title: string; subtitle: string; tier: 'core' | 'bonus' }[] = [
  { title: '喝水 1800ml', subtitle: '保底微習慣 · 順順補充水分', tier: 'core' },
  { title: '至少一餐有滿滿蔬菜', subtitle: '保底微習慣 · 用加法滋養身體', tier: 'core' },
  { title: '飯後散步或伸展 10 分鐘', subtitle: '保底微習慣 · 輕鬆不流汗也可以', tier: 'core' },
  { title: '12 點前放下手機', subtitle: '保底微習慣 · 好好睡覺才有體力', tier: 'core' },
  { title: '今天有記帳或少買一杯含糖飲', subtitle: '保底微習慣 · 輕量生活自律', tier: 'core' },
  { title: '睡前伸展或深呼吸 5 分鐘', subtitle: '保底微習慣 · 放鬆身心準備入睡', tier: 'core' },
  { title: '有氧或肌力運動 25 分鐘', subtitle: '狀態好加分 · 沒做完全不扣分', tier: 'bonus' },
  { title: '閱讀或專心學習 20 分鐘', subtitle: '狀態好加分 · 累積長期複利', tier: 'bonus' }
]

const customHabitInput = ref('')
const customHabitTier = ref<'core' | 'bonus'>('core')
const customHabitsList = ref<{ title: string; subtitle: string; tier: 'core' | 'bonus' }[]>([])
const allHabitChoices = computed(() => [...customHabitsList.value, ...habitPresets])

function addCustomHabit() {
  const title = customHabitInput.value.trim()
  if (!title) return
  if (!allHabitChoices.value.some(h => h.title === title)) {
    const newItem = {
      title,
      subtitle: customHabitTier.value === 'core' ? '自訂保底微習慣' : '自訂加分微習慣',
      tier: customHabitTier.value
    }
    customHabitsList.value.unshift(newItem)
    form.selectedHabits = [newItem, ...form.selectedHabits]
  }
  customHabitInput.value = ''
}

const form = reactive({
  name: me.value.name,
  avatarImage: me.value.avatarImage,
  color: me.value.color,
  goalTitle: me.value.goalTitle,
  goalType: me.value.goalType as GoalType,
  startValue: me.value.startValue,
  targetValue: me.value.targetValue,
  unit: me.value.unit,
  customMilestoneTitles: ['啟動準備', '完成初稿', '做出第一個成品', '細節打磨', '正式發表'],
  sharedWish: space.value.sharedWish,
  selectedHabits: habitPresets.slice(0, 4)
})

function selectGoalType(key: GoalType) {
  form.goalType = key
  if (key === 'weight_loss') {
    form.goalTitle = '不委屈自己・輕盈瘦下 10 公斤'
    form.startValue = 68
    form.targetValue = 58
    form.unit = 'kg'
  } else if (key === 'numeric_up') {
    form.goalTitle = '2027 累積慢跑 300 公里'
    form.startValue = 0
    form.targetValue = 300
    form.unit = 'km'
  } else {
    form.goalTitle = '2027 完成個人創作作品集'
  }
}

function isHabitPicked(title: string) {
  return form.selectedHabits.some(h => h.title === title)
}

function toggleHabitPreset(item: { title: string; subtitle: string; tier: 'core' | 'bonus' }) {
  if (isHabitPicked(item.title)) {
    form.selectedHabits = form.selectedHabits.filter(h => h.title !== item.title)
  } else {
    form.selectedHabits = [...form.selectedHabits, item]
  }
}

async function onUploadAvatar(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    form.avatarImage = await compressImageToWebP(file, 400, 0.82)
    showToast('已套用自訂頭像')
  } catch {
    showToast('頭像讀取失敗，請換一張試試')
  } finally {
    input.value = ''
  }
}

async function copyCode() {
  if (!import.meta.client) return
  try {
    await navigator.clipboard.writeText(space.value.inviteCode)
    showToast(`已複製邀請碼 ${space.value.inviteCode}`)
  } catch {
    showToast(`邀請碼：${space.value.inviteCode}`)
  }
}

function finish() {
  completeOnboarding({
    name: form.name,
    avatarImage: form.avatarImage,
    color: form.color,
    goalTitle: form.goalTitle,
    goalType: form.goalType,
    startValue: form.startValue,
    targetValue: form.targetValue,
    unit: form.unit,
    customMilestoneTitles: form.customMilestoneTitles,
    sharedWish: form.sharedWish,
    selectedHabits: form.selectedHabits
  })
}
</script>
