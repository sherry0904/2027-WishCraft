<template>
  <section class="space-y-4">
    <div class="space-y-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <img
            :src="me.avatarImage"
            :alt="me.name"
            class="h-10 w-10 rounded-full object-cover border-2 shrink-0"
            :style="{ borderColor: me.color }"
          />
          <p class="text-xs font-medium text-[var(--ink-secondary)] leading-snug">
            記錄數值推進地圖，微習慣累積積分換互動卡
          </p>
        </div>

        <button
          type="button"
          class="shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer border transition-colors"
          :class="
            me.isRechargingToday
              ? 'bg-[var(--amber-soft)] text-[var(--amber)] border-[var(--amber)]/40'
              : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
          "
          @click="showRechargeModal = true"
        >
          <Coffee class="h-3.5 w-3.5" :stroke-width="2" />
          <span>
            {{
              me.isRechargingToday
                ? '今日充電中'
                : `充電日 (${Math.max(0, me.weeklyRechargeQuota - me.rechargeUsedThisWeek)}/${me.weeklyRechargeQuota})`
            }}
          </span>
        </button>
      </div>

      <!-- 今日充電狀態 -->
      <div
        v-if="me.isRechargingToday"
        class="mb-4 rounded-2xl bg-[var(--amber-soft)] border border-[var(--amber)]/35 px-3.5 py-3 text-xs"
      >
        <div class="font-bold text-[var(--amber)]">今日已啟動充電日（營火保護中、不扣分）</div>
        <div class="text-[var(--ink-secondary)] mt-0.5">{{ me.todayRechargeNote }}</div>
      </div>

      <!-- 2 秒快記今日數值 -->
      <div
        v-if="me.goalType !== 'milestone_only'"
        class="mb-4 rounded-2xl bg-[var(--bg-paper-soft)] p-3 border border-[var(--border-warm)] space-y-2.5"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-secondary)]">
            <Scale v-if="me.goalType === 'weight_loss'" class="h-3.5 w-3.5" :stroke-width="2" />
            <Target v-else class="h-3.5 w-3.5" :stroke-width="2" />
            <span>{{ metricCardLabel }}</span>
          </div>

          <!-- 切換輸入模式：記住個人常用模式 -->
          <div
            class="inline-flex items-center rounded-xl bg-[var(--bg-paper)] p-0.5 border border-[var(--border-warm)] text-[11px] font-bold"
            role="group"
            aria-label="數值記錄方式"
          >
            <button
              type="button"
              class="rounded-lg px-2 py-1 transition-colors cursor-pointer"
              :class="
                inputMode === primaryModeOption.value
                  ? 'bg-[var(--sage)] text-white shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              "
              @click="setInputMode(primaryModeOption.value)"
            >
              {{ primaryModeOption.label }}
            </button>
            <button
              type="button"
              class="rounded-lg px-2 py-1 transition-colors cursor-pointer"
              :class="
                inputMode === secondaryModeOption.value
                  ? 'bg-[var(--sage)] text-white shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              "
              @click="setInputMode(secondaryModeOption.value)"
            >
              {{ secondaryModeOption.label }}
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              class="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] cursor-pointer"
              :aria-label="inputMode === 'delta' ? '減少調整量' : '減少數值'"
              @click="adjustMetric(-stepSize)"
            >
              <Minus class="h-3.5 w-3.5" />
            </button>
            <div class="relative flex items-center">
              <span
                v-if="inputMode === 'delta'"
                class="pointer-events-none absolute left-2.5 font-display text-sm font-black"
                :class="me.goalType === 'weight_loss' ? 'text-[var(--terracotta)]' : 'text-[var(--sage)]'"
              >
                {{ me.goalType === 'weight_loss' ? '−' : '+' }}
              </span>
              <input
                v-if="inputMode === 'delta'"
                v-model="deltaInput"
                type="number"
                min="0"
                :step="stepSize"
                inputmode="decimal"
                placeholder="0"
                class="w-24 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] pl-6 pr-2 py-1 text-center font-display text-sm font-bold text-[var(--ink-primary)] focus:outline-none focus:border-[var(--sage)]"
                @keyup.enter="submitMetric"
              />
              <input
                v-else
                v-model.number="metricInput"
                type="number"
                min="0"
                :step="stepSize"
                inputmode="decimal"
                class="w-24 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] px-2 py-1 text-center font-display text-sm font-bold text-[var(--ink-primary)] focus:outline-none focus:border-[var(--sage)]"
                @keyup.enter="submitMetric"
              />
            </div>
            <span class="text-xs font-bold text-[var(--ink-muted)]">{{ me.unit }}</span>
            <button
              type="button"
              class="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] cursor-pointer"
              :aria-label="inputMode === 'delta' ? '增加調整量' : '增加數值'"
              @click="adjustMetric(stepSize)"
            >
              <Plus class="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            type="button"
            :disabled="!submissionPreview.valid"
            class="btn-tactile shrink-0 whitespace-nowrap rounded-xl bg-[var(--sage)] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer disabled:opacity-45"
            @click="submitMetric"
          >
            記錄
          </button>
        </div>

        <!-- 增量／減量模式即時預覽 -->
        <div
          v-if="inputMode === 'delta'"
          class="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-paper)]/80 px-2.5 py-1.5 text-[11px] text-[var(--ink-secondary)]"
        >
          <template v-if="submissionPreview.valid">
            <span>
              目前 <b class="font-display text-[var(--ink-primary)]">{{ me.currentValue }} {{ me.unit }}</b>
              → 記錄後
              <b class="font-display text-[var(--sage)]">{{ submissionPreview.nextValue }} {{ me.unit }}</b>
            </span>
          </template>
          <span v-else>
            目前 <b class="font-display text-[var(--ink-primary)]">{{ me.currentValue }} {{ me.unit }}</b>，輸入本次{{ me.goalType === 'weight_loss' ? '減少' : '新增' }}量（同日多次記錄會自動{{ me.goalType === 'weight_loss' ? '扣減' : '累加' }}）
          </span>
        </div>

        <div class="pt-2 border-t border-[var(--border-warm)] flex items-center justify-between gap-2 text-[11px]">
          <template v-if="nextStageInfo">
            <span class="text-[var(--ink-secondary)] truncate">
              下一站：<b class="text-[var(--ink-primary)]">第 {{ nextStageInfo.index }} 站 · {{ nextStageInfo.title }}</b>（目標 {{ nextStageInfo.targetValue }} {{ me.unit }}）
            </span>
            <span class="shrink-0 font-display font-bold text-[var(--sage)]">
              還差 {{ nextStageInfo.remaining }} {{ me.unit }}
            </span>
          </template>
          <span v-else class="font-bold text-[var(--sage)]">
            🎉 本季 5 個階段已全部抵達！
          </span>
        </div>
      </div>

      <!-- 微習慣互動積分條（滿 10 點換一張真心話或輕鬆大冒險送給旅伴） -->
      <div
        v-if="me.habits.length > 0 || me.stepPoints > 0"
        class="rounded-2xl bg-[var(--bg-paper-soft)] p-3 border border-[var(--border-warm)] space-y-2.5"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs font-black text-[var(--ink-primary)]">
              微習慣互動積分 · <span class="font-display text-[var(--terracotta)]">{{ me.stepPoints }}</span> / 10 點
              <span class="ml-1.5 text-[10px] font-bold text-[var(--ink-muted)]">
                （已兌換過 {{ myRedeemedCardCount }} 張互動卡）
              </span>
            </div>
            <div class="text-[11px] text-[var(--ink-secondary)] mt-0.5">
              每勾選 1 個微習慣 +1 點，滿 10 點可換一張真心話或大冒險送給旅伴
            </div>
          </div>
          <button
            type="button"
            class="shrink-0 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-black cursor-pointer transition-colors"
            :class="
              me.stepPoints >= 10
                ? 'btn-tactile bg-[var(--terracotta)] text-white'
                : 'bg-[var(--bg-paper)] border border-[var(--border-strong)] text-[var(--ink-muted)]'
            "
            @click="openTruthOrDareModal"
          >
            {{ me.stepPoints >= 10 ? '兌換互動卡' : `還差 ${10 - me.stepPoints} 點` }}
          </button>
        </div>
        <div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-warm)]">
          <div
            class="h-full rounded-full bg-[var(--terracotta)] transition-all duration-300"
            :style="{ width: `${Math.min(100, (me.stepPoints / 10) * 100)}%` }"
          />
        </div>
      </div>

      <!-- 微習慣清單（支援 0 微習慣模式） -->
      <div v-if="me.habits.length === 0" class="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-paper-soft)]/70 px-4 py-5 text-center space-y-1.5">
        <div class="text-xs font-bold text-[var(--ink-primary)]">目前沒有設定日常微習慣</div>
        <p class="text-[11px] text-[var(--ink-secondary)] leading-relaxed">
          你可以直接記錄上方今日進度，或隨時到「設定 → 我的目標」新增想培養的微習慣。
        </p>
      </div>

      <div v-else class="space-y-2">
        <button
          v-for="habit in me.habits"
          :key="habit.id"
          type="button"
          class="w-full text-left rounded-2xl px-3.5 py-3 border transition-all flex items-center justify-between gap-3 cursor-pointer"
          :class="
            habit.doneToday
              ? 'bg-[var(--sage-soft)] border-[var(--sage)]/40'
              : 'bg-[var(--bg-paper)] border-[var(--border-warm)] hover:border-[var(--border-strong)]'
          "
          @click="toggleHabit(habit.id)"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors"
              :class="
                habit.doneToday
                  ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                  : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
              "
            >
              <component :is="resolveHabitIcon(habit.title)" class="h-4 w-4" :stroke-width="1.9" />
            </span>
            <div class="min-w-0">
              <div
                class="text-sm font-bold leading-snug"
                :class="habit.doneToday ? 'text-[var(--sage)]' : 'text-[var(--ink-primary)]'"
              >
                {{ habit.title }}
              </div>
              <div class="text-[11px] text-[var(--ink-secondary)] mt-0.5">{{ habit.subtitle }}</div>
            </div>
          </div>

          <div class="shrink-0">
            <div
              v-if="habit.doneToday"
              class="animate-stamp-pop flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--sage)] text-[var(--sage)]"
            >
              <Check class="h-4 w-4" :stroke-width="2.6" />
            </div>
            <div
              v-else
              class="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-[var(--border-strong)] text-[var(--ink-muted)] transition-colors group-hover:border-[var(--sage)]/60"
            >
              <Check class="h-4 w-4 opacity-35" :stroke-width="2.2" />
            </div>
          </div>
        </button>
      </div>
    </div>

    <!-- 快樂充電日防呆說明與確認彈窗 -->
    <Teleport to="body">
      <div
        v-if="showRechargeModal"
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        @click.self="showRechargeModal = false"
      >
        <div class="atlas-card w-full max-w-md rounded-3xl p-6 relative">
          <button
            type="button"
            class="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] cursor-pointer"
            @click="showRechargeModal = false"
          >
            <X class="h-4 w-4" />
          </button>

          <div class="flex items-center gap-3 mb-4">
            <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--amber-soft)] text-[var(--amber)] border border-[var(--amber)]/35">
              <Coffee class="h-5 w-5" :stroke-width="2" />
            </div>
            <div>
              <h3 class="text-base font-black text-[var(--ink-primary)]">充電日規則</h3>
              <p class="text-xs text-[var(--ink-secondary)]">偶爾想徹底休息或聚餐的日子，保護當日進度不中斷</p>
            </div>
          </div>

          <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-3.5 border border-[var(--border-warm)] space-y-2 text-xs text-[var(--ink-primary)] mb-4 leading-relaxed">
            <div>
              1. <b>每週額度 {{ me.weeklyRechargeQuota }} 次</b>（週一補滿、不累積），本週剩餘
              <b class="text-[var(--terracotta)]">{{ Math.max(0, me.weeklyRechargeQuota - me.rechargeUsedThisWeek) }} 次</b>。
            </div>
            <div>2. 啟動後今日免打卡，自動維持雙人營火不中斷、不扣分。</div>
            <div>3. 會將你的充電小記溫柔通知給對方。</div>
          </div>

          <div v-if="!me.isRechargingToday && me.rechargeUsedThisWeek < me.weeklyRechargeQuota">
            <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1.5">
              今天打算怎麼寵愛自己？（選填）
            </label>
            <div class="flex flex-wrap gap-1.5 mb-2">
              <button
                v-for="preset in rechargePresets"
                :key="preset"
                type="button"
                class="rounded-full bg-[var(--bg-paper-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink-secondary)] cursor-pointer border border-[var(--border-warm)]"
                @click="rechargeNote = preset"
              >
                {{ preset }}
              </button>
            </div>
            <input
              v-model="rechargeNote"
              type="text"
              placeholder="例如：跟朋友吃火鍋、睡到自然醒"
              class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3 py-2 text-xs text-[var(--ink-primary)] mb-4"
            />

            <div class="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                class="rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] py-2.5 text-xs font-bold text-[var(--ink-secondary)] cursor-pointer"
                @click="showRechargeModal = false"
              >
                先不要
              </button>
              <button
                type="button"
                class="btn-tactile rounded-2xl bg-[var(--amber)] py-2.5 text-xs font-bold text-white cursor-pointer"
                @click="confirmRecharge"
              >
                確認啟動充電日
              </button>
            </div>
          </div>

          <div v-else class="text-center">
            <div class="text-xs font-bold text-[var(--ink-secondary)] mb-3">
              {{ me.isRechargingToday ? '今日已啟動快樂充電日。' : '本週額度已用完，下週一自動補滿。' }}
            </div>
            <button
              type="button"
              class="w-full rounded-2xl bg-[var(--bg-paper-soft)] py-2.5 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
              @click="showRechargeModal = false"
            >
              關閉
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- 真心話／輕鬆大冒險 兌換彈窗（滿 5 點微習慣積分） -->
    <Teleport to="body">
      <div
        v-if="showTruthOrDareModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        @click.self="showTruthOrDareModal = false"
      >
        <div class="w-full max-w-sm rounded-3xl bg-[var(--bg-paper)] border border-[var(--border-strong)] shadow-2xl p-5 space-y-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="text-base font-black text-[var(--ink-primary)]">兌換雙人互動卡</h3>
              <p class="text-xs text-[var(--ink-secondary)] mt-0.5">
                消耗 10 點微習慣積分，送一張指定卡給 {{ partner.name }}（目前 {{ me.stepPoints }} 點）
              </p>
            </div>
            <button
              type="button"
              class="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] cursor-pointer"
              aria-label="關閉兌換視窗"
              @click="showTruthOrDareModal = false"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              class="rounded-2xl py-2.5 text-xs font-black border cursor-pointer transition-colors"
              :class="
                cardType === 'truth'
                  ? 'bg-[var(--terracotta)] border-[var(--terracotta)] text-white'
                  : 'bg-[var(--bg-paper-soft)] border-[var(--border-warm)] text-[var(--ink-secondary)]'
              "
              @click="switchCardType('truth')"
            >
              真心話卡
            </button>
            <button
              type="button"
              class="rounded-2xl py-2.5 text-xs font-black border cursor-pointer transition-colors"
              :class="
                cardType === 'dare'
                  ? 'bg-[var(--sage)] border-[var(--sage)] text-white'
                  : 'bg-[var(--bg-paper-soft)] border-[var(--border-warm)] text-[var(--ink-secondary)]'
              "
              @click="switchCardType('dare')"
            >
              輕鬆大冒險卡
            </button>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold text-[var(--ink-secondary)]">題目內容（可直接送出或自己改寫）</span>
              <button
                type="button"
                class="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--terracotta)] cursor-pointer"
                @click="drawRandomCard"
              >
                <Shuffle class="h-3 w-3" />
                <span>換一題</span>
              </button>
            </div>
            <textarea
              v-model="cardPrompt"
              rows="3"
              placeholder="輸入你想問的真心話，或想給對方的輕鬆小指令..."
              class="w-full rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] p-3 text-xs leading-relaxed text-[var(--ink-primary)] focus:outline-none focus:border-[var(--terracotta)]"
            />
          </div>

          <div v-if="isWaitingForPartner" class="rounded-xl bg-[var(--bg-paper-soft)] px-3 py-2 text-[11px] text-[var(--ink-secondary)] text-center">
            旅伴尚未加入，等對方加入後就可以把互動卡送給對方喔！
          </div>

          <button
            type="button"
            :disabled="isWaitingForPartner || me.stepPoints < 10 || !cardPrompt.trim()"
            class="btn-tactile w-full rounded-2xl py-3 text-xs font-black text-white cursor-pointer disabled:opacity-45"
            :class="cardType === 'truth' ? 'bg-[var(--terracotta)]' : 'bg-[var(--sage)]'"
            @click="confirmRedeemCard"
          >
            消耗 10 點，送出給 {{ partner.name }}
          </button>
        </div>
      </div>
    </Teleport>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Check,
  Coffee,
  Droplets,
  Dumbbell,
  Footprints,
  Minus,
  Moon,
  Plus,
  Salad,
  Scale,
  Shuffle,
  Sparkles,
  Target,
  X
} from 'lucide-vue-next'
import { DARE_CARDS, TRUTH_CARDS } from '~/data/truthOrDareCards'
import { useSupabaseSync } from '~/composables/useSupabaseSync'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import {
  buildMetricInputModeStorageKey,
  computeMetricSubmission,
  resolveMetricInputMode,
  roundMetricValue,
  type MetricInputMode
} from '~/utils/metricInputMode'

