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
          stroke="rgba(255, 248, 232, 0.82)"
          stroke-width="0.65"
          stroke-dasharray="1.3 1.3"
          stroke-linecap="round"
        />

        <path
          v-if="maxProgress > 0.5"
          :d="ROUTE_SVG_PATH"
          fill="none"
          stroke="url(#goldenWalkedFull)"
          stroke-width="1.35"
          stroke-linecap="round"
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

      <!-- 旅伴角色立牌（僅 ready 狀態且旅伴已加入時顯示在地圖上） -->
      <button
        v-if="appScreen === 'ready' && !isWaitingForPartner"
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
            {{ partner.name }} · {{ Math.round(displayPartnerProgress) }}%
          </div>
          <div class="map-pin-3d h-12 w-12 overflow-hidden rounded-full border-[3px] border-white bg-[#fcf8ee]">
            <img :src="partner.avatarImage" :alt="partner.name" class="h-full w-full object-cover" />
          </div>
          <div class="mt-0.5 h-2 w-7 rounded-full bg-black/40 blur-[2px]" />
        </div>
      </button>

      <!-- 我的角色立牌（僅 ready 狀態顯示，平滑慢走沿路前進） -->
      <button
        v-if="appScreen === 'ready'"
        type="button"
        class="absolute z-25 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
        :style="{ left: `${meCoord.left}%`, top: `${meCoord.top}%` }"
        @click="$emit('openPassport')"
      >
        <div class="relative flex flex-col items-center">
          <!-- 絕對定位的前進提示（消失時絕不改變元素高度，零抖動） -->
          <Transition
            enter-active-class="transition duration-300 ease-out"
            enter-from-class="opacity-0 translate-y-1"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition duration-500 ease-in"
            leave-from-class="opacity-100 translate-y-0"
            leave-to-class="opacity-0 -translate-y-2"
          >
            <div
              v-if="walkDelta > 0"
              class="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full bg-[#f6d365] px-2.5 py-0.5 font-display text-[10px] font-black text-[#2b2112] shadow-md whitespace-nowrap"
            >
              +{{ walkDelta }}%
            </div>
          </Transition>

          <div class="animate-float-slow flex flex-col items-center">
            <div
              class="mb-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-md whitespace-nowrap border border-white/60"
              :style="{ backgroundColor: me.color }"
            >
              {{ me.name }} · {{ Math.round(displayMeProgress) }}%
            </div>
            <div class="relative">
              <span
                v-if="isWalking"
                class="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#f6d365]/80 animate-pulse"
              />
              <div class="map-pin-3d h-14 w-14 overflow-hidden rounded-full border-[3.5px] border-white bg-[#fcf8ee]">
                <img :src="me.avatarImage" :alt="me.name" class="h-full w-full object-cover" />
              </div>
            </div>
            <div class="mt-0.5 h-2.5 w-8 rounded-full bg-black/45 blur-[2px]" />
          </div>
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

          <div v-if="!isWaitingForPartner" class="rounded-2xl bg-[var(--bg-paper-soft)] p-3.5 border border-[var(--border-warm)]">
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
          v-if="!isWaitingForPartner"
          type="button"
          class="btn-tactile mt-4 w-full rounded-2xl bg-[var(--terracotta)] py-3 text-xs font-bold text-white cursor-pointer"
          @click="selectedStation = null; $emit('openCheer')"
        >
          從【{{ selectedStation.name }}】寄明信片給 {{ partner.name }}
        </button>
        <div
          v-else
          class="mt-4 rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3.5 py-2.5 text-center text-[11px] font-bold text-[var(--ink-secondary)]"
        >
          旅伴尚未加入，點右上角「等待旅伴加入」複製邀請連結給對方吧
        </div>
      </div>
    </GameBottomSheet>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { BIOME_STATIONS, useWishcraftStore } from '~/composables/useWishcraftStore'
import { useSupabaseSync } from '~/composables/useSupabaseSync'
import type { BiomeStation, TravelerProfile } from '~/types/wishcraft'

const props = defineProps<{
  sheetOpen?: boolean
}>()

defineEmits<{
  (e: 'openCheer'): void
  (e: 'openPartner'): void
  (e: 'openPassport'): void
}>()

