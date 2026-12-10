<template>
  <section class="mt-4 space-y-3">
    <div class="atlas-card rounded-3xl p-4 sm:p-5">
      <div class="flex items-center justify-between gap-2 mb-4">
        <div class="flex items-center gap-2.5">
          <img
            :src="me.avatarImage"
            :alt="me.name"
            class="h-9 w-9 rounded-full object-cover border"
            :style="{ borderColor: me.color }"
          />
          <div>
            <h2 class="text-sm font-black text-[var(--ink-primary)]">
              {{ me.name }} 的今日小腳步
            </h2>
            <p class="text-[11px] text-[var(--ink-muted)]">保底輕鬆做，加分看狀態</p>
          </div>
        </div>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer border transition-colors"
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
        class="mb-4 rounded-2xl bg-[var(--bg-paper-soft)] p-3 border border-[var(--border-warm)]"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-secondary)]">
            <Scale class="h-3.5 w-3.5" :stroke-width="2" />
            <span>今日{{ me.goalType === 'weight_loss' ? '體重' : '進度' }}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              class="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] cursor-pointer"
              @click="adjustMetric(-stepSize)"
            >
              <Minus class="h-3.5 w-3.5" />
            </button>
            <input
              v-model.number="metricInput"
              type="number"
              :step="stepSize"
              class="w-20 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] px-2 py-1 text-center font-display text-sm font-bold text-[var(--ink-primary)] focus:outline-none"
            />
            <span class="text-xs font-bold text-[var(--ink-muted)]">{{ me.unit }}</span>
            <button
              type="button"
              class="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] cursor-pointer"
              @click="adjustMetric(stepSize)"
            >
              <Plus class="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              class="btn-tactile ml-1 rounded-xl bg-[var(--sage)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              @click="submitMetric"
            >
              記錄
            </button>
          </div>
        </div>
      </div>

      <!-- 微習慣清單（統一線條圖示，零 Emoji） -->
      <div class="space-y-2">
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
              <div class="flex flex-wrap items-center gap-1.5">
                <span
                  class="text-sm font-bold leading-snug"
                  :class="habit.doneToday ? 'text-[var(--sage)]' : 'text-[var(--ink-primary)]'"
                >
                  {{ habit.title }}
                </span>
                <span
                  class="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold border"
                  :class="
                    habit.tier === 'core'
                      ? 'border-[var(--sage)]/30 text-[var(--sage)]'
                      : 'border-[var(--border-strong)] text-[var(--ink-muted)]'
                  "
                >
                  {{ habit.tier === 'core' ? '保底' : '加分' }}
                </span>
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
              class="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-[var(--border-strong)] text-[var(--ink-muted)]"
            />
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
              <h3 class="text-base font-black text-[var(--ink-primary)]">快樂充電日規則</h3>
              <p class="text-xs text-[var(--ink-secondary)]">不委屈自己的減壓保護機制</p>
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
  Sparkles,
  X
} from 'lucide-vue-next'
import { useWishcraftStore } from '~/composables/useWishcraftStore'

const { me, toggleHabit, activateRechargeDay, logMetric } = useWishcraftStore()

const metricInput = ref(me.value.currentValue)
const showRechargeModal = ref(false)
const rechargeNote = ref('')
const rechargePresets = ['吃一頓喜歡的大餐', '徹底放空睡飽', '追劇喝熱茶']

watch(
  () => me.value.currentValue,
  val => {
    metricInput.value = val
  }
)

const stepSize = computed(() => (me.value.goalType === 'weight_loss' ? 0.1 : 1))

function adjustMetric(delta: number) {
  metricInput.value = Math.round((Number(metricInput.value) + delta) * 10) / 10
}

function submitMetric() {
  logMetric(Number(metricInput.value))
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
