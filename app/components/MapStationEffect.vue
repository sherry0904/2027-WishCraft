<template>
  <div
    v-if="effect && (unlocked || bursting)"
    class="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
    :style="{
      transform: `translate(calc(-50% + ${offset?.x ?? 0}px), calc(-50% + ${offset?.y ?? 0}px))`
    }"
    aria-hidden="true"
  >
    <!-- 抵達瞬間：通用暖金光環脈衝 -->
    <span
      v-if="bursting"
      class="station-burst-ring absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-14 w-14 rounded-full border-2 border-[#f6d365]"
    />

    <!-- 1. petals：落葉／花瓣微飄（林間、櫻花步道皆通用） -->
    <div v-if="effect === 'petals'" class="relative h-12 w-12">
      <span class="petal-dot petal-1" />
      <span class="petal-dot petal-2" />
      <span class="petal-dot petal-3" />
      <span v-if="bursting" class="petal-dot petal-4" />
    </div>

    <!-- 2. steam：嫋嫋白煙／熱氣（木屋煙囪、溫泉、咖啡館皆通用） -->
    <div v-else-if="effect === 'steam'" class="relative h-12 w-10">
      <span class="steam-puff steam-1" />
      <span class="steam-puff steam-2" />
      <span class="steam-puff steam-3" />
    </div>

    <!-- 3. sparkles：水氣星光閃爍（溫泉、海灣、瀑布皆通用） -->
    <div v-else-if="effect === 'sparkles'" class="relative h-12 w-12">
      <span class="sparkle-star sp-1">✦</span>
      <span class="sparkle-star sp-2">✦</span>
      <span class="sparkle-star sp-3">✧</span>
      <span v-if="bursting" class="sparkle-star sp-4">✦</span>
    </div>

    <!-- 4. stars：星空與流星（觀星台、沙漠、燈塔皆通用） -->
    <div v-else-if="effect === 'stars'" class="relative h-12 w-14">
      <span class="twinkle-star ts-1">✦</span>
      <span class="twinkle-star ts-2">✧</span>
      <span class="shooting-star" :class="{ 'shooting-star-burst': bursting }" />
    </div>

    <!-- 5. flag_firework：山頂小旗＋抵達暖金煙火（任何地圖終點通用） -->
    <div v-else-if="effect === 'flag_firework'" class="relative h-14 w-14">
      <!-- 常駐飄揚小勝利旗 -->
      <svg
        viewBox="0 0 28 32"
        class="flag-wave absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-7 w-7 drop-shadow"
      >
        <line x1="7" y1="4" x2="7" y2="29" stroke="#fff8eb" stroke-width="2.2" stroke-linecap="round" />
        <path d="M8 5 L24 9.5 L8 15 Z" fill="#e59a24" stroke="#fff8eb" stroke-width="1" stroke-linejoin="round" />
      </svg>
      <!-- 抵達瞬間暖金煙火火花 -->
      <template v-if="bursting">
        <span class="fw-spark fw-1" />
        <span class="fw-spark fw-2" />
        <span class="fw-spark fw-3" />
        <span class="fw-spark fw-4" />
        <span class="fw-spark fw-5" />
        <span class="fw-spark fw-6" />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { StationEffectType } from '~/config/mapThemes'

defineProps<{
  effect?: StationEffectType
  unlocked: boolean
  bursting?: boolean
  offset?: { x: number; y: number }
}>()
</script>

<style scoped>
.station-burst-ring {
  animation: burstRing 1.4s ease-out infinite;
}

@keyframes burstRing {
  0% {
    transform: translate(-50%, -50%) scale(0.55);
    opacity: 0.95;
  }
  100% {
    transform: translate(-50%, -50%) scale(1.65);
    opacity: 0;
  }
}

