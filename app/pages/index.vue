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

    <!-- 輕量純 CSS 投遞／蓋章轉場動畫（取代日常互動的撒彩帶） -->
    <SendFlightEffect />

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

    <!-- 頂部手遊浮動 HUD：白字標題列 ＋ 黃金三欄（左玩家｜中央暖金大字倒數牌｜右玩家） -->
    <header v-if="canShowGameHud" class="pointer-events-none fixed inset-x-0 top-0 z-30 mx-auto max-w-[540px] px-3 pt-2">
      <!-- 第 1 排 · 清晰白字標題列（今日日期 ＋ 冒險名稱 ＋ 右上極簡工具鈕，空間充裕不截字） -->
      <div class="flex items-center justify-between gap-2">
        <button
          type="button"
          class="pointer-events-auto flex flex-1 min-w-0 items-center gap-1.5 py-0.5 text-left text-white [text-shadow:0_1px_5px_rgba(16,28,48,0.68)] cursor-pointer transition-opacity active:opacity-75"
          @click="activeSheet = 'season'"
          title="打開旅程護照與年度總回顧"
        >
          <span
            class="h-1.5 w-1.5 shrink-0 rounded-full shadow-xs"
            :class="isCoopCampfireLit ? 'bg-[#ffe07d] animate-pulse-soft' : 'bg-white/65'"
          />
          <span class="font-display shrink-0 text-xs font-bold tracking-tight">
            {{ todayTitleLabel }}
          </span>
          <span class="opacity-65 shrink-0 text-[11px]">·</span>
          <span class="truncate text-xs font-bold text-white/95">
            {{ space.name }}
          </span>
        </button>

        <div class="pointer-events-auto flex items-center gap-1 shrink-0">
          <button
            type="button"
            class="flex h-6.5 w-6.5 items-center justify-center rounded-full bg-[#182234]/34 border border-white/28 text-white/95 hover:bg-[#182234]/50 shadow-xs cursor-pointer transition-colors"
            :aria-label="theme === 'day' ? '切換夜間模式' : '切換日間模式'"
            @click="toggleTheme"
          >
            <Moon v-if="theme === 'day'" class="h-3.5 w-3.5" />
            <Sun v-else class="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            class="flex h-6.5 w-6.5 items-center justify-center rounded-full bg-[#182234]/34 border border-white/28 text-white/95 hover:bg-[#182234]/50 shadow-xs cursor-pointer transition-colors"
            aria-label="設定與目標後台"
            @click="activeSheet = 'settings'"
          >
            <SlidersHorizontal class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <!-- 第 2 排 · 黃金三欄構圖（左玩家主卡｜中央大字共同倒數牌｜右玩家主卡，高度齊平完全不壓雪山觀景台） -->
      <div class="mt-1.5 flex items-stretch gap-1.5">
        <!-- 左卡：我的進度（點擊開啟今日打卡） -->
        <button
          type="button"
          class="pointer-events-auto flex flex-1 min-w-0 items-center gap-1.5 rounded-2xl bg-[var(--bg-paper)]/95 border border-[var(--border-strong)] border-b-2 px-2 py-1.5 text-left shadow-[0_8px_18px_-8px_rgba(32,24,16,0.28)] cursor-pointer transition-transform active:scale-[0.97]"
          @click="activeSheet = 'passport'"
        >
          <img
            :src="me.avatarImage"
            :alt="me.name"
            class="h-7 w-7 rounded-full object-cover shrink-0 border-2"
            :style="{ borderColor: me.color }"
          />
          <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-1">
              <span class="text-[11px] font-black text-[var(--ink-primary)] truncate">{{ me.name }}</span>
              <span class="font-display text-[11px] font-bold shrink-0" :style="{ color: me.color }">
                {{ Math.round(me.mapProgress) }}%
              </span>
            </div>
            <div class="text-[10px] font-bold text-[var(--ink-secondary)] truncate leading-tight mt-0.5">
              {{ formatHudGoalSummary(me) }}
            </div>
          </div>
        </button>

        <!-- 中央共同倒數計時器（視覺軸心：大字天數＋下方 D-day 錨點，點擊開啟旅程護照） -->
        <button
          type="button"
          class="pointer-events-auto flex shrink-0 min-w-[74px] flex-col items-center justify-center rounded-2xl border border-b-2 px-2 py-1 text-center shadow-[0_8px_18px_-8px_rgba(32,24,16,0.34)] cursor-pointer transition-transform active:scale-[0.96]"
          :class="
            seasonDaysUntilStart > 0
              ? 'bg-gradient-to-b from-[#c7e6f9] to-[#89c7eb] border-[#5299c4] text-[#112333]'
              : !isSeasonExpired && seasonDaysRemaining > 0
                ? 'bg-gradient-to-b from-[#ffe596] to-[#f4c64d] border-[#c99220] text-[#2b1f08]'
                : 'bg-gradient-to-b from-[#e8855f] to-[#d96b43] border-[#a84826] text-white'
          "
          @click="activeSheet = 'season'"
          title="查看本季時間軸與旅程護照"
        >
          <div v-if="seasonCountdownCard.number !== null" class="flex items-baseline justify-center leading-none whitespace-nowrap">
            <span v-if="seasonCountdownCard.prefix" class="text-[9.5px] font-bold mr-0.5 opacity-90">{{ seasonCountdownCard.prefix }}</span>
            <span class="font-display text-[16px] font-extrabold tracking-tight">{{ seasonCountdownCard.number }}</span>
            <span class="text-[9.5px] font-bold ml-0.5">天</span>
          </div>
          <div v-else class="font-display text-[11px] font-bold leading-none whitespace-nowrap">
            {{ seasonCountdownCard.title }}
          </div>
          <div class="font-display text-[9px] font-bold leading-none mt-1 opacity-85 whitespace-nowrap">
            {{ seasonCountdownCard.sublabel }}
          </div>
        </button>

        <!-- 右卡：旅伴進度（未加入時顯示邀請卡） -->
        <button
          v-if="isWaitingForPartner"
          type="button"
          class="pointer-events-auto flex flex-1 min-w-0 items-center gap-1.5 rounded-2xl bg-[var(--bg-paper)]/95 border border-[var(--amber)]/65 border-b-2 px-2 py-1.5 text-left shadow-[0_8px_18px_-8px_rgba(32,24,16,0.28)] cursor-pointer transition-transform active:scale-[0.97]"
          @click="isInviteSheetOpen = true"
        >
          <div class="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--amber-soft)] text-[var(--amber)] shrink-0">
            <UserPlus class="h-3.5 w-3.5" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="text-[11px] font-black text-[var(--terracotta)] truncate">等待旅伴</div>
            <div class="text-[10px] font-bold text-[var(--ink-secondary)] truncate leading-tight mt-0.5">複製邀請碼</div>
          </div>
        </button>

        <button
          v-else
          type="button"
          class="pointer-events-auto flex flex-1 min-w-0 items-center gap-1.5 rounded-2xl bg-[var(--bg-paper)]/95 border border-[var(--border-strong)] border-b-2 px-2 py-1.5 text-left shadow-[0_8px_18px_-8px_rgba(32,24,16,0.28)] cursor-pointer transition-transform active:scale-[0.97]"
          @click="activeSheet = 'partner'"
        >
          <img
            :src="partner.avatarImage"
            :alt="partner.name"
            class="h-7 w-7 rounded-full object-cover shrink-0 border-2"
            :style="{ borderColor: partner.color }"
          />
          <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-1">
              <span class="text-[11px] font-black text-[var(--ink-primary)] truncate">{{ partner.name }}</span>
              <span
                v-if="partnerStatus === 'left'"
                class="rounded-full bg-[var(--bg-paper-soft)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--ink-secondary)] shrink-0"
              >
                已離開
              </span>
              <span v-else class="font-display text-[11px] font-bold shrink-0" :style="{ color: partner.color }">
                {{ Math.round(partner.mapProgress) }}%
              </span>
            </div>
            <div class="text-[10px] font-bold text-[var(--ink-secondary)] truncate leading-tight mt-0.5">
              {{ partnerStatus === 'left' ? '原紀錄已保留' : formatHudGoalSummary(partner) }}
            </div>
          </div>
        </button>
      </div>
    </header>

    <!-- 歲末年度回顧驚喜入口（每年 12/20 ～ 隔年 1/7 每個年份自動送達一次；右側預留空間避開「支線」懸浮球） -->
    <div
      v-if="canShowGameHud && shouldShowAnnualSurpriseBanner"
      class="pointer-events-none fixed bottom-[84px] left-3 right-[78px] sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-30 flex justify-start sm:justify-center"
    >
      <div class="pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ffe596] to-[#f6c851] border border-[#c99220] pl-3 pr-1.5 py-1.5 text-[#2b1f08] shadow-[0_10px_24px_-8px_rgba(32,24,16,0.42)]">
        <button
          type="button"
          class="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-black cursor-pointer"
          @click="openAnnualSurpriseRecap"
        >
          <Sparkles class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{{ annualSurpriseYear }} 年度回顧已送達 · 看海報 ›</span>
        </button>
        <button
          type="button"
          class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2b1f08]/12 text-[#2b1f08]/80 hover:bg-[#2b1f08]/20 cursor-pointer"
          aria-label="關閉年度回顧提醒"
          @click="dismissAnnualSurprise"
        >
          <X class="h-3 w-3" />
        </button>
      </div>
    </div>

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
          ? `${todayTitleLabel} · ${me.goalTitle}`
          : `${todayTitleLabel} · ${me.goalTitle}（${formatMetricNumber(me.currentValue)} → ${formatMetricNumber(me.targetValue)} ${me.unit}）`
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
      <SeasonPassportView :initial-tab="seasonSheetInitialTab" :initial-recap-year="seasonSheetInitialYear" />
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
  Sparkles,
  Sun,
  TrendingUp,
  UserPlus,
  X
} from 'lucide-vue-next'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { useSupabaseSync } from '~/composables/useSupabaseSync'
import { formatMetricCompact, formatMetricNumber } from '~/utils/formatMetric'
import { getAnnualRecapSurpriseYear } from '~/utils/annualRecapPoster'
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
  availableRecapYears,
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
const todayTitleLabel = computed(() => {
  const [y, m, d] = (currentLocalDate.value || '').split('-').map(Number)
  if (!y || !m || !d) return ''
  const weekday = WEEKDAYS_ZH[new Date(y, m - 1, d).getDay()] || ''
  return `${y}/${m}/${d} ${weekday}`
})

