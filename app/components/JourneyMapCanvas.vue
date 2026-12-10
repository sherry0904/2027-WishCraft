<template>
  <div class="relative w-full h-[100dvh] overflow-y-auto no-scrollbar bg-[#1c2334]">
    <!-- 100% 滿版沉浸手繪地圖世界（無邊框、無圓角盒子、滿版直出） -->
    <div
      class="relative mx-auto w-full max-w-[540px] min-h-[100dvh]"
      style="aspect-ratio: 9 / 16;"
    >
      <!-- 實繪冒險地圖插畫（預設明亮現代 3D 微縮風，可切換經典繪本風） -->
      <img
        :src="mapStyle === 'fresh' ? '/images/journey-map-fresh.jpg' : '/images/journey-map.jpg'"
        alt="2027 雙人旅途冒險地圖"
        class="absolute inset-0 h-full w-full object-cover select-none transition-all duration-700"
        :style="{
          filter:
            theme === 'night'
              ? 'brightness(0.62) contrast(1.08) saturate(1.12) hue-rotate(-10deg)'
              : 'brightness(1.01) saturate(1.03)'
        }"
      />

      <!-- 頂部與底部極輕柔漸層暗角，讓浮動 HUD 清晰易讀 -->
      <div
        class="pointer-events-none absolute inset-x-0 top-0 z-10 h-32"
        style="background: linear-gradient(180deg, rgba(16, 18, 24, 0.56) 0%, rgba(16, 18, 24, 0) 100%);"
      />
      <div
        class="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32"
        style="background: linear-gradient(0deg, rgba(16, 18, 24, 0.52) 0%, rgba(16, 18, 24, 0) 100%);"
      />

      <!-- 夜間星空營火光暈 -->
      <div
        v-if="theme === 'night'"
        class="pointer-events-none absolute inset-0 z-10 transition-opacity duration-700"
        style="background: radial-gradient(circle at 23% 28%, rgba(255, 174, 66, 0.4) 0%, transparent 28%), radial-gradient(circle at 79% 39%, rgba(255, 200, 110, 0.24) 0%, transparent 24%);"
      />

      <!-- 輕量 Canvas 2D 環境氛圍粒子（白天微風光點／夜晚營火火星） -->
      <AmbientParticles :theme="theme" />

      <!-- 清晰發光石板路線疊層 -->
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        class="pointer-events-none absolute inset-0 z-10 h-full w-full"
      >
        <defs>
          <linearGradient id="goldenWalkedFull" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stop-color="#f6d365" />
            <stop offset="100%" stop-color="#f08a62" />
          </linearGradient>
        </defs>

        <path
          :d="ROUTE_SVG_PATH"
          fill="none"
          stroke="rgba(255, 248, 232, 0.85)"
          stroke-width="1.4"
          stroke-dasharray="2.2 2.2"
          stroke-linecap="round"
          vector-effect="non-scaling-stroke"
        />

        <path
          :d="ROUTE_SVG_PATH"
          fill="none"
          stroke="url(#goldenWalkedFull)"
          stroke-width="3.6"
          stroke-linecap="round"
          vector-effect="non-scaling-stroke"
          pathLength="100"
          stroke-dasharray="100"
          :stroke-dashoffset="100 - maxProgress"
          opacity="0.92"
          style="transition: stroke-dashoffset 0.8s cubic-bezier(0.22, 1, 0.36, 1)"
        />
      </svg>

      <!-- 6 個極簡數字站點木牌（含階段目標短字，點擊看雙方詳情） -->
      <button
        v-for="pin in MAP_PINS"
        :key="pin.index"
        type="button"
        class="group absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
        :style="{ left: `${pin.left}%`, top: `${pin.top}%` }"
        :aria-label="BIOME_STATIONS[pin.index].name"
        @click="selectedStation = BIOME_STATIONS[pin.index]"
      >
        <div class="relative flex flex-col items-center transition-transform duration-200 group-hover:scale-115 active:scale-95">
          <span
            v-if="selectedStation?.index === pin.index"
            class="absolute -inset-1.5 rounded-full border-2 border-[#f6d365] animate-ping opacity-60"
          />
          <div
            class="map-pin-3d flex h-8 w-8 items-center justify-center rounded-full border-2 font-display text-xs font-bold transition-colors"
            :class="
              isStationUnlockedByMe(pin.index)
                ? 'bg-[#4f8a6e] text-[#fcf9f2] border-[#fdf3dc]'
                : 'bg-[#fcf8ee]/95 text-[#3b2e20] border-[#8b6f4e]'
            "
          >
            {{ pin.index === 0 ? '起' : pin.index }}
          </div>

          <div
            v-if="pin.index > 0"
            class="mt-1 rounded-full px-2 py-0.5 text-[9.5px] font-bold whitespace-nowrap shadow-md border border-white/50 backdrop-blur-sm"
            :class="
              isStationUnlockedByMe(pin.index)
                ? 'bg-[#4f8a6e] text-white'
                : 'bg-[#1a1d26]/78 text-[#f8f3e8]'
            "
          >
            {{ getMyStageCompactLabel(pin.index) }}
          </div>
        </div>
      </button>

      <!-- 旅伴角色立牌 -->
      <button
        type="button"
        class="absolute z-25 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none transition-all duration-700"
        :style="{ left: `${partnerCoord.left}%`, top: `${partnerCoord.top}%` }"
        @click="$emit('openPartner')"
      >
        <div class="animate-float-delayed flex flex-col items-center">
          <div
            class="mb-1 rounded-full px-2 py-0.5 text-[9.5px] font-bold text-white shadow-md whitespace-nowrap border border-white/50"
            :style="{ backgroundColor: partner.color }"
          >
            {{ partner.name }} · {{ partner.mapProgress }}%
          </div>
          <div class="map-pin-3d h-12 w-12 overflow-hidden rounded-full border-[3px] border-white bg-[#fcf8ee]">
            <img :src="partner.avatarImage" :alt="partner.name" class="h-full w-full object-cover" />
          </div>
          <div class="mt-0.5 h-2 w-7 rounded-full bg-black/40 blur-[2px]" />
        </div>
      </button>

      <!-- 我的角色立牌 -->
      <button
        type="button"
        class="absolute z-25 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none transition-all duration-700"
        :style="{ left: `${meCoord.left}%`, top: `${meCoord.top}%` }"
        @click="$emit('openPassport')"
      >
        <div class="animate-float-slow flex flex-col items-center">
          <div
            class="mb-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-md whitespace-nowrap border border-white/60"
            :style="{ backgroundColor: me.color }"
          >
            {{ me.name }} · {{ me.mapProgress }}%
          </div>
          <div class="map-pin-3d h-14 w-14 overflow-hidden rounded-full border-[3.5px] border-white bg-[#fcf8ee]">
            <img :src="me.avatarImage" :alt="me.name" class="h-full w-full object-cover" />
          </div>
          <div class="mt-0.5 h-2.5 w-8 rounded-full bg-black/45 blur-[2px]" />
        </div>
      </button>
    </div>

    <!-- 點擊站點展開的底部抽屜 -->
    <GameBottomSheet
      :open="Boolean(selectedStation)"
      :title="selectedStation ? `${selectedStation.index === 0 ? '起點' : '第 ' + selectedStation.index + ' 站'} · ${selectedStation.name}` : ''"
      :subtitle="selectedStation?.subtitle"
      @close="selectedStation = null"
    >
      <div v-if="selectedStation">
        <div v-if="selectedStation.index === 0" class="rounded-2xl bg-[var(--bg-paper-soft)] p-4 text-xs text-[var(--ink-secondary)] leading-relaxed">
          這是 2027 雙人旅途的起點。每天輕鬆打卡就會沿著金光小徑往前推進；點擊站點 1～5 可查看雙方每一關的階段目標與犒賞。
        </div>

        <div v-else class="space-y-3">
          <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-3.5 border border-[var(--border-warm)]">
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <div class="flex items-center gap-2">
                <img :src="me.avatarImage" :alt="me.name" class="h-6 w-6 rounded-full object-cover" />
                <span class="text-xs font-bold" :style="{ color: me.color }">{{ me.name }}（我）</span>
              </div>
              <button
                type="button"
                class="rounded-full px-2.5 py-0.5 text-[10px] font-bold cursor-pointer border"
                :class="
                  getStage(me, selectedStation.index)?.unlocked
                    ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                    : 'bg-[var(--bg-paper)] text-[var(--ink-secondary)] border-[var(--border-strong)]'
                "
                @click="toggleStageManual(me.id, selectedStation.index)"
              >
                {{ getStage(me, selectedStation.index)?.unlocked ? '已達成' : '手動插旗' }}
              </button>
            </div>
            <div class="text-sm font-black text-[var(--ink-primary)]">
              {{ getStage(me, selectedStation.index)?.title }} · {{ getStage(me, selectedStation.index)?.targetLabel }}
            </div>
            <div class="mt-1 text-xs text-[var(--ink-secondary)]">
              階段犒賞：{{ getStage(me, selectedStation.index)?.rewardTitle }}
            </div>
          </div>

          <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-3.5 border border-[var(--border-warm)]">
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <div class="flex items-center gap-2">
                <img :src="partner.avatarImage" :alt="partner.name" class="h-6 w-6 rounded-full object-cover" />
                <span class="text-xs font-bold" :style="{ color: partner.color }">{{ partner.name }}</span>
              </div>
              <span
                class="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                :class="
                  getStage(partner, selectedStation.index)?.unlocked
                    ? 'bg-[var(--sage-soft)] text-[var(--sage)]'
                    : 'bg-[var(--bg-paper)] text-[var(--ink-muted)]'
                "
              >
                {{ getStage(partner, selectedStation.index)?.unlocked ? '已達成' : '前往中' }}
              </span>
            </div>
            <div class="text-sm font-black text-[var(--ink-primary)]">
              {{ getStage(partner, selectedStation.index)?.title }} · {{ getStage(partner, selectedStation.index)?.targetLabel }}
            </div>
            <div class="mt-1 text-xs text-[var(--ink-secondary)]">
              階段犒賞：{{ getStage(partner, selectedStation.index)?.rewardTitle }}
            </div>
          </div>
        </div>

        <button
          type="button"
          class="btn-tactile mt-4 w-full rounded-2xl bg-[var(--terracotta)] py-3 text-xs font-bold text-white cursor-pointer"
          @click="selectedStation = null; $emit('openCheer')"
        >
          從【{{ selectedStation.name }}】寄明信片給 {{ partner.name }}
        </button>
      </div>
    </GameBottomSheet>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { BIOME_STATIONS, useWishcraftStore } from '~/composables/useWishcraftStore'
