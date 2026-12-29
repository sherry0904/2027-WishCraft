<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-400 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-250 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isVisible && pendingCelebrationStage"
        class="fixed inset-0 z-50 flex items-center justify-center bg-[#181512]/65 backdrop-blur-md p-5"
        @click.self="dismissStageCelebration(false)"
      >
        <!-- 日系旅途藏書票 / 燙金印章質感紀念卡（角色抵達站點後配合彩帶與蓋章動畫登場） -->
        <div
          class="keepsake-card relative w-full max-w-sm rounded-[24px] p-3 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.55)]"
          style="background: var(--bg-paper);"
        >
          <!-- 細緻雙線內框 -->
          <div class="rounded-[18px] border border-[var(--border-strong)] px-6 py-7 text-center relative overflow-hidden">
            <!-- 角落低調定位線裝飾 -->
            <span class="pointer-events-none absolute left-3 top-3 h-3 w-3 border-l border-t border-[var(--amber)]/60" />
            <span class="pointer-events-none absolute right-3 top-3 h-3 w-3 border-r border-t border-[var(--amber)]/60" />
            <span class="pointer-events-none absolute left-3 bottom-3 h-3 w-3 border-l border-b border-[var(--amber)]/60" />
            <span class="pointer-events-none absolute right-3 bottom-3 h-3 w-3 border-r border-b border-[var(--amber)]/60" />

            <!-- 頂部清楚的達成徽章 -->
            <div class="inline-flex items-center gap-1.5 rounded-full bg-[var(--amber-soft)] border border-[var(--amber)]/40 px-3 py-1 text-[11px] font-black text-[var(--ink-primary)]">
              <span>🎉 恭喜完成第 {{ pendingCelebrationStage.index }} 階段！</span>
            </div>

            <!-- 蓋章動畫 ＋ 外擴光環 -->
            <div class="my-5 flex justify-center">
              <div class="relative flex items-center justify-center">
                <span
                  class="keepsake-ring pointer-events-none absolute h-24 w-24 rounded-full border-2"
                  :style="{ borderColor: stationAccent }"
                />
                <div
                  class="keepsake-seal relative flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-dashed"
                  :style="{
                    borderColor: stationAccent,
                    color: stationAccent,
                    backgroundColor: `${stationAccent}14`
                  }"
                >
                  <span class="font-display text-[10px] font-bold tracking-[0.2em]">STAGE 0{{ pendingCelebrationStage.index }}</span>
                  <span class="mt-0.5 text-base font-black tracking-wide">已抵達</span>
                  <span class="mt-0.5 font-display text-[9px] opacity-80">{{ pendingCelebrationStage.unlockedAt || new Date().getFullYear() }}</span>
                </div>
              </div>
            </div>

            <!-- 站點名稱與成績 -->
            <h2 class="text-xl font-black tracking-wide text-[var(--ink-primary)]">
              {{ stationName }}
            </h2>
            <p class="mt-1.5 text-xs font-medium text-[var(--ink-secondary)]">
              {{ me.name }}，你穩穩走到了第 {{ pendingCelebrationStage.index }} 站「{{ pendingCelebrationStage.title }}」
            </p>

            <!-- 數據里程碑橫線 -->
            <div class="my-5 flex items-center justify-center gap-3">
              <span class="h-px flex-1 bg-[var(--border-warm)]" />
              <span class="font-display text-xs font-bold tracking-wider" :style="{ color: stationAccent }">
                {{ pendingCelebrationStage.targetLabel }} 達成
              </span>
              <span class="h-px flex-1 bg-[var(--border-warm)]" />
            </div>

            <!-- 屬於這一站的小犒賞（紙質夾頁感） -->
            <div class="rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-4 py-3.5 text-left">
              <div class="text-[10px] font-bold tracking-widest uppercase text-[var(--ink-muted)]">
                這一站的小犒賞
              </div>
              <div class="mt-1 text-sm font-black text-[var(--ink-primary)] leading-snug">
                {{ pendingCelebrationStage.rewardTitle }}
              </div>
              <div class="mt-1 text-[11px] text-[var(--ink-secondary)]">
                穩穩累積的每一步都算數，記得好好享受屬於這一站的犒賞。
              </div>
            </div>

            <!-- 靜謐雙按鈕 -->
            <div class="mt-6 flex flex-col gap-2">
              <button
                type="button"
                class="w-full rounded-xl py-2.5 text-xs font-black text-white cursor-pointer transition-opacity hover:opacity-90"
                :style="{ backgroundColor: stationAccent }"
                @click="dismissStageCelebration(true)"
              >
                向 {{ partner.name }} 報喜並收下紀念
              </button>
              <button
                type="button"
                class="w-full rounded-xl py-2 text-xs font-bold text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
                @click="dismissStageCelebration(false)"
              >
                收進旅途紀錄
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import confetti from 'canvas-confetti'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { getThemeStation } from '~/config/mapThemes'