function formatFullDateLabel(isoDate?: string): string {
  const [y, m, d] = (isoDate || '').split('-').map(Number)
  if (!y || !m || !d) return ''
  return `${y}/${m}/${d}`
}

const seasonCountdownCard = computed<{ prefix: string; number: number | null; title: string; sublabel: string }>(() => {
  if (seasonDaysUntilStart.value > 0) {
    const startDate = formatFullDateLabel(space.value.seasonStartDate)
    return {
      prefix: '距啟程',
      number: seasonDaysUntilStart.value,
      title: '',
      sublabel: startDate ? `${startDate} 出發` : '即將出發'
    }
  }
  if (seasonDaysRemaining.value > 0) {
    const endDate = formatFullDateLabel(space.value.seasonEndDate)
    return {
      prefix: '倒數',
      number: seasonDaysRemaining.value,
      title: '',
      sublabel: endDate ? `至 ${endDate}` : '倒數中'
    }
  }
  if (isSeasonExpired.value) {
    return { prefix: '', number: null, title: '可結算', sublabel: '點擊回顧' }
  }
  return { prefix: '', number: null, title: '最後一天', sublabel: '今日截止' }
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
const seasonSheetInitialTab = ref<'seasons' | 'recap'>('seasons')
const seasonSheetInitialYear = ref('')
const dismissedAnnualSurpriseYears = ref<string[]>([])

const annualSurpriseYear = computed(() =>
  getAnnualRecapSurpriseYear(currentLocalDate.value, availableRecapYears.value)
)

const shouldShowAnnualSurpriseBanner = computed(() => {
  const yr = annualSurpriseYear.value
  if (!yr || activeSheet.value !== null) return false
  if (dismissedAnnualSurpriseYears.value.includes(yr)) return false
  if (import.meta.client) {
    try {
      if (localStorage.getItem(`wishcraft_annual_recap_seen_${yr}`) === '1') return false
    } catch {
      // ignore storage access errors
    }
  }
  return true
})

function dismissAnnualSurprise() {
  const yr = annualSurpriseYear.value
  if (!yr) return
  if (!dismissedAnnualSurpriseYears.value.includes(yr)) {
    dismissedAnnualSurpriseYears.value = [...dismissedAnnualSurpriseYears.value, yr]
  }
  if (import.meta.client) {
    try {
      localStorage.setItem(`wishcraft_annual_recap_seen_${yr}`, '1')
    } catch {
      // ignore
    }
  }
}

function openAnnualSurpriseRecap() {
  const yr = annualSurpriseYear.value || ''
  dismissAnnualSurprise()
  seasonSheetInitialTab.value = 'recap'
  seasonSheetInitialYear.value = yr
  activeSheet.value = 'season'
}

watch(activeSheet, next => {
  if (next === null) {
    seasonSheetInitialTab.value = 'seasons'
    seasonSheetInitialYear.value = ''
  }
})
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
    if (screen === 'ready' && import.meta.client) {
      const preview = new URLSearchParams(window.location.search).get('recapPreview')
      if (preview === 'multi5' && activeSheet.value !== 'season') {
        seasonSheetInitialTab.value = 'recap'
        activeSheet.value = 'season'
      }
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