import type { BiomeStation, TravelerProfile } from '~/types/wishcraft'

defineEmits<{
  (e: 'openCheer'): void
  (e: 'openPartner'): void
  (e: 'openPassport'): void
}>()

const { me, partner, theme, mapStyle, toggleStageManual } = useWishcraftStore()

const selectedStation = ref<BiomeStation | null>(null)

const MAP_PINS = computed(() =>
  mapStyle.value === 'fresh'
    ? [
        { index: 0, left: 26, top: 83, accent: '#4f8a6e' },
        { index: 1, left: 77, top: 79, accent: '#5b9a72' },
        { index: 2, left: 23, top: 56, accent: '#4a8db7' },
        { index: 3, left: 78, top: 43, accent: '#d96b43' },
        { index: 4, left: 26, top: 32, accent: '#e59a24' },
        { index: 5, left: 62, top: 15, accent: '#8d6cab' }
      ]
    : [
        { index: 0, left: 24, top: 86, accent: '#4f8a6e' },
        { index: 1, left: 70, top: 79, accent: '#5b9a72' },
        { index: 2, left: 22, top: 55, accent: '#4a8db7' },
        { index: 3, left: 79, top: 39, accent: '#d96b43' },
        { index: 4, left: 23, top: 28, accent: '#e59a24' },
        { index: 5, left: 56, top: 14, accent: '#8d6cab' }
      ]
)