const { appScreen, me, partner, theme, mapStyle, hasCompletedOnboarding, toggleStageManual } = useWishcraftStore()
const { authUser, partnerUserId } = useSupabaseSync()
const isWaitingForPartner = computed(() => Boolean(authUser.value && !partnerUserId.value))

const selectedStation = ref<BiomeStation | null>(null)

// 關閉抽屜後才沿路播放角色推進動畫（切換視角時直接定位，絕不誤觸動畫）
const displayMeProgress = ref(me.value.mapProgress)
const displayPartnerProgress = ref(partner.value.mapProgress)
const isWalking = ref(false)
const walkDelta = ref(0)
let walkRaf = 0
let deltaTimer: ReturnType<typeof setTimeout> | null = null
let lastPlayerId = me.value.id

function cancelWalkAnimation() {
  if (walkRaf) {
    cancelAnimationFrame(walkRaf)
    walkRaf = 0
  }
  isWalking.value = false
  walkDelta.value = 0
}

function animateProgressTo(targetVal: number) {
  const startVal = displayMeProgress.value
  const diff = targetVal - startVal
  if (Math.abs(diff) < 0.2) {
    displayMeProgress.value = targetVal
    return
  }

  if (diff > 0) {
    walkDelta.value = Math.max(1, Math.round(diff))
    if (deltaTimer) clearTimeout(deltaTimer)
    deltaTimer = setTimeout(() => {
      walkDelta.value = 0
    }, 2400)
  }

  isWalking.value = true
  // 溫柔不急躁的平滑漫步速度（1.5s ~ 2.2s ease-in-out）
  const duration = Math.min(2200, Math.max(1450, Math.abs(diff) * 160))
  const startTime = performance.now()

  if (walkRaf) cancelAnimationFrame(walkRaf)
  const step = (now: number) => {
    const t = Math.min(1, (now - startTime) / duration)
    // Smooth sine ease-in-out：起步輕柔、收尾完全不頓挫
    const eased = -(Math.cos(Math.PI * t) - 1) / 2
    displayMeProgress.value = startVal + diff * eased
    if (t < 1) {
      walkRaf = requestAnimationFrame(step)
    } else {
      displayMeProgress.value = targetVal
      isWalking.value = false
    }
  }
  walkRaf = requestAnimationFrame(step)
}

// 初次設定剛完成時直接靜態定位在起點，不播放倒退動畫
watch(hasCompletedOnboarding, (done, wasDone) => {
  if (done && !wasDone) {
    cancelWalkAnimation()
    displayMeProgress.value = me.value.mapProgress
    displayPartnerProgress.value = partner.value.mapProgress
  }
})

// 合併監聽：同一位角色不論前進或倒退都平滑沿路移動；僅切換視角時立即靜態定位
watch(
  [() => me.value.id, () => me.value.mapProgress],
  ([newId, newProg]) => {
    if (newId !== lastPlayerId) {
      lastPlayerId = newId
      cancelWalkAnimation()
      displayMeProgress.value = newProg
      displayPartnerProgress.value = partner.value.mapProgress
      return
    }
    if (!props.sheetOpen) {
      animateProgressTo(newProg)
    }
  }
)

watch(
  () => props.sheetOpen,
  (isOpen, wasOpen) => {
    if (wasOpen && !isOpen) {
      setTimeout(() => {
        animateProgressTo(me.value.mapProgress)
        displayPartnerProgress.value = partner.value.mapProgress
      }, 240)
    }
  }
)

watch(
  () => partner.value.mapProgress,
  val => {
    if (!props.sheetOpen) displayPartnerProgress.value = val
  }
)

const MAP_PINS = computed(() =>
  mapStyle.value === 'fresh'
    ? [
        { index: 0, left: 23, top: 74, accent: '#4f8a6e' },
        { index: 1, left: 77, top: 68, accent: '#5b9a72' },
        { index: 2, left: 21, top: 53, accent: '#4a8db7' },
        { index: 3, left: 79, top: 41, accent: '#d96b43' },
        { index: 4, left: 25, top: 30, accent: '#e59a24' },
        { index: 5, left: 64, top: 20, accent: '#8d6cab' }
      ]
    : [
        { index: 0, left: 23, top: 74, accent: '#4f8a6e' },
        { index: 1, left: 72, top: 68, accent: '#5b9a72' },
        { index: 2, left: 22, top: 53, accent: '#4a8db7' },
        { index: 3, left: 79, top: 41, accent: '#d96b43' },
        { index: 4, left: 23, top: 31, accent: '#e59a24' },
        { index: 5, left: 58, top: 21, accent: '#8d6cab' }
      ]
)