const { me, partner, interactionCards, toggleHabit, activateRechargeDay, logMetric, redeemTruthOrDareCard, showToast } = useWishcraftStore()
const myRedeemedCardCount = computed(
  () => interactionCards.value.filter(c => c.fromId === me.value.id).length
)

const nextStageInfo = computed(() => {
  const next = me.value.stages.find(st => !st.unlocked)
  if (!next) return null
  const remaining = Math.max(0, Math.round(Math.abs(next.targetValue - me.value.currentValue) * 10) / 10)
  return {
    index: next.index,
    title: next.title,
    targetValue: next.targetValue,
    remaining
  }
})
const { authUser, partnerUserId, currentSpaceId } = useSupabaseSync()
const isWaitingForPartner = computed(() => Boolean(authUser.value && !partnerUserId.value))

const metricCardLabel = computed(() => {
  if (me.value.goalType !== 'weight_loss') return '今日進度'
  const u = (me.value.unit || '').trim().toLowerCase()
  return u === 'kg' || u === '公斤' ? '今日體重' : '今日數值'
})

const primaryModeOption = computed<{ value: MetricInputMode; label: string }>(() =>
  me.value.goalType === 'weight_loss'
    ? { value: 'total', label: '填目前數值' }
    : { value: 'delta', label: '本次新增 (+)' }
)

