<template>
  <Teleport to="body">
    <div
      v-if="flightEffect"
      :key="flightEffect.id"
      class="pointer-events-none fixed inset-0 z-[95] flex items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      <!-- 寄出明信片 / 送出互動卡：三拍遊戲級編排（1. 封口蓋蠟印 → 2. 蓄力後仰 → 3. 100% 實色拋物線飛出螢幕外） -->
      <div
        v-if="flightEffect.kind === 'postcard' || flightEffect.kind === 'card'"
        class="relative flex items-center justify-center"
      >
        <!-- 起飛點星塵與微風尾跡（起飛瞬間在原地綻放，強化速度感） -->
        <span class="takeoff-puff puff-1 absolute text-base text-[#f5b942]">✦</span>
        <span class="takeoff-puff puff-2 absolute text-xs text-[#f08a62]">✦</span>
        <span class="takeoff-puff puff-3 absolute text-sm text-[#fcf9f2]">✦</span>

        <!-- 外層 X 軸：蓄力微左移 → 連續加速衝出畫面右側（全程實色不淡出） -->
        <div class="launch-x">
          <!-- 內層 Y 軸與旋轉：彈出 → 蓄力微沉 → 壓角起飛衝出畫面上緣 -->
          <div class="launch-y">
            <!-- 實體手作紙感信封（分層摺紙陰影 + 內頁小卡片 + 圓潤 3D 封口蓋 + 浮雕火漆章） -->
            <div class="envelope-stage relative h-[112px] w-[172px]">
              <!-- 信封本體（帶真實摺紙層次與柔和圓角） -->
              <div class="relative h-full w-full overflow-hidden rounded-[18px] border-2 border-[#c8b89d] bg-[#e9dec9] shadow-[0_22px_40px_-14px_rgba(32,24,16,0.45),0_4px_0_rgba(168,148,118,0.45)]">
                <!-- 內頁露出一角的明信片小紙卡（封口蓋闔上時收進信封裡） -->
                <div class="letter-peek absolute inset-x-3.5 top-2.5 h-[62px] rounded-lg border border-[#d6c9b2] bg-[#fffdf8] px-3 pt-2.5 shadow-xs">
                  <div class="flex items-center justify-between">
                    <span class="truncate text-[9.5px] font-black tracking-wide text-[#5d4c38]">
                      {{ flightEffect.label || (flightEffect.kind === 'postcard' ? '旅途明信片' : '雙人互動卡') }}
                    </span>
                    <span
                      class="h-2 w-2 shrink-0 rounded-full"
                      :style="{ backgroundColor: flightEffect.color || '#d96b43' }"
                    />
                  </div>
                  <div class="mt-2 space-y-1.5">
                    <div class="h-1.5 w-4/5 rounded-full bg-[#d8ccb8]/70" />
                    <div class="h-1.5 w-3/5 rounded-full bg-[#d8ccb8]/50" />
                  </div>
                </div>

                <!-- 摺紙層次 SVG：左右兩側摺耳 + 前方梯形口袋 -->
                <svg
                  class="pointer-events-none absolute inset-0 h-full w-full"
                  viewBox="0 0 172 112"
                  fill="none"
                >
                  <!-- 左側摺耳 -->
                  <path d="M0 0 L76 58 L0 112 Z" fill="#f4ebd8" />
                  <!-- 右側摺耳 -->
                  <path d="M172 0 L96 58 L172 112 Z" fill="#f0e6d0" />
                  <!-- 摺耳內側柔細邊線 -->
                  <path d="M0 2 L76 58 L0 110 M172 2 L96 58 L172 110" stroke="rgba(120,96,68,0.16)" stroke-width="1.2" />
                  <!-- 前方底部信封口袋（柔和圓角梯形，完整蓋住交界） -->
                  <path
                    d="M0 112 L68 58 Q86 48 104 58 L172 112 Z"
                    fill="#fcf9f2"
                    stroke="rgba(120,96,68,0.2)"
                    stroke-width="1.4"
                    stroke-linejoin="round"
                  />
                  <!-- 底部口袋頂緣高光 -->
                  <path d="M4 110 L69 59.5 Q86 50.5 103 59.5 L168 110" stroke="rgba(255,255,255,0.85)" stroke-width="1.2" />
                </svg>
              </div>

              <!-- 3D 圓潤封口三角蓋（放在 overflow-hidden 外層，展開與闔上都完整呈現立體摺疊） -->
              <div class="envelope-flap absolute inset-x-[2px] top-[2px] h-[64px] origin-top">
                <svg class="h-full w-full drop-shadow-[0_4px_5px_rgba(74,57,36,0.16)]" viewBox="0 0 168 64" fill="none">
                  <defs>
                    <linearGradient id="flapGrad" x1="84" y1="0" x2="84" y2="62" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stop-color="#f7efe0" />
                      <stop offset="100%" stop-color="#efe3cd" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M2 0 H166 Q168 0 166 3 L94 56 Q84 63 74 56 L2 3 Q0 0 2 0 Z"
                    fill="url(#flapGrad)"
                    stroke="#cbbba0"
                    stroke-width="1.5"
                    stroke-linejoin="round"
                  />
                </svg>
              </div>

              <!-- 浮雕雙圈火漆蠟印（精準壓在封口蓋圓角尖端） -->
              <div
                class="wax-seal absolute top-[40px] left-1/2 -ml-[19px] flex h-[38px] w-[38px] items-center justify-center rounded-full border-2 border-[#fffaf0] text-white shadow-[0_6px_14px_rgba(45,34,22,0.34),inset_0_2px_3px_rgba(255,255,255,0.45),inset_0_-2px_4px_rgba(0,0,0,0.18)]"
                :style="{ backgroundColor: flightEffect.color || '#d96b43' }"
              >
                <span class="flex h-[28px] w-[28px] items-center justify-center rounded-full border border-white/40">
                  <Heart v-if="flightEffect.kind === 'postcard'" class="h-3.5 w-3.5 fill-current" />
                  <Ticket v-else class="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 回覆互動卡：實體紀念章壓印 → 停頓辨識 → 輕快收進左下角紀念冊（全程實色不變鬼影） -->
      <div v-else class="stamp-tuck-x">
        <div class="stamp-tuck-y">
          <div
            class="stamp-press flex items-center gap-2.5 rounded-2xl border-2 border-dashed bg-[#fcf9f2] px-4 py-3 shadow-[0_16px_34px_-10px_rgba(32,24,16,0.38)]"
            :style="{ borderColor: flightEffect.color || '#4f8a6e', color: flightEffect.color || '#4f8a6e' }"
          >
            <CheckCircle2 class="h-5 w-5 shrink-0" />
            <span class="text-xs font-black tracking-wide whitespace-nowrap">
              {{ flightEffect.label || '已收錄紀念冊' }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { CheckCircle2, Heart, Ticket } from 'lucide-vue-next'
import { useWishcraftStore } from '~/composables/useWishcraftStore'

const { flightEffect } = useWishcraftStore()
</script>

<style scoped>
.envelope-stage {
  perspective: 520px;
}

/* ===== Beat 1: 信封封口蓋 3D 闔上 + 內頁小卡滑入信封 ===== */
@keyframes flapClose {
  0% {
    transform: rotateX(155deg);
  }
  100% {
    transform: rotateX(0deg);
  }
}

@keyframes letterTuck {
  0% {
    transform: translate3d(0, -10px, 0);
  }
  100% {
    transform: translate3d(0, 12px, 0);
  }
}

/* ===== Beat 1.5: 火漆章壓印回彈（Squash & Stretch） ===== */
@keyframes waxSealPop {
  0% {
    opacity: 0;
    transform: scale(1.9);
  }
  55% {
    opacity: 1;
    transform: scale(0.88);
  }
  80% {
    opacity: 1;
    transform: scale(1.08);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}

/* ===== Beat 1~3 水平軸（X）：進場定位 → 蓄力左拉 → 加速衝出畫面右側 ===== */
@keyframes envelopeLaunchX {
  0% {
    transform: translate3d(0, 0, 0);
    animation-timing-function: linear;
  }
  42% {
    transform: translate3d(0, 0, 0);
    animation-timing-function: cubic-bezier(0.35, 0, 0.25, 1);
  }
  58% {
    /* 蓄力往左微拉（Anticipation） */
    transform: translate3d(-16px, 0, 0);
    animation-timing-function: cubic-bezier(0.55, 0, 0.92, 0.28);
  }
  100% {
    /* 100% 實色直接飛出視窗右上外，絕不在畫面內變淡 */
    transform: translate3d(72vw, 0, 0);
  }
}

/* ===== Beat 1~3 垂直軸（Y）＋ 壓角縮放：彈現 → 蓄力微沉 → 昂首破風起飛 ===== */
@keyframes envelopeLaunchY {
  0% {
    opacity: 0;
    transform: translate3d(0, 26px, 0) scale(0.76) rotate(-4deg);
    animation-timing-function: cubic-bezier(0.22, 1.28, 0.36, 1);
  }
  16% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1) rotate(0deg);
    animation-timing-function: linear;
  }
  42% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1) rotate(0deg);
    animation-timing-function: cubic-bezier(0.35, 0, 0.25, 1);
  }
  58% {
    /* 蓄力微沉並壓角（Anticipation） */
    opacity: 1;
    transform: translate3d(0, 14px, 0) scale(0.95) rotate(-8deg);
    animation-timing-function: cubic-bezier(0.42, 0, 0.85, 0.25);
  }
  100% {
    /* 全程實色（opacity: 1）直接衝出螢幕頂部外 */
    opacity: 1;
    transform: translate3d(0, -72vh, 0) scale(0.58) rotate(14deg);
  }
}