const props = withDefaults(
  defineProps<{
    ready?: boolean
  }>(),
  { ready: true }
)

const { me, partner, mapStyle, pendingCelebrationStage, dismissStageCelebration } = useWishcraftStore()

// 等抽屜完全關掉、角色走完步數後停頓 260ms 再跳出慶賀卡＋彩帶，讓抵達感自然連貫
const isVisible = ref(false)
let showTimer: ReturnType<typeof setTimeout> | null = null
let secondBurstTimer: ReturnType<typeof setTimeout> | null = null

function clearTimers() {
  if (showTimer) {
    clearTimeout(showTimer)
    showTimer = null
  }
  if (secondBurstTimer) {
    clearTimeout(secondBurstTimer)
    secondBurstTimer = null
  }
}

function fireArrivalCelebration() {
  if (!import.meta.client) return
  const colors = ['#f6d365', '#d96b43', '#4f8a6e', '#4a8db7', '#f6efe2']
  confetti({
    particleCount: 55,
    angle: 60,
    spread: 62,
    origin: { x: 0.15, y: 0.68 },
    colors
  })
  confetti({
    particleCount: 55,
    angle: 120,
    spread: 62,
    origin: { x: 0.85, y: 0.68 },
    colors
  })
  secondBurstTimer = setTimeout(() => {
    confetti({
      particleCount: 40,
      spread: 75,
      origin: { x: 0.5, y: 0.45 },
      colors
    })
  }, 280)
}

watch(
  [() => props.ready, () => pendingCelebrationStage.value?.index],
  ([isReady, stageIdx]) => {
    clearTimers()
    if (!isReady || !stageIdx) {
      isVisible.value = false
      return
    }
    showTimer = setTimeout(() => {
      isVisible.value = true
      fireArrivalCelebration()
    }, 260)
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  clearTimers()
})

const stationBiome = computed(() => {
  const idx = pendingCelebrationStage.value?.index ?? 1
  return getThemeStation(mapStyle.value, idx)
})

const stationName = computed(() => stationBiome.value.name)
const stationAccent = computed(() => stationBiome.value.accent)
</script>

<style scoped>
@keyframes cardPop {
  0% {
    opacity: 0;
    transform: translateY(22px) scale(0.9);
  }
  70% {
    opacity: 1;
    transform: translateY(-3px) scale(1.015);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes sealStamp {
  0% {
    opacity: 0;
    transform: scale(1.85) rotate(-18deg);
  }
  65% {
    opacity: 1;
    transform: scale(0.94) rotate(-3deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(-4deg);
  }
}

@keyframes ringBurst {
  0% {
    opacity: 0.8;
    transform: scale(0.85);
  }
  100% {
    opacity: 0;
    transform: scale(1.75);
  }
}

.keepsake-card {
  animation: cardPop 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.keepsake-seal {
  animation: sealStamp 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.16s both;
}

.keepsake-ring {
  animation: ringBurst 0.85s ease-out 0.38s both;
}
</style>