const secondaryModeOption = computed<{ value: MetricInputMode; label: string }>(() =>
  me.value.goalType === 'weight_loss'
    ? { value: 'delta', label: '本次減少 (−)' }
    : { value: 'total', label: '填目前總數' }
)

const modeStorageKey = computed(() =>
  buildMetricInputModeStorageKey({
    spaceId: currentSpaceId.value,
    userId: authUser.value?.id,
    travelerId: me.value.id,
    goalType: me.value.goalType
  })
)

function readSavedInputMode(key: string): MetricInputMode {
  if (typeof window === 'undefined') {
    return resolveMetricInputMode(me.value.goalType, null)
  }
  try {
    return resolveMetricInputMode(me.value.goalType, window.localStorage.getItem(key))
  } catch {
    return resolveMetricInputMode(me.value.goalType, null)
  }
}

const inputMode = ref<MetricInputMode>(readSavedInputMode(modeStorageKey.value))
const metricInput = ref(me.value.currentValue)
const deltaInput = ref<string | number>('')

function setInputMode(mode: MetricInputMode) {
  inputMode.value = mode
  if (mode === 'total') {
    metricInput.value = me.value.currentValue
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(modeStorageKey.value, mode)
    } catch {
      // ignore storage quota / private mode errors
    }
  }
}

