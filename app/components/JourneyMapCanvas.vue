<template>
  <div class="relative w-full h-[100dvh] overflow-hidden bg-[#1c2334] flex items-center justify-center">
    <!-- 外層滿版視窗（桌機限寬 540px、手機 100% 滿版無黑邊） -->
    <div class="relative mx-auto w-full max-w-[540px] h-[100dvh] overflow-hidden flex items-center justify-center">
      <!-- 永遠鎖定精準 9:16 的地圖舞台：底圖、站點與小人共用 1:1 座標，任何細長手機都絕不飄出道路 -->
      <div
        class="relative shrink-0"
        style="
          width: max(100%, calc(100dvh * 9 / 16));
          aspect-ratio: 9 / 16;
        "
      >
      <!-- 實繪冒險地圖插畫（由 mapThemes.ts 驅動，與 9:16 舞台 1:1 密合零裁切位移） -->
      <img
        :src="activeTheme.image"
        alt="2027 雙人旅途冒險地圖"
        class="absolute inset-0 h-full w-full select-none transition-all duration-700"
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

      <!-- 夜間星空地標光暈（由 mapThemes.ts 各主題獨立設定座標與色溫） -->
      <div
        v-if="theme === 'night' && nightGlowBackground"
        class="pointer-events-none absolute inset-0 z-10 transition-opacity duration-700"
        :style="{ background: nightGlowBackground }"
      />

      <!-- 輕量 Canvas 2D 環境氛圍粒子（白天微風光點／夜晚營火火星） -->
      <AmbientParticles :theme="theme" />

      <!-- 6 個一體成型雙色立體站點小徽章（點擊看雙方詳情，不挑風景主題且大幅節省空間） -->
      <button
        v-for="pin in MAP_PINS"
        :key="pin.index"
        type="button"
        class="group absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
        :style="{ left: `${pin.left}%`, top: `${pin.top}%` }"
        :aria-label="pin.name"
        @click="selectedStation = pin"
      >
        <div class="relative flex flex-col items-center transition-transform duration-200 group-hover:scale-110 active:scale-95">
          <!-- 通用站點特效積木（解鎖後常駐微動態，剛抵達時綻放慶祝） -->
          <MapStationEffect
            v-if="pin.effect"
            :effect="pin.effect"
            :unlocked="isStationUnlockedByMe(pin.index)"
            :bursting="burstingStageIndex === pin.index"
            :offset="pin.effectOffset"
          />
          <span
            v-if="selectedStation?.index === pin.index"
            class="absolute -inset-1 rounded-full border-2 border-[#f6d365] animate-ping opacity-60"
          />

          <!-- 起點：溫潤森綠圓章 -->
          <div
            v-if="pin.index === 0"
            class="map-pin-3d flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#fdf3dc] bg-[#4f8a6e] font-display text-[11px] font-black text-[#fcf9f2]"
          >
            起
          </div>

          <!-- 階段 1~5：一體成型雙色立體小徽章（左編號圓章＋右目標條件） -->
          <div
            v-else
            class="map-pin-3d inline-flex items-center gap-1.5 rounded-full p-[3px] pr-2.5 border backdrop-blur-sm transition-colors whitespace-nowrap"
            :class="
              isStationUnlockedByMe(pin.index)
                ? 'bg-[#4f8a6e]/95 border-[#f6d365]/85 text-[#fcf9f2]'
                : 'bg-[#fcf8ee]/94 border-[#9c8263]/65 text-[#3b2e20]'
            "
          >
            <span
              class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-black"
              :class="
                isStationUnlockedByMe(pin.index)
                  ? 'bg-[#f6d365] text-[#2b2112]'
                  : 'bg-[#3b2e20] text-[#fcf8ee]'
              "
            >
              {{ pin.index }}
            </span>
            <span class="text-[10px] font-bold leading-none tracking-tight">
              {{ getMyStageCompactLabel(pin.index) }}
            </span>
          </div>
        </div>
      </button>

      <!-- 走路留下的淡金小腳印尾跡 -->
      <div
        v-for="dot in walkTrailDots"
        :key="dot.id"
        class="walk-trail-dot pointer-events-none absolute z-22 -translate-x-1/2 -translate-y-1/2"
        :style="{ left: `${dot.left}%`, top: `${dot.top}%` }"
        aria-hidden="true"
      />

      <!-- 雙人並肩同行愛心彩蛋（距離接近時在兩人中點浮現） -->
      <Transition
        enter-active-class="transition duration-500 ease-out"
        enter-from-class="opacity-0 scale-50"
        enter-to-class="opacity-100 scale-100"
        leave-active-class="transition duration-400 ease-in"
        leave-from-class="opacity-100 scale-100"
        leave-to-class="opacity-0 scale-50"
      >
        <div
          v-if="appScreen === 'ready' && !isWaitingForPartner && isTravelersClose"
          class="pointer-events-none absolute z-26 -translate-x-1/2 -translate-y-1/2"
          :style="{ left: `${closeMidpoint.left}%`, top: `${closeMidpoint.top}%` }"
          aria-hidden="true"
        >
          <span class="companion-heart inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#fff8eb]/90 text-[10px] text-[#d96b43] shadow-sm border border-[#f6d365]/75">
            ♥
          </span>
        </div>
      </Transition>

      <!-- 旅伴角色立牌（以腳底對齊米黃色小徑正中央，自動隨彎道轉向） -->
      <button
        v-if="appScreen === 'ready' && !isWaitingForPartner"
        type="button"
        class="absolute z-25 -translate-x-1/2 -translate-y-full cursor-pointer focus:outline-none transition-all duration-700"
        :style="{ left: `${partnerCoord.left}%`, top: `${partnerCoord.top}%` }"
        @click="$emit('openPartner')"
      >
        <div
          class="flex flex-col items-center origin-bottom"
          :class="partnerCharacter.spriteImage ? 'animate-clay-idle' : 'animate-float-delayed'"
        >
          <div
            class="mb-0.5 rounded-full px-2 py-0.5 text-[9.5px] font-bold text-white shadow-md whitespace-nowrap border border-white/50"
            :style="{ backgroundColor: partner.color }"
          >
            {{ formatTravelerBubbleText(partner) }}
          </div>
          <img
            v-if="partnerCharacter.spriteImage"
            :src="partnerCharacter.spriteImage"
            :alt="partner.name"
            class="h-16 w-auto object-contain select-none drop-shadow-[0_5px_6px_rgba(20,18,14,0.42)] transition-transform duration-300"
            :class="partnerFacingLeft ? '-scale-x-100' : ''"
          />
          <div v-else class="map-pin-3d h-12 w-12 overflow-hidden rounded-full border-[3px] border-white bg-[#fcf8ee]">
            <img :src="partner.avatarImage" :alt="partner.name" class="h-full w-full object-cover" />
          </div>
          <div class="-mt-1 h-2 w-8 rounded-full bg-black/38 blur-[2.5px]" />
        </div>
      </button>

      <!-- 我的角色立牌（以腳底對齊道路，走路時自動轉向＋腳底樞軸邁步） -->
      <button
        v-if="appScreen === 'ready'"
        type="button"
        class="absolute z-25 -translate-x-1/2 -translate-y-full cursor-pointer focus:outline-none"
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

          <!-- 到達新階段時：小旅人頭頂冒出慶祝彩星與歡呼氣泡 -->
          <Transition
            enter-active-class="transition duration-300 ease-out"
            enter-from-class="opacity-0 scale-50 translate-y-2"
            enter-to-class="opacity-100 scale-100 translate-y-0"
            leave-active-class="transition duration-400 ease-in"
            leave-from-class="opacity-100 scale-100"
            leave-to-class="opacity-0 -translate-y-2"
          >
            <div
              v-if="celebratingStageIndex !== null"
              class="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-[#f6d365] px-2.5 py-0.5 text-[10px] font-black text-[#2b2112] shadow-lg whitespace-nowrap border border-white/80"
            >
              <span>✨</span>
              <span>抵達第 {{ celebratingStageIndex }} 站！</span>
              <span>✨</span>
            </div>
          </Transition>

          <!-- 慶祝瞬間：小旅人周圍綻放暖金小星星 -->
          <div
            v-if="celebratingStageIndex !== null"
            class="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <span class="celebrate-spark cs-1">✦</span>
            <span class="celebrate-spark cs-2">★</span>
            <span class="celebrate-spark cs-3">✦</span>
            <span class="celebrate-spark cs-4">✧</span>
          </div>

          <div
            class="flex flex-col items-center origin-bottom"
            :class="
              celebratingStageIndex !== null
                ? 'animate-celebrate-jump'
                : isWalking
                  ? 'animate-walk-stride'
                  : meActiveSprite
                    ? 'animate-clay-idle'
                    : 'animate-float-slow'
            "
          >
            <div
              class="mb-0.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-md whitespace-nowrap border border-white/60 transition-transform duration-300"
              :class="isNearlyOverlapping ? '-translate-y-2.5' : ''"
              :style="{ backgroundColor: me.color }"
            >
              {{ formatTravelerBubbleText(me) }}
            </div>
            <div class="relative">
              <span
                v-if="isWalking && !meActiveSprite"
                class="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#f6d365]/80 animate-pulse"
              />
              <img
                v-if="meActiveSprite"
                :src="meActiveSprite"
                :alt="me.name"
                class="h-20 w-auto object-contain select-none drop-shadow-[0_6px_8px_rgba(20,18,14,0.46)] transition-transform duration-200"
                :class="meFacingLeft ? '-scale-x-100' : ''"
              />
              <div v-else class="map-pin-3d h-14 w-14 overflow-hidden rounded-full border-[3.5px] border-white bg-[#fcf8ee]">
                <img :src="me.avatarImage" :alt="me.name" class="h-full w-full object-cover" />
              </div>
            </div>
            <div
              class="-mt-1 h-2.5 w-10 rounded-full bg-black/42 blur-[2.5px] transition-transform duration-200"
              :class="isWalking ? 'animate-walk-shadow' : ''"
            />
          </div>
        </div>
      </button>
      </div>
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
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { useSupabaseSync } from '~/composables/useSupabaseSync'
import { getMapCharacter } from '~/config/characters'
import {
  getMapTheme,
  interpolateThemePoint,
  isTrailHeadingLeft,
  resolveSideBySideLateralShift,
  type MapStationPinConfig
} from '~/config/mapThemes'
import { formatMetricCompact } from '~/utils/formatMetric'
import type { TravelerProfile } from '~/types/wishcraft'