/* 1. petals */
.petal-dot {
  position: absolute;
  width: 7px;
  height: 5px;
  border-radius: 70% 30% 70% 30%;
  background: linear-gradient(135deg, #f9d976, #f39f86);
  opacity: 0;
  animation: petalFloat 3.6s ease-in-out infinite;
}
.petal-1 { left: 10px; top: 24px; animation-delay: 0s; }
.petal-2 { left: 26px; top: 20px; background: linear-gradient(135deg, #a8e096, #6fb98f); animation-delay: 1.1s; }
.petal-3 { left: 18px; top: 14px; animation-delay: 2.2s; }
.petal-4 { left: 32px; top: 26px; background: #fff3c4; animation-delay: 0.4s; }

@keyframes petalFloat {
  0% { transform: translate(0, 8px) rotate(0deg) scale(0.7); opacity: 0; }
  25% { opacity: 0.95; }
  75% { opacity: 0.85; }
  100% { transform: translate(10px, -16px) rotate(110deg) scale(0.95); opacity: 0; }
}

/* 2. steam */
.steam-puff {
  position: absolute;
  left: 50%;
  bottom: 4px;
  width: 10px;
  height: 10px;
  border-radius: 9999px;
  background: radial-gradient(circle, rgba(255, 252, 245, 0.85) 0%, rgba(255, 252, 245, 0) 72%);
  opacity: 0;
  animation: steamRise 3.2s ease-out infinite;
}
.steam-1 { margin-left: -6px; animation-delay: 0s; }
.steam-2 { margin-left: -2px; width: 12px; height: 12px; animation-delay: 1.05s; }
.steam-3 { margin-left: -8px; width: 9px; height: 9px; animation-delay: 2.1s; }

@keyframes steamRise {
  0% { transform: translate(0, 0) scale(0.6); opacity: 0; }
  25% { opacity: 0.85; }
  100% { transform: translate(6px, -28px) scale(1.65); opacity: 0; }
}

/* 3. sparkles */
.sparkle-star {
  position: absolute;
  font-size: 11px;
  line-height: 1;
  color: #fff5cc;
  text-shadow: 0 0 6px rgba(246, 211, 101, 0.9);
  opacity: 0;
  animation: sparklePop 2.8s ease-in-out infinite;
}
.sp-1 { left: 6px; top: 18px; animation-delay: 0s; }
.sp-2 { left: 28px; top: 8px; font-size: 13px; color: #c7f0ff; animation-delay: 0.9s; }
.sp-3 { left: 22px; top: 26px; animation-delay: 1.8s; }
.sp-4 { left: 12px; top: 6px; font-size: 14px; animation-delay: 0.35s; }

@keyframes sparklePop {
  0%, 100% { transform: scale(0.4) rotate(0deg); opacity: 0; }
  45% { transform: scale(1.15) rotate(20deg); opacity: 0.95; }
}

/* 4. stars */
.twinkle-star {
  position: absolute;
  font-size: 11px;
  color: #ffe89e;
  text-shadow: 0 0 8px rgba(255, 224, 130, 0.95);
  animation: starTwinkle 2.4s ease-in-out infinite;
}
.ts-1 { left: 8px; top: 12px; }
.ts-2 { right: 8px; top: 6px; animation-delay: 1.2s; }

.shooting-star {
  position: absolute;
  left: 6px;
  top: 6px;
  width: 20px;
  height: 2px;
  border-radius: 9999px;
  background: linear-gradient(90deg, rgba(255, 245, 200, 0), #fff4c2);
  transform: rotate(28deg);
  opacity: 0;
  animation: shootStreak 4.5s ease-in-out infinite;
}
.shooting-star-burst {
  animation-duration: 1.5s;
}

@keyframes starTwinkle {
  0%, 100% { opacity: 0.25; transform: scale(0.75); }
  50% { opacity: 1; transform: scale(1.15); }
}

@keyframes shootStreak {
  0%, 62% { transform: translate(-10px, -8px) rotate(28deg); opacity: 0; }
  74% { opacity: 1; }
  92%, 100% { transform: translate(22px, 10px) rotate(28deg); opacity: 0; }
}

/* 5. flag_firework */
.flag-wave {
  transform-origin: 7px 26px;
  animation: flagFlutter 2.8s ease-in-out infinite;
}
@keyframes flagFlutter {
  0%, 100% { transform: translate(-50%, -50%) rotate(-3deg); }
  50% { transform: translate(-50%, -50%) rotate(4deg); }
}

.fw-spark {
  position: absolute;
  left: 50%;
  top: 42%;
  width: 5px;
  height: 5px;
  border-radius: 9999px;
  background: #f6d365;
  box-shadow: 0 0 6px #f6d365;
  animation: fwBurst 1.3s ease-out infinite;
}
.fw-1 { --dx: -18px; --dy: -16px; background: #f6d365; }
.fw-2 { --dx: 18px; --dy: -16px; background: #ff9a76; animation-delay: 0.1s; }
.fw-3 { --dx: 0px; --dy: -24px; background: #fff4c2; animation-delay: 0.15s; }
.fw-4 { --dx: -22px; --dy: 4px; background: #a8e096; animation-delay: 0.2s; }
.fw-5 { --dx: 22px; --dy: 4px; background: #89c7eb; animation-delay: 0.25s; }
.fw-6 { --dx: 0px; --dy: 14px; background: #f6d365; animation-delay: 0.3s; }

@keyframes fwBurst {
  0% { transform: translate(-50%, -50%) scale(0.4); opacity: 1; }
  80% { opacity: 0.9; }
  100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.1); opacity: 0; }
}
</style>