watch(modeStorageKey, nextKey => {
  inputMode.value = readSavedInputMode(nextKey)
  metricInput.value = me.value.currentValue
  deltaInput.value = ''
})
const showRechargeModal = ref(false)
const rechargeNote = ref('')
const rechargePresets = ['吃一頓喜歡的大餐', '徹底放空睡飽', '追劇喝熱茶']

const showTruthOrDareModal = ref(false)
const cardType = ref<'truth' | 'dare'>('truth')
const cardPrompt = ref('')

function drawRandomCard() {
  const pool = cardType.value === 'truth' ? TRUTH_CARDS : DARE_CARDS
  const usedSet = new Set(interactionCards.value.map(c => c.prompt))
  const unseen = pool.filter(c => !usedSet.has(c.prompt) && c.prompt !== cardPrompt.value)
  const fallback = pool.filter(c => c.prompt !== cardPrompt.value)
  const list = unseen.length ? unseen : fallback.length ? fallback : pool
  cardPrompt.value = list[Math.floor(Math.random() * list.length)].prompt
}

function switchCardType(type: 'truth' | 'dare') {
  cardType.value = type
  drawRandomCard()
}

function openTruthOrDareModal() {
  if (me.value.stepPoints < 10) {
    showToast(`再累積 ${10 - me.value.stepPoints} 點微習慣積分，就能換一張真心話或大冒險！`)
    return
  }
  drawRandomCard()
  showTruthOrDareModal.value = true
}