const props = defineProps<{
  sheetOpen?: boolean
}>()

const emit = defineEmits<{
  (e: 'openCheer'): void
  (e: 'openPartner'): void
  (e: 'openPassport'): void
  (e: 'walkingChange', walking: boolean): void
}>()

const { appScreen, me, partner, theme, mapStyle, hasCompletedOnboarding, toggleStageManual } = useWishcraftStore()
const { authUser, partnerUserId } = useSupabaseSync()
const isWaitingForPartner = computed(() => Boolean(authUser.value && !partnerUserId.value))

const selectedStation = ref<MapStationPinConfig | null>(null)

// 關閉抽屜後才沿路播放角色推進動畫（切換視角時直接定位，絕不誤觸動畫）
const displayMeProgress = ref(me.value.mapProgress)
const displayPartnerProgress = ref(partner.value.mapProgress)
const isWalking = ref(false)
const walkDirection = ref<1 | -1>(1)
const celebratingStageIndex = ref<number | null>(null)
const pendingCelebrateStage = ref<number | null>(null)
watch([isWalking, celebratingStageIndex], ([walking, celebrating]) => {
  emit('walkingChange', walking || celebrating !== null)
})
const walkDelta = ref(0)
const walkFrame = ref<0 | 1>(0)
const walkTrailDots = ref<{ id: number; left: number; top: number }[]>([])
const burstingStageIndex = ref<number | null>(null)
let walkRaf = 0
let walkTrailSeq = 0
let lastTrailAt = 0
let walkFrameTimer: ReturnType<typeof setInterval> | null = null
let deltaTimer: ReturnType<typeof setTimeout> | null = null
let burstTimer: ReturnType<typeof setTimeout> | null = null
let celebrateTimer: ReturnType<typeof setTimeout> | null = null
let lastPlayerId = me.value.id