const TRAIL_WAYPOINTS = computed(() =>
  mapStyle.value === 'fresh'
    ? [
        { left: 38, top: 94 },
        { left: 68, top: 83 },
        { left: 41, top: 70 },
        { left: 67, top: 58 },
        { left: 37, top: 45 },
        { left: 59, top: 34 },
        { left: 42, top: 24 },
        { left: 62, top: 15 }
      ]
    : [
        { left: 45, top: 92 },
        { left: 73, top: 80 },
        { left: 45, top: 70 },
        { left: 53, top: 59 },
        { left: 82, top: 50 },
        { left: 58, top: 42 },
        { left: 32, top: 35 },
        { left: 54, top: 22 },
        { left: 56, top: 14 }
      ]
)

const ROUTE_SVG_PATH = computed(() =>
  mapStyle.value === 'fresh'
    ? 'M 38 94 Q 68 89 68 83 Q 65 76 41 70 Q 38 64 67 58 Q 68 52 37 45 Q 37 40 59 34 Q 58 29 42 24 Q 48 19 62 15'
    : 'M 45 92 Q 70 86 73 80 Q 60 74 45 70 Q 44 64 53 59 Q 76 55 82 50 Q 70 46 58 42 Q 44 39 32 35 Q 45 27 54 22 Q 57 18 56 14'
)

const maxProgress = computed(() => Math.max(me.value.mapProgress, partner.value.mapProgress))

function interpolateOnTrail(progress: number, lateralShift: number): { left: number; top: number } {
  const waypoints = TRAIL_WAYPOINTS.value
  const clamped = Math.max(0, Math.min(100, progress))
  const scaled = (clamped / 100) * (waypoints.length - 1)
  const idx = Math.min(waypoints.length - 2, Math.floor(scaled))
  const t = scaled - idx
  const p0 = waypoints[idx]
  const p1 = waypoints[idx + 1]
  return {
    left: Math.max(15, Math.min(85, p0.left + (p1.left - p0.left) * t + lateralShift)),
    top: Math.max(15, Math.min(90, p0.top + (p1.top - p0.top) * t))
  }
}

const meCoord = computed(() => interpolateOnTrail(me.value.mapProgress, -6))
const partnerCoord = computed(() => interpolateOnTrail(partner.value.mapProgress, 7))

function getStage(traveler: TravelerProfile, stageIndex: number) {
  return traveler.stages.find(s => s.index === stageIndex)
}

function isStationUnlockedByMe(stationIndex: number) {
  if (stationIndex === 0) return true
  return Boolean(getStage(me.value, stationIndex)?.unlocked)
}

function getMyStageCompactLabel(stationIndex: number) {
  const st = getStage(me.value, stationIndex)
  if (!st) return ''
  const raw = st.targetLabel || st.title
  return raw.length > 8 ? `${raw.slice(0, 7)}…` : raw
}
</script>
