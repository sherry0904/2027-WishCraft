<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-500 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-300 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="pendingCelebrationStage"
        class="fixed inset-0 z-50 flex items-center justify-center bg-[#181512]/65 backdrop-blur-md p-5"
        @click.self="dismissStageCelebration(false)"
      >
        <!-- 日系旅途藏書票 / 燙金印章質感紀念卡（克制、靜謐、不俗氣） -->
        <div
          class="relative w-full max-w-sm rounded-[24px] p-3 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.55)]"
          style="background: var(--bg-paper);"
        >
          <!-- 細緻雙線內框 -->
          <div class="rounded-[18px] border border-[var(--border-strong)] px-6 py-7 text-center relative overflow-hidden">
            <!-- 角落低調定位線裝飾 -->
            <span class="pointer-events-none absolute left-3 top-3 h-3 w-3 border-l border-t border-[var(--amber)]/60" />
            <span class="pointer-events-none absolute right-3 top-3 h-3 w-3 border-r border-t border-[var(--amber)]/60" />
            <span class="pointer-events-none absolute left-3 bottom-3 h-3 w-3 border-l border-b border-[var(--amber)]/60" />
            <span class="pointer-events-none absolute right-3 bottom-3 h-3 w-3 border-r border-b border-[var(--amber)]/60" />

            <!-- 頂部低調期數與日期 -->
            <div class="font-display text-[10px] tracking-[0.26em] uppercase text-[var(--ink-muted)]">
              WISHCRAFT 2027 · ARRIVAL SEAL
            </div>

            <!-- 緩慢壓印的站點圓印章 -->
            <div class="my-5 flex justify-center">
              <div
                class="keepsake-seal flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-dashed"
                :style="{
                  borderColor: stationAccent,
                  color: stationAccent,
                  backgroundColor: `${stationAccent}12`
                }"
              >
                <span class="font-display text-[10px] font-bold tracking-[0.2em]">STAGE 0{{ pendingCelebrationStage.index }}</span>
                <span class="mt-0.5 text-base font-black tracking-wide">已抵達</span>
                <span class="mt-0.5 font-display text-[9px] opacity-80">{{ pendingCelebrationStage.unlockedAt || '2027' }}</span>
              </div>
            </div>

            <!-- 站點名稱與成績 -->
            <h2 class="text-xl font-black tracking-wide text-[var(--ink-primary)]">
              {{ stationName }}
            </h2>
            <p class="mt-1.5 text-xs font-medium text-[var(--ink-secondary)]">
              {{ me.name }}，你穩穩走到了第 {{ pendingCelebrationStage.index }} 階段「{{ pendingCelebrationStage.title }}」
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
                THIS STAGE'S REWARD
              </div>
              <div class="mt-1 text-sm font-black text-[var(--ink-primary)] leading-snug">
                {{ pendingCelebrationStage.rewardTitle }}
              </div>
              <div class="mt-1 text-[11px] text-[var(--ink-secondary)]">
                這段時間沒有委屈自己也走到這裡了，記得好好兌現這份犒賞。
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
import { computed } from 'vue'
import { BIOME_STATIONS, useWishcraftStore } from '~/composables/useWishcraftStore'

const { me, partner, pendingCelebrationStage, dismissStageCelebration } = useWishcraftStore()

const stationBiome = computed(() => {
  if (!pendingCelebrationStage.value) return BIOME_STATIONS[1]
  return BIOME_STATIONS[pendingCelebrationStage.value.index] || BIOME_STATIONS[1]
})

const stationName = computed(() => stationBiome.value.name)
const stationAccent = computed(() => stationBiome.value.accent)
</script>

<style scoped>
@keyframes sealPress {
  0% {
    opacity: 0;
    transform: scale(1.18) rotate(-8deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(-4deg);
  }
}

.keepsake-seal {
  animation: sealPress 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
</style>
