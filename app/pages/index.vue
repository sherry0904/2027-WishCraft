<template>
  <div class="relative h-[100dvh] w-full overflow-hidden bg-[#191f2e]">
    <!-- 全域輕提示（Teleport 至 body 且層級高於所有底部抽屜與彈窗，確保點擊記錄時一定看得到回饋） -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-300 ease-out"
        enter-from-class="opacity-0 -translate-y-4"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 -translate-y-3"
      >
        <div
          v-if="toastMessage"
          class="pointer-events-none fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-[88%] max-w-sm rounded-2xl bg-[#181a20]/95 backdrop-blur-md text-[#f8f3e8] px-4 py-2.5 text-xs font-bold shadow-xl text-center border border-white/18"
        >
          {{ toastMessage }}
        </div>
      </Transition>
    </Teleport>

    <!-- 100% 滿版沉浸冒險地圖（關閉抽屜後才沿路播放角色移動動畫） -->
    <JourneyMapCanvas
      v-if="canShowGameHud"
      :sheet-open="activeSheet !== null"
      @open-cheer="isPostcardModalOpen = true"
      @open-partner="activeSheet = 'partner'"
      @open-passport="activeSheet = 'passport'"
      @walking-change="isMapWalking = $event"
    />
    <div v-else class="fixed inset-0 bg-[#1c2334]" aria-hidden="true" />

    <!-- 頂部手遊浮動 HUD：雙人進度狀態條 ＋ 極簡工具鈕 -->
    <header v-if="canShowGameHud" class="pointer-events-none fixed inset-x-0 top-0 z-30 mx-auto max-w-[540px] px-3 pt-2.5">
      <div class="flex items-start justify-between gap-2">
        <!-- 左上：我的狀態 HUD（點擊開啟今日打卡抽屜） -->
        <button
          type="button"
          class="pointer-events-auto flex items-center gap-2 rounded-2xl bg-[#181b24]/76 backdrop-blur-md border border-white/18 px-2.5 py-2 text-left text-[#f8f3e8] shadow-lg cursor-pointer transition-transform active:scale-95 min-w-0 max-w-[48%]"
          @click="activeSheet = 'passport'"
        >
          <img
            :src="me.avatarImage"
            :alt="me.name"
            class="h-8 w-8 rounded-full object-cover shrink-0 border-2"
            :style="{ borderColor: me.color }"
          />
          <div class="min-w-0">
            <div class="flex items-center gap-1">
              <span class="text-xs font-black truncate">{{ me.name }}</span>
              <span class="font-display text-[10px] font-bold text-[#f6d365] shrink-0">{{ Math.round(me.mapProgress) }}%</span>
            </div>
            <div class="text-[10px] text-white/75 truncate">
              {{ formatHudGoalSummary(me) }}
            </div>
          </div>
        </button>

        <!-- 右上：對方狀態 HUD（若旅伴尚未加入則顯示一鍵複製邀請連結）＋ 極簡設定/日夜切換 -->
        <div class="pointer-events-auto flex items-center gap-1.5">
          <button
            v-if="isWaitingForPartner"
            type="button"
            class="flex items-center gap-2 rounded-2xl bg-[#181b24]/76 backdrop-blur-md border border-[#f6d365]/40 px-3 py-2 text-left text-[#f8f3e8] shadow-lg cursor-pointer transition-transform active:scale-95"
            @click="isInviteSheetOpen = true"
          >
            <div class="flex h-8 w-8 items-center justify-center rounded-full bg-[#f6d365]/20 text-[#f6d365] shrink-0">
              <UserPlus class="h-4 w-4" />
            </div>
            <div class="min-w-0">
              <div class="text-[11px] font-black text-[#f6d365]">等待旅伴加入</div>
              <div class="text-[10px] text-white/80">點此邀請旅伴</div>
            </div>
          </button>

          <button
            v-else
            type="button"
            class="flex items-center gap-2 rounded-2xl bg-[#181b24]/76 backdrop-blur-md border border-white/18 px-2.5 py-2 text-left text-[#f8f3e8] shadow-lg cursor-pointer transition-transform active:scale-95"
            @click="activeSheet = 'partner'"
          >
            <img
              :src="partner.avatarImage"
              :alt="partner.name"
              class="h-8 w-8 rounded-full object-cover shrink-0 border-2"
              :style="{ borderColor: partner.color }"
            />
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="text-xs font-black truncate">{{ partner.name }}</span>
                <span
                  v-if="partnerStatus === 'left'"
                  class="rounded-full bg-white/15 px-1.5 py-0.5 text-[9px] font-bold text-white/85 shrink-0"
                >
                  已離開
                </span>
                <span v-else class="font-display text-[10px] font-bold text-[#89c7eb]">{{ Math.round(partner.mapProgress) }}%</span>
              </div>
              <div class="text-[10px] text-white/75 truncate max-w-[84px]">
                {{ partnerStatus === 'left' ? '原紀錄已保留' : formatHudGoalSummary(partner) }}
              </div>
            </div>
          </button>

          <div class="flex flex-col gap-1">
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-full bg-[#181b24]/76 backdrop-blur-md border border-white/18 text-white/85 hover:text-white cursor-pointer"
              :aria-label="theme === 'day' ? '切換夜間模式' : '切換日間模式'"
              @click="toggleTheme"
            >
              <Moon v-if="theme === 'day'" class="h-3.5 w-3.5" />
              <Sun v-else class="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-full bg-[#181b24]/76 backdrop-blur-md border border-white/18 text-white/85 hover:text-white cursor-pointer"
              aria-label="設定與目標後台"
              @click="activeSheet = 'settings'"
            >
              <SlidersHorizontal class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <!-- 頂部中下方：今日日期 ＋ 冒險名稱 ＋ 醒目倒數徽章（點擊打開旅程護照與年度總回顧） -->
      <div class="mt-1.5 flex justify-center">
        <button
          type="button"
          class="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#181b24]/82 backdrop-blur-md border border-white/22 pl-3 pr-1.5 py-1 text-[11px] font-bold text-[#f8f3e8] shadow-lg cursor-pointer transition-transform active:scale-95 max-w-full"
          @click="activeSheet = 'season'"
          title="打開旅程護照與年度總回顧"
        >
          <span
            class="h-1.5 w-1.5 shrink-0 rounded-full"
            :class="isCoopCampfireLit ? 'bg-[#f6d365] animate-pulse-soft' : 'bg-white/45'"
          />
          <span class="font-display shrink-0 text-white/95">{{ todayShortLabel }}</span>
          <span class="text-white/35 shrink-0">·</span>
          <span class="truncate max-w-[116px] text-white/85">{{ space.name }}</span>
          <span
            class="shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 font-display text-[11px] font-black shadow-xs"
            :class="
              seasonDaysUntilStart > 0
                ? 'bg-[#89c7eb] text-[#112333]'
                : !isSeasonExpired
                  ? 'bg-[#f6d365] text-[#261c0a]'
                  : 'bg-[var(--terracotta)] text-white'
            "
          >
            {{
              seasonDaysUntilStart > 0
                ? `距啟程 ${seasonDaysUntilStart} 天`
                : seasonDaysRemaining > 0
                  ? `倒數 ${seasonDaysRemaining} 天`
                  : isSeasonExpired
                    ? '本季可結算'
                    : '今日截止'
            }}
          </span>
        </button>
      </div>
    </header>

    <!-- 底部極簡手遊 HUD 行動列（取代厚重白底 Tab Bar） -->
    <nav v-if="canShowGameHud" class="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-[420px]">
      <div class="flex items-center justify-between gap-2 rounded-full bg-[#181b24]/84 backdrop-blur-lg border border-white/18 px-2.5 py-2 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
        <!-- 紀念冊 -->
        <button
          type="button"
          data-gift-target="album"
          class="relative flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          aria-label="旅途紀念冊"
          @click="openAlbumSheet('postcards', 'all')"
        >
          <BookOpen class="h-5 w-5" :stroke-width="1.8" />
          <span
            v-if="unreadPostcardCount > 0"
            class="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--terracotta)] px-1 text-[9px] font-black text-white"
          >
            {{ unreadPostcardCount }}
          </span>
        </button>

        <!-- 中央主行動鈕：今日打卡與記數值（帶出本人頭像，一眼識別目前登入帳號） -->
        <button
          type="button"
          class="btn-tactile flex-1 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#4f8a6e] py-2 px-3.5 text-xs font-black text-white cursor-pointer"
          @click="activeSheet = 'passport'"
        >
          <img
            :src="me.avatarImage"
            :alt="me.name"
            class="h-5.5 w-5.5 rounded-full object-cover shrink-0 ring-2 ring-white/80"
          />
          <span>{{ meCoreTotal > 0 ? `今日打卡 · ${meCoreDone}/${meCoreTotal}` : '今日記錄' }}</span>
        </button>

        <!-- 趨勢與紀錄 -->
        <button
          type="button"
          class="flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          aria-label="階段趨勢與每日紀錄"
          @click="activeSheet = 'journey'"
        >
          <TrendingUp class="h-5 w-5" :stroke-width="1.8" />
        </button>

        <!-- 寄明信片 -->
        <button
          type="button"
          class="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--terracotta)]/90 text-white hover:bg-[var(--terracotta)] transition-colors cursor-pointer"
          aria-label="寄明信片給對方"
          @click="handleOpenPostcard"
        >
          <Mail class="h-4 w-4" :stroke-width="2" />
        </button>
      </div>
    </nav>

    <!-- ============ 底部滑出遊戲抽屜（永遠不離開地圖世界） ============ -->

    <!-- 1. 今日打卡與體重抽屜 -->
    <GameBottomSheet
      v-if="canShowGameHud"
      :open="activeSheet === 'passport'"
      :title="`${me.name} 的今日小腳步`"
      :subtitle="
        me.goalType === 'milestone_only'
          ? `${todayShortLabel} · ${me.goalTitle}`
          : `${todayShortLabel} · ${me.goalTitle}（${formatMetricNumber(me.currentValue)} → ${formatMetricNumber(me.targetValue)} ${me.unit}）`
      "
      @close="activeSheet = null"
    >
      <DailyPassportDrawer />
    </GameBottomSheet>

    <!-- 2. 對方目標與今日動態抽屜 -->
    <GameBottomSheet
      v-if="canShowGameHud"
      :open="activeSheet === 'partner'"
      :title="`${partner.name} 的冒險進度`"
      :subtitle="partnerStatus === 'left' ? '旅伴已離開 · 原位置與紀錄已保留' : `本季目標：${partner.goalTitle}`"
      @close="activeSheet = null"
    >
      <div class="space-y-4">
        <div
          v-if="partnerStatus === 'left'"
          class="rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-3 text-xs text-[var(--ink-secondary)] leading-relaxed"
        >
          旅伴目前已離開這趟旅程，原位置與過往紀錄已保留。若對方之後想回來，可至設定傳送邀請碼歸位；若你想開啟全新旅途，可在設定中先封存這趟旅程。
        </div>

        <div class="flex items-center justify-between rounded-2xl bg-[var(--bg-paper-soft)] p-3.5 border border-[var(--border-warm)]">
          <div class="flex items-center gap-3">
            <img :src="partner.avatarImage" :alt="partner.name" class="h-11 w-11 rounded-full object-cover border-2" :style="{ borderColor: partner.color }" />
            <div>
              <div class="text-xs font-black text-[var(--ink-primary)]">
                {{ partner.goalType === 'milestone_only' ? `已完成 ${partner.stages.filter(s => s.unlocked).length} / ${partner.stages.length} 站` : `目前 ${formatMetricNumber(partner.currentValue)} / ${formatMetricNumber(partner.targetValue)} ${partner.unit}` }}
              </div>
              <div class="text-[11px] text-[var(--ink-secondary)]">地圖總進度 {{ Math.round(partner.mapProgress) }}%</div>
            </div>
          </div>
          <button
            v-if="partnerStatus !== 'left'"
            type="button"
            class="btn-tactile rounded-xl bg-[var(--terracotta)] px-3 py-2 text-xs font-bold text-white cursor-pointer"
            @click="activeSheet = null; isPostcardModalOpen = true"
          >
            寄明信片
          </button>
        </div>

        <div>
          <div class="text-xs font-bold text-[var(--ink-secondary)] mb-2">{{ partner.name }} 今日微習慣</div>
          <div class="space-y-1.5">
            <div
              v-for="h in partner.habits"
              :key="h.id"
              class="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs border"
              :class="
                h.doneToday
                  ? 'bg-[var(--sage-soft)] border-[var(--sage)]/30 text-[var(--sage)]'
                  : 'bg-[var(--bg-paper-soft)] border-[var(--border-warm)] text-[var(--ink-secondary)]'
              "
            >
              <span class="font-bold">{{ h.title }}</span>
              <span class="font-bold">{{ h.doneToday ? '已完成' : '進行中' }}</span>
            </div>
          </div>
        </div>

        <div>
          <div class="text-xs font-bold text-[var(--ink-secondary)] mb-2">5 階段目標與犒賞</div>
          <div class="space-y-1.5">
            <div
              v-for="st in partner.stages"
              :key="st.index"
              class="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-paper-soft)] px-3 py-2.5 text-xs border border-[var(--border-warm)]"
            >
              <div class="min-w-0">
                <div class="font-bold text-[var(--ink-primary)]">
                  第 {{ st.index }} 站 · {{ st.title }}（{{ st.targetLabel }}）
                </div>
                <div class="text-[11px] text-[var(--ink-secondary)] truncate mt-0.5">犒賞：{{ st.rewardTitle }}</div>
              </div>
              <span
                class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                :class="st.unlocked ? 'bg-[var(--sage)] text-white' : 'bg-[var(--bg-paper)] text-[var(--ink-muted)]'"
              >
                {{ st.unlocked ? '已達成' : '未解鎖' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </GameBottomSheet>

    <!-- 3. 紀念冊抽屜 -->
    <GameBottomSheet
      v-if="canShowGameHud"
      :open="activeSheet === 'postcards'"
      title="旅途紀念冊"
      subtitle="明信片、現實小券與雙方支線回憶"
      @close="activeSheet = null"
    >
      <PostcardBookView
        v-if="activeSheet === 'postcards'"
        :initial-tab="albumInitialTab"
        :initial-postcard-filter="albumInitialPostcardFilter"
        @open-compose="activeSheet = null; isPostcardModalOpen = true"
      />
    </GameBottomSheet>

    <!-- 4. 體重趨勢與每日明細抽屜 -->
    <GameBottomSheet
      v-if="canShowGameHud"
      :open="activeSheet === 'journey'"
      title="階段趨勢與每日紀錄"
      :subtitle="me.goalType === 'milestone_only' ? '記錄每日推進足跡，完成階段即可插旗' : '支援切換本季／近 30 天／全部曲線與補記'"
      @close="activeSheet = null"
    >
      <JourneyTrendView />
    </GameBottomSheet>

    <!-- 4.5. 旅程護照與年度總回顧抽屜 -->
    <GameBottomSheet
      v-if="canShowGameHud"
      :open="activeSheet === 'season'"
      title="旅程護照"
      subtitle="檢視本季期限、走過的旅途篇章與年度總回顧"
      @close="activeSheet = null"
    >
      <SeasonPassportView />
    </GameBottomSheet>

    <!-- 5. 目標與配對設定抽屜 -->
    <GameBottomSheet
      v-if="canShowGameHud"
      :open="activeSheet === 'settings'"
      title="目標與配對設定"
      subtitle="編輯個人資料、自己的目標、配對碼與通知"
      @close="activeSheet = null"
    >
      <CampSettingsView v-if="activeSheet === 'settings'" />
    </GameBottomSheet>

    <!-- Email 6 碼免密碼登入閘道（有設 Supabase 且未登入時出現） -->
    <AuthGateModal />

    <!-- 初次登入 4 步驟引導（名稱、頭像、目標、微習慣、邀請碼） -->
    <OnboardingWizard v-if="appScreen === 'onboarding'" @space-created="isInviteSheetOpen = true" />

    <!-- 側邊可拖曳「今日支線」懸浮圓球 -->
    <FloatingSideQuestOrb v-if="canShowGameHud" ref="sideQuestOrbRef" />

    <!-- 上線驚喜接力飛收動畫（新明信片／小券／互動卡／支線／心願依序飄出並飛進對應按鈕） -->
    <ArrivalGiftRelay
      v-if="canShowGameHud"
      :ready="activeSheet === null && !isMapWalking && !isPostcardModalOpen && !isInviteSheetOpen"
      @open-gift="handleOpenArrivalGift"
    />

    <!-- 階段抵達藏書票紀念卡（等抽屜關閉、角色沿路走到站點後再盛大登場） -->
    <StageKeepsakeModal v-if="canShowGameHud" :ready="activeSheet === null && !isMapWalking" />

    <!-- 賽季到期溫柔結算卡 -->
    <SeasonSettlementModal v-if="canShowGameHud" @open-passport="activeSheet = 'season'" />

    <!-- 寄明信片彈窗 -->
    <PostcardModal v-if="canShowGameHud" :open="isPostcardModalOpen" @close="isPostcardModalOpen = false" />

    <!-- 邀請旅伴彈窗（LINE 直接傳送 ＋ 一鍵複製連結） -->
    <GameBottomSheet
      v-if="canShowGameHud"
      :open="isInviteSheetOpen"
      title="邀請旅伴加入這趟冒險"
      subtitle="傳送連結給對方，對方點開就能直接配對進同一張地圖"
      @close="isInviteSheetOpen = false"
    >
      <div class="space-y-4">
        <div class="rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] p-4 text-center">
          <div class="text-[11px] text-[var(--ink-muted)]">專屬 6 碼邀請碼</div>
          <div
            v-if="space.inviteCode"
            class="font-display text-2xl font-black tracking-[0.25em] text-[var(--ink-primary)] mt-1"
          >
            {{ space.inviteCode }}
          </div>
          <div v-else class="mt-1.5 inline-flex items-center gap-2 text-xs font-bold text-[var(--ink-secondary)]">
            <span class="h-3.5 w-3.5 rounded-full border-2 border-[var(--sage)] border-t-transparent animate-spin" />
            <span>邀請碼產生中，請稍候…</span>
          </div>
        </div>

        <button
          type="button"
          :disabled="!space.inviteCode"
          class="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#06C755] py-3.5 px-4 text-xs font-black text-white cursor-pointer disabled:opacity-45"
          @click="shareInviteViaLine"
        >
          <span>{{ space.inviteCode ? '用 LINE 傳送邀請連結給旅伴' : '邀請碼產生中…' }}</span>
        </button>

        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            :disabled="!space.inviteCode"
            class="btn-tactile w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--ink-primary)] py-3 px-3 text-xs font-bold text-[var(--bg-paper)] cursor-pointer disabled:opacity-45"
            @click="copyInviteCode"
          >
            <span>{{ space.inviteCode ? '複製 6 碼邀請碼' : '請稍候…' }}</span>
          </button>
          <button
            type="button"
            :disabled="!space.inviteCode"
            class="btn-tactile w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] py-3 px-3 text-xs font-bold text-[var(--ink-primary)] cursor-pointer disabled:opacity-45"
            @click="copyInviteLink"
          >
            <span>{{ space.inviteCode ? '複製邀請連結' : '請稍候…' }}</span>
          </button>
        </div>
      </div>
    </GameBottomSheet>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  ArrowLeftRight,
  BookOpen,
  Mail,
  Moon,
  SlidersHorizontal,
  Sun,
  TrendingUp,
  UserPlus
} from 'lucide-vue-next'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { useSupabaseSync } from '~/composables/useSupabaseSync'
import { formatMetricCompact, formatMetricNumber } from '~/utils/formatMetric'
import type { ArrivalAlbumTab, ArrivalGiftItem } from '~/utils/arrivalGifts'
import type { TravelerProfile } from '~/types/wishcraft'

function formatHudGoalSummary(t: TravelerProfile): string {
  if (t.goalType === 'milestone_only') {
    const done = t.stages.filter(s => s.unlocked).length
    return `${done}/${t.stages.length} 站`
  }
  return `${formatMetricCompact(t.currentValue)}→${formatMetricCompact(t.targetValue)}${t.unit}`
}

const {
  appScreen,
  markClientReady,
  activeTab,
  space,
  currentLocalDate,
  seasonDaysUntilStart,
  seasonDaysRemaining,
  isSeasonExpired,
  me,
  partner,
  theme,
  toastMessage,
  shouldOpenInviteModal,
  unreadPostcardCount,
  isCoopCampfireLit,
  showToast,
  toggleTheme
} = useWishcraftStore()

const { authUser, partnerUserId, partnerStatus } = useSupabaseSync()
onMounted(() => { markClientReady() })
const isWaitingForPartner = computed(() => Boolean(authUser.value && !partnerUserId.value))
const canShowGameHud = computed(() => appScreen.value === 'ready')

const WEEKDAYS_ZH = ['週日', '週一', '週二', '週三', '週四', '週五', '週六']
const todayShortLabel = computed(() => {
  const [y, m, d] = (currentLocalDate.value || '').split('-').map(Number)
  if (!y || !m || !d) return ''
  const weekday = WEEKDAYS_ZH[new Date(y, m - 1, d).getDay()] || ''
  return `${m}/${d} ${weekday}`
})

async function copyInviteCode() {
  if (!import.meta.client || !space.value.inviteCode) return
  try {
    await navigator.clipboard.writeText(space.value.inviteCode)
    showToast(`已複製邀請碼：${space.value.inviteCode}`)
  } catch {
    showToast(`邀請碼：${space.value.inviteCode}`)
  }
}

async function copyInviteLink() {
  if (!import.meta.client || !space.value.inviteCode) {
    showToast('尚未產生邀請碼，請稍候重新整理再試')
    return
  }
  const link = `${window.location.origin}/?invite=${space.value.inviteCode}`
  try {
    await navigator.clipboard.writeText(link)
    showToast(`已複製邀請連結（邀請碼 ${space.value.inviteCode}）`)
  } catch {
    showToast(`邀請碼：${space.value.inviteCode}`)
  }
}

function shareInviteViaLine() {
  if (!import.meta.client || !space.value.inviteCode) {
    showToast('尚未產生邀請碼，請稍候重新整理再試')
    return
  }
  const link = `${window.location.origin}/?invite=${space.value.inviteCode}`
  const text = `我開了一趟 WishCraft 雙人目標冒險「${space.value.name}」，快用這個連結加入我的地圖吧！\n${link}\n（邀請碼：${space.value.inviteCode}）`
  window.open(`https://line.me/R/share?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
}

function handleOpenPostcard() {
  if (isWaitingForPartner.value) {
    showToast('旅伴尚未加入，先點右上角邀請對方一起上路吧')
    return
  }
  if (partnerStatus.value === 'left') {
    showToast('旅伴目前已離開這趟旅程，待對方以邀請碼歸位後就能繼續互寄明信片')
    return
  }
  isPostcardModalOpen.value = true
}

type SheetKey = null | 'passport' | 'partner' | 'postcards' | 'journey' | 'season' | 'settings'
const activeSheet = ref<SheetKey>(null)
const albumInitialTab = ref<ArrivalAlbumTab>('postcards')
const albumInitialPostcardFilter = ref<'all' | 'inbox' | 'sent' | 'coupons'>('all')
const sideQuestOrbRef = ref<{ openWithTab: (tab: 'question' | 'challenge') => void } | null>(null)
const isMapWalking = ref(false)
const isPostcardModalOpen = ref(false)

function openAlbumSheet(tab: ArrivalAlbumTab, postcardFilter: 'all' | 'inbox' | 'sent' | 'coupons' = 'all') {
  albumInitialTab.value = tab
  albumInitialPostcardFilter.value = postcardFilter
  activeSheet.value = 'postcards'
}

function handleOpenArrivalGift(gift: ArrivalGiftItem) {
  if (gift.target === 'orb') {
    sideQuestOrbRef.value?.openWithTab(gift.orbTab || 'question')
    return
  }
  openAlbumSheet(gift.albumTab || 'postcards', gift.postcardFilter || 'all')
}
const isInviteSheetOpen = ref(false)

function closePrivatePanels() {
  activeSheet.value = null
  isPostcardModalOpen.value = false
  isInviteSheetOpen.value = false
}

watch(appScreen, screen => {
  if (screen !== 'ready') closePrivatePanels()
}, { flush: 'sync' })

watch(() => authUser.value?.id, (userId, previousUserId) => {
  if (previousUserId && previousUserId !== userId) {
    closePrivatePanels()
  }
}, { flush: 'sync' })

watch(
  [appScreen, shouldOpenInviteModal],
  ([screen, openInvite]) => {
    if (screen === 'ready' && openInvite) {
      isInviteSheetOpen.value = true
      shouldOpenInviteModal.value = false
    }
  },
  { immediate: true }
)

// 若其他元件（如懸浮球、週報按鈕）切換 activeTab，自動同步打開對應抽屜
watch(activeTab, tab => {
  if (tab === 'postcards' || tab === 'journey' || tab === 'settings') {
    activeSheet.value = tab
    activeTab.value = 'map'
  }
})

const meCoreTotal = computed(() => me.value.habits.length)
const meCoreDone = computed(() => me.value.habits.filter(h => h.doneToday).length)
</script>