function startWalkCycle() {
  if (walkFrameTimer) clearInterval(walkFrameTimer)
  walkFrame.value = 1
  walkFrameTimer = setInterval(() => {
    walkFrame.value = walkFrame.value === 0 ? 1 : 0
  }, 210)
}

function stopWalkCycle() {
  if (walkFrameTimer) {
    clearInterval(walkFrameTimer)
    walkFrameTimer = null
  }
  walkFrame.value = 0
}

function emitWalkTrailDot(progress: number) {
  const pt = interpolateThemePoint(activeTheme.value, progress, 0, -0.4)
  const id = ++walkTrailSeq
  walkTrailDots.value = [...walkTrailDots.value.slice(-5), { id, left: pt.left, top: pt.top }]
  setTimeout(() => {
    walkTrailDots.value = walkTrailDots.value.filter(d => d.id !== id)
  }, 1100)
}

function triggerStageBurst(stageIndex: number) {
  burstingStageIndex.value = stageIndex
  if (burstTimer) clearTimeout(burstTimer)
  burstTimer = setTimeout(() => {
    burstingStageIndex.value = null
  }, 3600)
}

function playTravelerCelebration(stageIndex: number) {
  celebratingStageIndex.value = stageIndex
  triggerStageBurst(stageIndex)
  if (celebrateTimer) clearTimeout(celebrateTimer)
  celebrateTimer = setTimeout(() => {
    celebratingStageIndex.value = null
  }, 1500)
}