function confirmRedeemCard() {
  const ok = redeemTruthOrDareCard({ type: cardType.value, prompt: cardPrompt.value })
  if (ok) {
    showTruthOrDareModal.value = false
  }
}

watch(
  () => me.value.currentValue,
  val => {
    metricInput.value = val
  }
)

const stepSize = computed(() => (me.value.goalType === 'weight_loss' ? 0.1 : 1))

const submissionPreview = computed(() => {
  const rawInput = inputMode.value === 'delta' ? Number(deltaInput.value) : Number(metricInput.value)
  return computeMetricSubmission({
    goalType: me.value.goalType,
    mode: inputMode.value,
    currentValue: me.value.currentValue,
    inputValue: inputMode.value === 'delta' && deltaInput.value === '' ? Number.NaN : rawInput
  })
})

function adjustMetric(delta: number) {
  if (inputMode.value === 'delta') {
    const base = deltaInput.value === '' ? 0 : Number(deltaInput.value) || 0
    const next = Math.max(0, roundMetricValue(base + delta))
    deltaInput.value = next === 0 ? '' : next
    return
  }
  metricInput.value = Math.max(0, roundMetricValue((Number(metricInput.value) || 0) + delta))
}

function submitMetric() {
  if (!submissionPreview.value.valid) return
  logMetric(submissionPreview.value.nextValue)
  if (inputMode.value === 'delta') {
    deltaInput.value = ''
  }
}

function confirmRecharge() {
  activateRechargeDay(rechargeNote.value)
  rechargeNote.value = ''
  showRechargeModal.value = false
}

function resolveHabitIcon(title: string) {
  if (title.includes('水')) return Droplets
  if (title.includes('菜') || title.includes('餐')) return Salad
  if (title.includes('散步') || title.includes('走') || title.includes('跑')) return Footprints
  if (title.includes('運動') || title.includes('肌力') || title.includes('有氧')) return Dumbbell
  if (title.includes('睡') || title.includes('手機')) return Moon
  return Sparkles
}
</script>