// 沿實繪米黃色道路精準取樣 16 個彎道節點，讓白虛線、金線與頭像都精準踩在畫中道路正中央
const TRAIL_WAYPOINTS = computed(() =>
  mapStyle.value === 'fresh'
    ? [
        { left: 62, top: 86 }, // 0% 帳篷前小徑起點
        { left: 70, top: 81 }, // 右下花叢彎
        { left: 64, top: 76 }, // 路牌上方折向左
        { left: 42, top: 71 }, // 下方左彎
        { left: 39, top: 66 }, // 橋前入口
        { left: 43, top: 63 }, // 跨過小木橋
        { left: 64, top: 58 }, // 溪畔右側大彎
        { left: 63, top: 53 }, // 溪畔上方折向左
        { left: 47, top: 49 }, // 往木屋上坡
        { left: 36, top: 46 }, // 第 2 站木屋上方左彎
        { left: 49, top: 41 }, // 往溫泉方向
        { left: 60, top: 37 }, // 第 3 站溫泉旁右彎
        { left: 50, top: 32 }, // 往觀星台折向左
        { left: 39, top: 29 }, // 第 4 站觀星台旁左彎
        { left: 49, top: 24 }, // 往雪地階梯
        { left: 56, top: 18 }  // 100% 雪頂終點
      ]
    : [
        { left: 43, top: 81 },
        { left: 62, top: 75 },
        { left: 64, top: 68 },
        { left: 45, top: 60 },
        { left: 37, top: 53 },
        { left: 57, top: 47 },
        { left: 67, top: 41 },
        { left: 45, top: 36 },
        { left: 37, top: 31 },
        { left: 52, top: 25 },
        { left: 57, top: 19 }
      ]
)

// 以 Catmull-Rom 轉三次貝茲平滑貼合 TRAIL_WAYPOINTS，避免 S 彎反折
const ROUTE_SVG_PATH = computed(() => {
  const pts = TRAIL_WAYPOINTS.value
  if (pts.length < 2) return ''
  let d = `M ${pts[0].left} ${pts[0].top}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]
    const cp1x = p1.left + (p2.left - p0.left) / 6
    const cp1y = p1.top + (p2.top - p0.top) / 6
    const cp2x = p2.left - (p3.left - p1.left) / 6
    const cp2y = p2.top - (p3.top - p1.top) / 6
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.left} ${p2.top}`
  }
  return d
})

const maxProgress = computed(() =>
  isWaitingForPartner.value
    ? displayMeProgress.value
    : Math.max(displayMeProgress.value, displayPartnerProgress.value)
)

function interpolateOnTrail(progress: number, lateralShift: number, verticalShift = 0): { left: number; top: number } {
  const waypoints = TRAIL_WAYPOINTS.value
  const clamped = Math.max(0, Math.min(100, progress))
  const scaled = (clamped / 100) * (waypoints.length - 1)
  const idx = Math.min(waypoints.length - 2, Math.floor(scaled))
  const t = scaled - idx
  const p0 = waypoints[idx]
  const p1 = waypoints[idx + 1]
  return {
    left: Math.max(14, Math.min(86, p0.left + (p1.left - p0.left) * t + lateralShift)),
    top: Math.max(15, Math.min(88, p0.top + (p1.top - p0.top) * t + verticalShift))
  }
}

const isTravelersClose = computed(
  () => !isWaitingForPartner.value && Math.abs(displayMeProgress.value - displayPartnerProgress.value) < 12
)

const meCoord = computed(() =>
  interpolateOnTrail(
    displayMeProgress.value,
    isWaitingForPartner.value ? 0 : isTravelersClose.value ? -8.5 : -3.5,
    isTravelersClose.value ? 2.4 : 0
  )
)
const partnerCoord = computed(() =>
  interpolateOnTrail(
    displayPartnerProgress.value,
    isTravelersClose.value ? 8.5 : 4,
    isTravelersClose.value ? -2.4 : 0
  )
)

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