watch(
  () => me.value.stages.map(s => s.unlocked),
  (next, prev) => {
    if (!prev || prev.length !== next.length) return
    let newestIdx: number | null = null
    for (let i = 0; i < next.length; i++) {
      if (next[i] && !prev[i]) newestIdx = i + 1
    }
    if (newestIdx !== null) {
      if (props.sheetOpen || isWalking.value) {
        // 等抽屜關掉＆小旅人走到站點後再開始歡呼跳躍
        pendingCelebrateStage.value = newestIdx
      } else {
        playTravelerCelebration(newestIdx)
      }
    }
  }
)

function cancelWalkAnimation() {
  if (walkRaf) {
    cancelAnimationFrame(walkRaf)
    walkRaf = 0
  }
  stopWalkCycle()
  isWalking.value = false
  walkDirection.value = 1
  walkDelta.value = 0
  celebratingStageIndex.value = null
  pendingCelebrateStage.value = null
}

function animateProgressTo(targetVal: number) {
  const startVal = displayMeProgress.value
  const diff = targetVal - startVal
  if (Math.abs(diff) < 0.2) {
    displayMeProgress.value = targetVal
    if (pendingCelebrateStage.value !== null) {
      const st = pendingCelebrateStage.value
      pendingCelebrateStage.value = null
      playTravelerCelebration(st)
    }
    return
  }

  walkDirection.value = diff >= 0 ? 1 : -1

  if (diff > 0) {
    walkDelta.value = Math.max(1, Math.round(diff))
    if (deltaTimer) clearTimeout(deltaTimer)
    deltaTimer = setTimeout(() => {
      walkDelta.value = 0
    }, 2400)
  }

  isWalking.value = true
  startWalkCycle()
  lastTrailAt = 0
  // 溫柔不急躁的平滑漫步速度（1.5s ~ 2.2s ease-in-out）
  const duration = Math.min(2200, Math.max(1450, Math.abs(diff) * 160))
  const startTime = performance.now()

  if (walkRaf) cancelAnimationFrame(walkRaf)
  const step = (now: number) => {
    const t = Math.min(1, (now - startTime) / duration)
    // Smooth sine ease-in-out：起步輕柔、收尾完全不頓挫
    const eased = -(Math.cos(Math.PI * t) - 1) / 2
    const nextProgress = startVal + diff * eased
    displayMeProgress.value = nextProgress
    if (now - lastTrailAt >= 240 && t < 0.92) {
      lastTrailAt = now
      emitWalkTrailDot(nextProgress)
    }
    if (t < 1) {
      walkRaf = requestAnimationFrame(step)
    } else {
      displayMeProgress.value = targetVal
      isWalking.value = false
      walkDirection.value = 1
      stopWalkCycle()
      if (pendingCelebrateStage.value !== null) {
        const st = pendingCelebrateStage.value
        pendingCelebrateStage.value = null
        playTravelerCelebration(st)
      }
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

const activeTheme = computed(() => getMapTheme(mapStyle.value))
const MAP_PINS = computed(() => activeTheme.value.stationPins)
const nightGlowBackground = computed(() => {
  const glows = activeTheme.value.nightGlows
  if (!glows?.length) return ''
  return glows.map(g => `radial-gradient(circle at ${g.left}% ${g.top}%, ${g.color} 0%, transparent ${g.radius}%)`).join(', ')
})
const meCharacter = computed(() => getMapCharacter(me.value.mapCharacterId))
const meActiveSprite = computed(() => {
  if (!meCharacter.value.spriteImage) return null
  if (isWalking.value && walkFrame.value === 1 && meCharacter.value.walkSpriteImage) {
    return meCharacter.value.walkSpriteImage
  }
  return meCharacter.value.spriteImage
})
const partnerCharacter = computed(() =>
  getMapCharacter(partner.value.mapCharacterId || (partner.value.id === 'B' ? 'traveler-beanie' : 'traveler-beret'))
)

function interpolateOnTrail(progress: number, lateralShift: number, verticalShift = 0): { left: number; top: number } {
  return interpolateThemePoint(activeTheme.value, progress, lateralShift, verticalShift)
}

const isTravelersClose = computed(
  () => !isWaitingForPartner.value && Math.abs(displayMeProgress.value - displayPartnerProgress.value) < 6
)

const isNearlyOverlapping = computed(
  () => !isWaitingForPartner.value && Math.abs(displayMeProgress.value - displayPartnerProgress.value) < 4
)

const sideBySideOffsets = computed(() =>
  resolveSideBySideLateralShift(
    activeTheme.value,
    me.value.id,
    displayMeProgress.value,
    displayPartnerProgress.value,
    isWaitingForPartner.value
  )
)

// 平常穩踩道路正中央；同格或接近時依道路前進方向左右並肩站開，確保領先者永遠在前方側、絕不反超或遮擋
const meCoord = computed(() =>
  interpolateOnTrail(displayMeProgress.value, sideBySideOffsets.value.meLateral, 0)
)
const partnerCoord = computed(() =>
  interpolateOnTrail(displayPartnerProgress.value, sideBySideOffsets.value.partnerLateral, 0)
)

const meFacingLeft = computed(() => {
  const uphillLeft = isTrailHeadingLeft(activeTheme.value, displayMeProgress.value)
  return isWalking.value && walkDirection.value === -1 ? !uphillLeft : uphillLeft
})
const partnerFacingLeft = computed(() => isTrailHeadingLeft(activeTheme.value, displayPartnerProgress.value))

const closeMidpoint = computed(() => ({
  left: (meCoord.value.left + partnerCoord.value.left) / 2,
  top: (meCoord.value.top + partnerCoord.value.top) / 2 - (isNearlyOverlapping.value ? 16 : 13.5)
}))

function getStage(traveler: TravelerProfile, stageIndex: number) {
  return traveler.stages.find(s => s.index === stageIndex)
}

function isStationUnlockedByMe(stationIndex: number) {
  if (stationIndex === 0) return true
  return Boolean(getStage(me.value, stationIndex)?.unlocked)
}

function formatTravelerBubbleText(t: TravelerProfile): string {
  if (t.goalType === 'milestone_only') {
    const done = t.stages.filter(s => s.unlocked).length
    return `${t.name} · ${done}/${t.stages.length} 站`
  }
  return `${t.name} · ${formatMetricCompact(t.currentValue)}${t.unit}`
}

function getMyStageCompactLabel(stationIndex: number) {
  const st = getStage(me.value, stationIndex)
  if (!st) return ''
  const raw = st.targetLabel || st.title
  return raw.length > 8 ? `${raw.slice(0, 7)}…` : raw
}
</script>

<style scoped>
.animate-clay-idle {
  animation: clayIdle 3.2s ease-in-out infinite;
}

.animate-walk-stride {
  animation: walkStride 0.36s ease-in-out infinite;
}

.animate-celebrate-jump {
  animation: celebrateJump 0.52s cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
}

.celebrate-spark {
  position: absolute;
  font-size: 13px;
  color: #f6d365;
  text-shadow: 0 0 8px rgba(246, 211, 101, 0.95);
  animation: celebrateSparkPop 0.9s ease-out infinite;
}
.cs-1 { left: -12px; top: 8px; animation-delay: 0s; }
.cs-2 { right: -12px; top: 4px; color: #ff9a76; animation-delay: 0.18s; }
.cs-3 { left: -8px; top: 38px; font-size: 11px; color: #fff5cc; animation-delay: 0.32s; }
.cs-4 { right: -10px; top: 34px; font-size: 12px; color: #a8e096; animation-delay: 0.45s; }

.animate-walk-shadow {
  animation: walkShadow 0.36s ease-in-out infinite;
}

.walk-trail-dot {
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  background: radial-gradient(circle, #fff5cc 0%, #f6d365 55%, rgba(246, 211, 101, 0) 100%);
  box-shadow: 0 0 8px rgba(246, 211, 101, 0.75);
  animation: trailFade 1.05s ease-out forwards;
}

.companion-heart {
  animation: heartFloat 2.4s ease-in-out infinite;
}

@keyframes clayIdle {
  0%, 100% {
    transform: scale(1, 1);
  }
  50% {
    transform: scale(1.015, 0.985);
  }
}

@keyframes walkStride {
  0%, 100% {
    transform: translateY(0) rotate(-3deg) scale(1.02, 0.97);
  }
  25% {
    transform: translateY(-2.5px) rotate(0deg) scale(0.98, 1.02);
  }
  50% {
    transform: translateY(0) rotate(3deg) scale(1.02, 0.97);
  }
  75% {
    transform: translateY(-2.5px) rotate(0deg) scale(0.98, 1.02);
  }
}

@keyframes celebrateJump {
  0%, 100% {
    transform: translateY(0) scale(1.06, 0.92);
  }
  45% {
    transform: translateY(-14px) rotate(-4deg) scale(0.95, 1.06);
  }
  70% {
    transform: translateY(-6px) rotate(4deg) scale(1, 1);
  }
}

@keyframes celebrateSparkPop {
  0% {
    transform: translateY(6px) scale(0.4);
    opacity: 0;
  }
  45% {
    opacity: 1;
  }
  100% {
    transform: translateY(-16px) scale(1.2);
    opacity: 0;
  }
}

@keyframes walkShadow {
  0%, 50%, 100% {
    transform: scale(1.04);
    opacity: 0.48;
  }
  25%, 75% {
    transform: scale(0.9);
    opacity: 0.36;
  }
}

@keyframes trailFade {
  0% {
    transform: translate(-50%, -50%) scale(0.85);
    opacity: 0.95;
  }
  100% {
    transform: translate(-50%, -50%) scale(1.45);
    opacity: 0;
  }
}

@keyframes heartFloat {
  0%, 100% {
    transform: translateY(0) scale(1);
  }
  50% {
    transform: translateY(-4px) scale(1.08);
  }
}
</style>