/* ===== 起飛點星塵尾跡（在 58% 離地瞬間輕綻放） ===== */
@keyframes puffOne {
  0% { opacity: 0; transform: translate3d(0, 0, 0) scale(0.4); }
  25% { opacity: 1; transform: translate3d(-24px, 12px, 0) scale(1.1); }
  100% { opacity: 0; transform: translate3d(-52px, 28px, 0) scale(0.4); }
}

@keyframes puffTwo {
  0% { opacity: 0; transform: translate3d(0, 0, 0) scale(0.4); }
  25% { opacity: 1; transform: translate3d(-8px, -18px, 0) scale(1); }
  100% { opacity: 0; transform: translate3d(-26px, -42px, 0) scale(0.3); }
}

@keyframes puffThree {
  0% { opacity: 0; transform: translate3d(0, 0, 0) scale(0.4); }
  25% { opacity: 1; transform: translate3d(18px, 16px, 0) scale(1.05); }
  100% { opacity: 0; transform: translate3d(38px, 34px, 0) scale(0.3); }
}

/* ===== 回覆互動卡：壓印 → 收進左下角紀念冊 ===== */
@keyframes stampPress {
  0% {
    opacity: 0;
    transform: scale(1.55) rotate(-14deg);
  }
  55% {
    opacity: 1;
    transform: scale(0.93) rotate(-4deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(-5deg);
  }
}

@keyframes stampTuckX {
  0%, 62% {
    transform: translate3d(0, 0, 0);
    animation-timing-function: cubic-bezier(0.55, 0, 0.9, 0.3);
  }
  100% {
    transform: translate3d(-44vw, 0, 0);
  }
}

@keyframes stampTuckY {
  0%, 62% {
    transform: translate3d(0, 0, 0) scale(1);
    animation-timing-function: cubic-bezier(0.42, 0, 0.85, 0.25);
  }
  100% {
    transform: translate3d(0, 56vh, 0) scale(0.42);
  }
}

.launch-x {
  will-change: transform;
  animation: envelopeLaunchX 1.15s linear 0.1s both;
}

.launch-y {
  will-change: transform, opacity;
  animation: envelopeLaunchY 1.15s linear 0.1s both;
}

.letter-peek {
  will-change: transform;
  animation: letterTuck 0.24s cubic-bezier(0.22, 1, 0.36, 1) 0.16s both;
}

.envelope-flap {
  will-change: transform;
  animation: flapClose 0.28s cubic-bezier(0.22, 1, 0.36, 1) 0.2s both;
}

.wax-seal {
  will-change: transform, opacity;
  animation: waxSealPop 0.24s cubic-bezier(0.34, 1.56, 0.64, 1) 0.38s both;
}

.takeoff-puff {
  opacity: 0;
  will-change: transform, opacity;
}
.puff-1 {
  animation: puffOne 0.45s ease-out 0.76s both;
}
.puff-2 {
  animation: puffTwo 0.42s ease-out 0.8s both;
}
.puff-3 {
  animation: puffThree 0.44s ease-out 0.78s both;
}

.stamp-press {
  will-change: transform, opacity;
  animation: stampPress 0.32s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both;
}

.stamp-tuck-x {
  will-change: transform;
  animation: stampTuckX 1.05s linear 0.08s both;
}

.stamp-tuck-y {
  will-change: transform;
  animation: stampTuckY 1.05s linear 0.08s both;
}

@media (prefers-reduced-motion: reduce) {
  .launch-x,
  .launch-y,
  .envelope-flap,
  .wax-seal,
  .takeoff-puff,
  .stamp-press,
  .stamp-tuck-x,
  .stamp-tuck-y {
    animation-duration: 0.25s;
    animation-delay: 0s;
  }
}
</style>
