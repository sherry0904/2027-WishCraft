<template>
  <div class="space-y-5 pb-4">
    <!-- 頂部雙頁籤：旅程篇章 / 年度總回顧 -->
    <div class="grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--bg-paper-soft)] p-1 border border-[var(--border-warm)]">
      <button
        type="button"
        class="inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold cursor-pointer transition-colors"
        :class="
          passportTab === 'seasons'
            ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]'
            : 'text-[var(--ink-secondary)]'
        "
        @click="passportTab = 'seasons'"
      >
        <Compass class="h-3.5 w-3.5" />
        <span>旅程篇章</span>
      </button>
      <button
        type="button"
        class="inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold cursor-pointer transition-colors"
        :class="
          passportTab === 'recap'
            ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]'
            : 'text-[var(--ink-secondary)]'
        "
        @click="passportTab = 'recap'"
      >
        <Sparkles class="h-3.5 w-3.5" />
        <span>{{ selectedRecap.year }} 年度總回顧</span>
      </button>
    </div>

    <!-- ============ 分頁 1：進行中賽季 ＋ 開啟下一季 ＋ 走過的旅途篇章 ============ -->
    <template v-if="passportTab === 'seasons'">
      <!-- 進行中賽季卡片 -->
      <section class="rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] p-4 space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <span class="rounded-full bg-[var(--sage)] px-2.5 py-0.5 text-[10px] font-black text-white">
            進行中 · 第 {{ space.seasonNumber }} 季
          </span>
          <span class="font-display text-xs font-bold text-[var(--terracotta)]">
            {{
              seasonDaysUntilStart > 0
                ? `距啟程還有 ${seasonDaysUntilStart} 天`
                : seasonDaysRemaining > 0
                  ? `剩 ${seasonDaysRemaining} 天`
                  : isSeasonExpired
                    ? '已抵達結算日'
                    : '最後 1 天（今日截止）'
            }}
          </span>
        </div>

        <div>
          <h3 class="text-base font-black text-[var(--ink-primary)]">{{ space.name }}</h3>
          <div class="font-display text-[11px] text-[var(--ink-muted)] mt-0.5">
            {{ space.seasonStartDate }} — {{ space.seasonEndDate }}
          </div>
        </div>

        <!-- 雙方目前里程 -->
        <div class="space-y-2">
          <div class="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-3 py-2.5 flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <img :src="me.avatarImage" :alt="me.name" class="h-7 w-7 rounded-full object-cover border" :style="{ borderColor: me.color }" />
              <div class="min-w-0">
                <div class="text-xs font-black text-[var(--ink-primary)] truncate">{{ me.name }} · {{ me.goalTitle }}</div>
                <div class="text-[11px] text-[var(--ink-secondary)]">
                  {{ me.goalType === 'milestone_only' ? `已解鎖 ${meUnlockedStages}/5 站` : `${me.startValue} → ${me.currentValue} ${me.unit}（目標 ${me.targetValue}）` }}
                </div>
              </div>
            </div>
            <span class="font-display text-xs font-black shrink-0" :style="{ color: me.color }">
              {{ Math.round(me.mapProgress) }}%
            </span>
          </div>

          <div
            v-if="!isWaitingForPartner"
            class="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-3 py-2.5 flex items-center justify-between gap-2"
          >
            <div class="flex items-center gap-2 min-w-0">
              <img :src="partner.avatarImage" :alt="partner.name" class="h-7 w-7 rounded-full object-cover border" :style="{ borderColor: partner.color }" />
              <div class="min-w-0">
                <div class="text-xs font-black text-[var(--ink-primary)] truncate">{{ partner.name }} · {{ partner.goalTitle }}</div>
                <div class="text-[11px] text-[var(--ink-secondary)]">
                  {{ partner.goalType === 'milestone_only' ? `已解鎖 ${partnerUnlockedStages}/5 站` : `${partner.startValue} → ${partner.currentValue} ${partner.unit}（目標 ${partner.targetValue}）` }}
                </div>
              </div>
            </div>
            <span class="font-display text-xs font-black shrink-0" :style="{ color: partner.color }">
              {{ Math.round(partner.mapProgress) }}%
            </span>
          </div>
        </div>

        <div class="rounded-xl border border-dashed border-[var(--border-strong)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
          本季慶功心願：<span class="font-bold text-[var(--ink-primary)]">{{ space.sharedWish }}</span>
        </div>

        <div class="flex items-center gap-2 pt-1">
          <button
            type="button"
            class="btn-tactile flex-1 rounded-2xl bg-[var(--sage)] py-2.5 px-3 text-xs font-black text-white cursor-pointer"
            @click="openNextSeasonForm"
          >
            蓋上旅途印章，啟程第 {{ space.seasonNumber + 1 }} 季
          </button>
          <button
            type="button"
            class="shrink-0 whitespace-nowrap rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-strong)] py-2.5 px-3 text-xs font-bold text-[var(--ink-secondary)] cursor-pointer"
            @click="extendCurrentSeason(14)"
          >
            延長 14 天
          </button>
        </div>
      </section>

      <!-- 開啟下一季表單（展開式，延續目前數值或換全新目標同畫面完成） -->
      <section
        v-if="showNextSeasonForm"
        class="rounded-2xl bg-[var(--bg-paper)] border-2 border-[var(--sage)] p-4 space-y-3.5"
      >
        <div class="flex items-center justify-between gap-2">
          <div>
            <h4 class="text-sm font-black text-[var(--ink-primary)]">啟程第 {{ space.seasonNumber + 1 }} 季旅途</h4>
            <p class="text-[11px] text-[var(--ink-secondary)] mt-0.5">
              明信片、支線、互動卡、許願池、微習慣積分與體重曲線都會完整保留。
            </p>
          </div>
          <button
            type="button"
            class="text-xs font-bold text-[var(--ink-muted)] cursor-pointer"
            @click="showNextSeasonForm = false"
          >
            取消
          </button>
        </div>

        <div class="space-y-3">
          <div>
            <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">新一季名稱</label>
            <input
              v-model="nextForm.nextName"
              type="text"
              placeholder="例如：第二季：夏日續航"
              class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3 py-2 text-xs font-bold text-[var(--ink-primary)]"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">新一季慶功心願</label>
            <input
              v-model="nextForm.nextSharedWish"
              type="text"
              placeholder="例如：一起去台南兩天一夜吃美食"
              class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3 py-2 text-xs text-[var(--ink-primary)]"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1.5">本季旅程區間（可快選天數或自訂起訖）</label>
            <div class="flex flex-wrap gap-1.5 mb-2">
              <button
                v-for="preset in durationPresets"
                :key="preset.label"
                type="button"
                class="rounded-full px-2.5 py-1 text-[11px] font-bold border cursor-pointer transition-colors"
                :class="
                  nextForm.nextEndDate === preset.date
                    ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
                    : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
                "
                @click="nextForm.nextEndDate = preset.date"
              >
                {{ preset.label }}
              </button>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[10px] text-[var(--ink-muted)] mb-1">開始日期</label>
                <input
                  v-model="nextForm.nextStartDate"
                  type="date"
                  class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-2.5 py-2 text-xs font-display text-[var(--ink-primary)]"
                />
              </div>
              <div>
                <label class="block text-[10px] text-[var(--ink-muted)] mb-1">結束日期</label>
                <input
                  v-model="nextForm.nextEndDate"
                  type="date"
                  :min="nextForm.nextStartDate"
                  class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-2.5 py-2 text-xs font-display text-[var(--ink-primary)]"
                />
              </div>
            </div>
            <div class="mt-1.5 text-[11px] text-[var(--ink-secondary)] font-display">
              <span v-if="nextSeasonDateCheck.valid">
                區間：{{ nextForm.nextStartDate }} ～ {{ nextForm.nextEndDate }}（共 {{ nextSeasonDateCheck.days }} 天）
              </span>
              <span v-else class="text-[var(--terracotta)] font-bold">
                {{ nextSeasonDateCheck.error }}
              </span>
            </div>
          </div>

          <!-- 選擇新一季共同旅行目的地（可放大預覽，開季後鎖定直到再下一季） -->
          <div class="pt-1">
            <MapThemePicker
              v-model="nextForm.nextMapTheme"
              label="選擇新一季旅行目的地"
            />
          </div>

          <div class="pt-2 border-t border-[var(--border-warm)] space-y-2.5">
            <label class="block text-[11px] font-bold text-[var(--ink-secondary)]">
              我的新一季目標（可再次挑戰過往目標，或換全新類型）
            </label>

            <!-- ↻ 再次挑戰過往目標快捷膠囊（帶入一致名稱與單位，年底自動合併統計） -->
            <div v-if="rematchGoalPresets.length > 0" class="rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] p-2.5 space-y-1.5">
              <div class="flex items-center justify-between gap-2 text-[10.5px] font-bold text-[var(--ink-secondary)]">
                <span>↻ 再次挑戰過往目標</span>
                <span class="text-[9.5px] text-[var(--ink-muted)]">同名同單位 · 年底自動合併</span>
              </div>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="preset in rematchGoalPresets"
                  :key="preset.key"
                  type="button"
                  class="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold border cursor-pointer transition-colors"
                  :class="
                    activeRematchKey === preset.key
                      ? 'bg-[var(--terracotta)] text-white border-[var(--terracotta)]'
                      : 'bg-[var(--bg-paper)] text-[var(--ink-primary)] border-[var(--border-strong)] hover:border-[var(--terracotta)]/60'
                  "
                  @click="applyRematchGoal(preset)"
                >
                  <span>{{ preset.goalTitle }}</span>
                  <span v-if="preset.unit" class="opacity-75 text-[10px]">({{ preset.unit }})</span>
                </button>
              </div>
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <button
                v-for="gt in goalTypes"
                :key="gt.key"
                type="button"
                class="rounded-xl py-2 px-1.5 text-center text-[11px] font-bold border cursor-pointer"
                :class="
                  nextForm.goalType === gt.key
                    ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
                    : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
                "
                @click="nextForm.goalType = gt.key"
              >
                {{ gt.label }}
              </button>
            </div>

            <input
              v-model="nextForm.goalTitle"
              type="text"
              placeholder="目標名稱（例如：再減 3 公斤、完成作品集）"
              class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3 py-2 text-xs font-bold text-[var(--ink-primary)]"
            />

            <div v-if="nextForm.goalType !== 'milestone_only'" class="grid grid-cols-3 gap-2">
              <div>
                <label class="block text-[10px] text-[var(--ink-muted)] mb-1">起點數值</label>
                <input
                  v-model.number="nextForm.startValue"
                  type="number"
                  step="0.1"
                  class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-2.5 py-2 text-xs font-display font-bold"
                />
              </div>
              <div>
                <label class="block text-[10px] text-[var(--ink-muted)] mb-1">本季目標</label>
                <input
                  v-model.number="nextForm.targetValue"
                  type="number"
                  step="0.1"
                  class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-2.5 py-2 text-xs font-display font-bold"
                />
              </div>
              <div>
                <label class="block text-[10px] text-[var(--ink-muted)] mb-1">單位</label>
                <input
                  v-model="nextForm.unit"
                  type="text"
                  maxlength="6"
                  class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-2.5 py-2 text-xs font-bold"
                />
              </div>
            </div>

            <div v-else class="space-y-1.5">
              <div v-for="(_, idx) in nextForm.customMilestoneTitles" :key="idx" class="flex items-center gap-2">
                <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bg-paper-soft)] font-display text-[11px] font-bold text-[var(--ink-secondary)]">
                  {{ idx + 1 }}
                </span>
                <input
                  v-model="nextForm.customMilestoneTitles[idx]"
                  type="text"
                  :placeholder="`第 ${idx + 1} 站名稱`"
                  class="flex-1 rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            class="btn-tactile w-full rounded-2xl bg-[var(--sage)] py-3 text-xs font-black text-white cursor-pointer"
            @click="confirmStartNextSeason"
          >
            蓋上第 {{ space.seasonNumber }} 季印章，正式啟程
          </button>
        </div>
      </section>

      <!-- 走過的旅途篇章（歷史賽季紀錄） -->
      <section class="space-y-2.5">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-black text-[var(--ink-secondary)]">
            走過的旅途篇章（{{ seasonHistory.length }} 季）
          </h4>
        </div>

        <div
          v-if="seasonHistory.length === 0"
          class="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-paper-soft)]/60 p-5 text-center space-y-1"
        >
          <div class="text-xs font-bold text-[var(--ink-primary)]">目前正在走你們的第 1 季旅途</div>
          <p class="text-[11px] text-[var(--ink-secondary)]">
            每季結算蓋章後，當時的目標里程與慶功心願都會永久收錄在這裡。
          </p>
        </div>

        <article
          v-for="rec in seasonHistory"
          :key="rec.id"
          class="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-warm)] p-4 space-y-2.5"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-black text-[var(--ink-primary)]">
              第 {{ rec.number }} 季 · {{ rec.name }}
            </span>
            <span class="font-display text-[10px] text-[var(--ink-muted)]">
              {{ rec.startDate }} — {{ rec.endDate }}
            </span>
          </div>

          <div class="space-y-1 text-[11px] text-[var(--ink-secondary)]">
            <div v-if="rec.players.A">
              <span class="font-bold" :style="{ color: rec.players.A.color }">{{ rec.players.A.name }}</span>：
              {{ rec.players.A.goalTitle }}
              <span class="font-display">
                （{{ rec.players.A.goalType === 'milestone_only' ? `${rec.players.A.unlockedStages}/5 站` : `${rec.players.A.startValue}→${rec.players.A.endValue}${rec.players.A.unit}` }} · {{ rec.players.A.progress }}%）
              </span>
            </div>
            <div v-if="rec.players.B">
              <span class="font-bold" :style="{ color: rec.players.B.color }">{{ rec.players.B.name }}</span>：
              {{ rec.players.B.goalTitle }}
              <span class="font-display">
                （{{ rec.players.B.goalType === 'milestone_only' ? `${rec.players.B.unlockedStages}/5 站` : `${rec.players.B.startValue}→${rec.players.B.endValue}${rec.players.B.unit}` }} · {{ rec.players.B.progress }}%）
              </span>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-warm)]">
            <div class="text-[11px] text-[var(--ink-secondary)] truncate">
              慶功心願：<span class="font-bold text-[var(--ink-primary)]">{{ rec.sharedWish }}</span>
            </div>
            <button
              type="button"
              class="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold border cursor-pointer transition-colors"
              :class="
                rec.wishFulfilled
                  ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                  : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-strong)]'
              "
              @click="toggleSeasonWishFulfilled(rec.id)"
            >
              {{ rec.wishFulfilled ? `✓ 已實現 · ${rec.wishFulfilledAt}` : '標記已實現' }}
            </button>
          </div>
        </article>
      </section>
    </template>

    <!-- ============ 分頁 2：年度總回顧（支援跨年年份切換） ============ -->
    <template v-else>
      <section class="rounded-3xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] p-5 space-y-4">
        <div v-if="displayRecapYears.length > 1" class="flex items-center justify-center gap-1.5">
          <button
            v-for="yr in displayRecapYears"
            :key="yr"
            type="button"
            class="rounded-full px-3 py-1 font-display text-xs font-bold border cursor-pointer transition-colors"
            :class="
              selectedRecapYear === yr
                ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
                : 'bg-[var(--bg-paper)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
            "
            @click="selectedRecapYear = yr"
          >
            {{ yr }} 年
          </button>
        </div>

        <div
          v-if="isMultiPreviewMode"
          class="rounded-2xl bg-[var(--amber-soft)] border border-[var(--amber)]/45 px-3 py-2 text-[11px] font-bold text-[var(--ink-primary)] text-center"
        >
          ✦ 跨年度＆多季範例預覽（可點上方「2027 年 / 2026 年」切換，不動真實資料）
        </div>

        <div class="text-center space-y-1.5 pb-3 border-b border-[var(--border-warm)]">
          <span class="inline-block rounded-full bg-[var(--ink-primary)] text-[var(--bg-paper)] px-3 py-0.5 font-display text-[10px] font-bold tracking-widest">
            {{ selectedRecap.year }} ANNUAL RECAP
          </span>
          <h3 class="text-base font-black text-[var(--ink-primary)] pt-1">
            這一年，你們並肩走了 {{ selectedRecap.totalSeasons }} 個賽季
          </h3>
          <div class="inline-flex items-center gap-1.5 rounded-full bg-[var(--amber-soft)] border border-[var(--amber)]/45 px-3 py-1 text-[11px] font-black text-[var(--ink-primary)]">
            <span>✦ {{ annualDuoTitle.title }}</span>
          </div>
          <p class="text-[11px] text-[var(--ink-secondary)]">
            {{ annualDuoTitle.subtitle }}
          </p>
        </div>

        <div class="grid gap-2.5" :class="isWaitingForPartner && !isMultiPreviewMode ? 'grid-cols-1' : 'grid-cols-2'">
          <div class="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-warm)] p-3.5 flex flex-col justify-between gap-2">
            <div class="space-y-1">
              <div class="text-[11px] font-bold" :style="{ color: selectedRecap.playerA.color }">
                {{ selectedRecap.playerA.name }} · 全年累積
              </div>
              <div
                class="font-display font-black text-[var(--ink-primary)] leading-snug"
                :class="selectedRecap.playerA.highlights.length > 1 ? 'text-[14px]' : 'text-lg'"
              >
                {{ selectedRecap.playerA.headline }}
              </div>
              <ul v-if="selectedRecap.playerA.highlights.length > 1" class="space-y-0.5 pt-0.5">
                <li
                  v-for="(line, i) in selectedRecap.playerA.highlights.slice(0, 4)"
                  :key="i"
                  class="text-[10.5px] font-semibold text-[var(--ink-secondary)] leading-snug"
                >
                  • {{ line }}
                </li>
              </ul>
              <div v-else class="text-[11px] text-[var(--ink-secondary)] leading-snug">
                {{ selectedRecap.playerA.detailShort }}
              </div>
            </div>
            <div>
              <span class="inline-block rounded-full bg-[var(--bg-paper-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--ink-secondary)]">
                共解鎖 {{ selectedRecap.playerA.unlockedStages }} 站
              </span>
            </div>
          </div>

          <div
            v-if="!isWaitingForPartner || isMultiPreviewMode"
            class="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-warm)] p-3.5 flex flex-col justify-between gap-2"
          >
            <div class="space-y-1">
              <div class="text-[11px] font-bold" :style="{ color: selectedRecap.playerB.color }">
                {{ selectedRecap.playerB.name }} · 全年累積
              </div>
              <div
                class="font-display font-black text-[var(--ink-primary)] leading-snug"
                :class="selectedRecap.playerB.highlights.length > 1 ? 'text-[14px]' : 'text-lg'"
              >
                {{ selectedRecap.playerB.headline }}
              </div>
              <ul v-if="selectedRecap.playerB.highlights.length > 1" class="space-y-0.5 pt-0.5">
                <li
                  v-for="(line, i) in selectedRecap.playerB.highlights.slice(0, 4)"
                  :key="i"
                  class="text-[10.5px] font-semibold text-[var(--ink-secondary)] leading-snug"
                >
                  • {{ line }}
                </li>
              </ul>
              <div v-else class="text-[11px] text-[var(--ink-secondary)] leading-snug">
                {{ selectedRecap.playerB.detailShort }}
              </div>
            </div>
            <div>
              <span class="inline-block rounded-full bg-[var(--bg-paper-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--ink-secondary)]">
                共解鎖 {{ selectedRecap.playerB.unlockedStages }} 站
              </span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-4 gap-1.5 text-center">
          <div class="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-warm)] py-2.5 px-1">
            <div class="font-display text-base font-black text-[var(--ink-primary)]">{{ selectedRecap.totalPostcards }}</div>
            <div class="text-[10px] text-[var(--ink-secondary)]">明信片</div>
          </div>
          <div class="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-warm)] py-2.5 px-1">
            <div class="font-display text-base font-black text-[var(--ink-primary)]">{{ selectedRecap.totalSideQuests }}</div>
            <div class="text-[10px] text-[var(--ink-secondary)]">支線回憶</div>
          </div>
          <div class="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-warm)] py-2.5 px-1">
            <div class="font-display text-base font-black text-[var(--ink-primary)]">{{ selectedRecap.totalInteractionCards }}</div>
            <div class="text-[10px] text-[var(--ink-secondary)]">互動卡</div>
          </div>
          <div class="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-warm)] py-2.5 px-1">
            <div class="font-display text-base font-black text-[var(--sage)]">{{ selectedRecap.totalFulfilledWishes }}</div>
            <div class="text-[10px] text-[var(--ink-secondary)]">心願實現</div>
          </div>
        </div>

        <button
          type="button"
          class="btn-tactile w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--terracotta)] py-3 text-xs font-black text-white cursor-pointer"
          @click="isPosterModalOpen = true"
        >
          <Sparkles class="h-4 w-4" />
          <span>生成 {{ selectedRecap.year }} 年度紀念海報（9:16 存相簿）</span>
        </button>
      </section>

      <AnnualPosterModal
        :open="isPosterModalOpen"
        :poster-input="annualPosterInput"
        @close="isPosterModalOpen = false"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { Compass, Sparkles } from 'lucide-vue-next'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { buildSeasonDurationPresets, getDaysBetween, getLocalToday, getSmartSeasonEndDate, isValidLocalDate, validateSeasonDateRange } from '~/utils/seasonDate'
import { useSupabaseSync } from '~/composables/useSupabaseSync'
import { GOAL_TYPE_OPTIONS } from '~/config/goalTypes'
import { getMapTheme } from '~/config/mapThemes'
import {
  buildGoalCanonicalKey,
  buildRematchGoalPresets,
  pickAnnualDuoTitle,
  summarizeAnnualPlayerSeasons,
  type AnnualPosterInput,
  type RematchGoalPreset
} from '~/utils/annualRecapPoster'
import type { GoalType } from '~/types/wishcraft'

const props = withDefaults(
  defineProps<{
    initialTab?: 'seasons' | 'recap'
    initialRecapYear?: string
  }>(),
  {
    initialTab: 'seasons',
    initialRecapYear: ''
  }
)

const {
  space,
  mapStyle,
  activePlayerId,
  seasonHistory,
  seasonDaysUntilStart,
  seasonDaysRemaining,
  isSeasonExpired,
  availableRecapYears,
  getAnnualRecapForYear,
  me,
  partner,
  extendCurrentSeason,
  settleAndStartNextSeason,
  toggleSeasonWishFulfilled
} = useWishcraftStore()

const { authUser, partnerUserId } = useSupabaseSync()
const isWaitingForPartner = computed(() => Boolean(authUser.value && !partnerUserId.value))

const passportTab = ref<'seasons' | 'recap'>(props.initialTab)
const showNextSeasonForm = ref(false)
const isPosterModalOpen = ref(false)
const selectedRecapYear = ref(props.initialRecapYear || availableRecapYears.value[0] || getLocalToday().slice(0, 4))

watch(
  () => props.initialTab,
  tab => {
    passportTab.value = tab
  }
)

watch(
  () => props.initialRecapYear,
  yr => {
    if (yr && availableRecapYears.value.includes(yr)) {
      selectedRecapYear.value = yr
    }
  }
)

watch(availableRecapYears, years => {
  if (years.length > 0 && !years.includes(selectedRecapYear.value)) {
    selectedRecapYear.value = years[0]
  }
})

const isMultiPreviewMode = computed(() => {
  if (!import.meta.client) return false
  return new URLSearchParams(window.location.search).get('recapPreview') === 'multi5'
})

const displayRecapYears = computed(() =>
  isMultiPreviewMode.value ? ['2027', '2026'] : availableRecapYears.value
)

watch(
  displayRecapYears,
  years => {
    if (years.length > 0 && !years.includes(selectedRecapYear.value)) {
      selectedRecapYear.value = years[0]
    }
  },
  { immediate: true }
)

const selectedRecap = computed(() => {
  if (isMultiPreviewMode.value) {
    if (selectedRecapYear.value === '2027') {
      const playerA2027 = summarizeAnnualPlayerSeasons([
        { goalTitle: '晨間慢跑', goalType: 'accumulate', startValue: 0, endValue: 75, unit: 'km', unlockedStages: 5 },
        { goalTitle: '晨間慢跑', goalType: 'accumulate', startValue: 0, endValue: 65, unit: 'km', unlockedStages: 4 }
      ])
      const playerB2027 = summarizeAnnualPlayerSeasons([
        { goalTitle: '日文檢定 N3', goalType: 'milestone_only', startValue: 0, endValue: 100, unit: '', unlockedStages: 5 },
        { goalTitle: '存旅遊基金', goalType: 'accumulate', startValue: 0, endValue: 25000, unit: '元', unlockedStages: 4 }
      ])
      return {
        year: '2027',
        totalSeasons: 2,
        seasonNames: ['2027 新年楓紅開跑', '盛夏森林長跑'],
        mapThemeIds: ['autumn', 'fresh'],
        playerA: { ...playerA2027, name: me.value.name || 'Partner', color: me.value.color || '#d96b43' },
        playerB: { ...playerB2027, name: partner.value.name || 'Tester', color: partner.value.color || '#4a8db7' },
        totalUnlockedStages: playerA2027.unlockedStages + playerB2027.unlockedStages,
        totalPostcards: 11,
        totalSideQuests: 14,
        totalInteractionCards: 6,
        totalFulfilledWishes: 1,
        fulfilledWishTitles: ['北海道夏日自駕避暑之旅']
      }
    }
    const playerASummary = summarizeAnnualPlayerSeasons([
      { goalTitle: '深度閱讀', goalType: 'accumulate', startValue: 0, endValue: 10, unit: '本', unlockedStages: 5 },
      { goalTitle: '晨間慢跑', goalType: 'accumulate', startValue: 0, endValue: 80, unit: 'km', unlockedStages: 4 },
      { goalTitle: '深度閱讀', goalType: 'accumulate', startValue: 0, endValue: 12, unit: '本', unlockedStages: 5 },
      { goalTitle: '河濱騎車', goalType: 'accumulate', startValue: 0, endValue: 120, unit: 'km', unlockedStages: 4 },
      { goalTitle: '健康減重', goalType: 'weight_loss', startValue: 72, endValue: 68, unit: 'kg', unlockedStages: 4 }
    ])
    const playerBSummary = summarizeAnnualPlayerSeasons([
      { goalTitle: '健康減重', goalType: 'weight_loss', startValue: 65, endValue: 62, unit: 'kg', unlockedStages: 4 },
      { goalTitle: '存旅遊基金', goalType: 'accumulate', startValue: 0, endValue: 15000, unit: '元', unlockedStages: 5 },
      { goalTitle: '健康減重', goalType: 'weight_loss', startValue: 62, endValue: 60, unit: 'kg', unlockedStages: 4 },
      { goalTitle: '存旅遊基金', goalType: 'accumulate', startValue: 0, endValue: 20000, unit: '元', unlockedStages: 5 },
      { goalTitle: '健康減重', goalType: 'weight_loss', startValue: 60, endValue: 58.5, unit: 'kg', unlockedStages: 3 }
    ])
    return {
      year: '2026',
      totalSeasons: 5,
      seasonNames: ['春季森林遠征', '初夏楓紅跑旅', '盛夏沙漠閱讀', '秋日河濱騎行', '冬日輕盈衝刺'],
      mapThemeIds: ['fresh', 'autumn', 'desert'],
      playerA: { ...playerASummary, name: me.value.name || 'Partner', color: me.value.color || '#d96b43' },
      playerB: { ...playerBSummary, name: partner.value.name || 'Tester', color: partner.value.color || '#4a8db7' },
      totalUnlockedStages: playerASummary.unlockedStages + playerBSummary.unlockedStages,
      totalPostcards: 24,
      totalSideQuests: 18,
      totalInteractionCards: 9,
      totalFulfilledWishes: 3,
      fulfilledWishTitles: ['京都楓葉溫泉五日遊', '一起吃頓慶功燒肉大餐', '週末看海露營微旅行']
    }
  }
  return getAnnualRecapForYear(selectedRecapYear.value)
})
const annualDuoTitle = computed(() =>
  pickAnnualDuoTitle({
    totalSeasons: selectedRecap.value.totalSeasons,
    totalPostcards: selectedRecap.value.totalPostcards,
    totalSideQuests: selectedRecap.value.totalSideQuests,
    totalInteractionCards: selectedRecap.value.totalInteractionCards,
    totalFulfilledWishes: selectedRecap.value.totalFulfilledWishes,
    totalUnlockedStages: selectedRecap.value.totalUnlockedStages
  })
)

const annualPosterInput = computed<AnnualPosterInput>(() => {
  const visitedIds =
    selectedRecap.value.mapThemeIds.length > 0
      ? selectedRecap.value.mapThemeIds
      : [space.value.mapTheme || mapStyle.value || 'fresh']
  const visitedThemes = visitedIds.map(id => getMapTheme(id))
  const primaryTheme = visitedThemes[visitedThemes.length - 1] || getMapTheme('fresh')
  return {
    year: selectedRecap.value.year,
    spaceName: space.value.name,
    mapImage: primaryTheme.image,
    mapThemeName: primaryTheme.name,
    mapImages: visitedThemes.map(t => t.image),
    mapThemeNames: visitedThemes.map(t => t.name),
    totalSeasons: selectedRecap.value.totalSeasons,
    seasonNames: selectedRecap.value.seasonNames,
    isWaitingForPartner: isWaitingForPartner.value && !isMultiPreviewMode.value,
    playerA: {
      name: selectedRecap.value.playerA.name,
      color: selectedRecap.value.playerA.color,
      avatarImage: me.value.avatarImage,
      headline: selectedRecap.value.playerA.headline,
      detail: selectedRecap.value.playerA.detailShort,
      highlights: selectedRecap.value.playerA.highlights,
      unlockedStages: selectedRecap.value.playerA.unlockedStages
    },
    playerB:
      isWaitingForPartner.value && !isMultiPreviewMode.value
        ? undefined
        : {
            name: selectedRecap.value.playerB.name,
            color: selectedRecap.value.playerB.color,
            avatarImage: partner.value.avatarImage,
            headline: selectedRecap.value.playerB.headline,
            detail: selectedRecap.value.playerB.detailShort,
            highlights: selectedRecap.value.playerB.highlights,
            unlockedStages: selectedRecap.value.playerB.unlockedStages
          },
    totalPostcards: selectedRecap.value.totalPostcards,
    totalSideQuests: selectedRecap.value.totalSideQuests,
    totalInteractionCards: selectedRecap.value.totalInteractionCards,
    totalFulfilledWishes: selectedRecap.value.totalFulfilledWishes,
    totalUnlockedStages: selectedRecap.value.totalUnlockedStages,
    fulfilledWishTitles: selectedRecap.value.fulfilledWishTitles,
    sharedWishFallback: space.value.sharedWish
  }
})

const meUnlockedStages = computed(() => me.value.stages.filter(s => s.unlocked).length)
const partnerUnlockedStages = computed(() => partner.value.stages.filter(s => s.unlocked).length)

const goalTypes: { key: GoalType; label: string }[] = GOAL_TYPE_OPTIONS.map(opt => ({
  key: opt.id,
  label: opt.label
}))

const nextForm = reactive({
  nextName: '',
  nextSharedWish: '',
  nextMapTheme: 'fresh',
  nextStartDate: getLocalToday(),
  nextEndDate: getSmartSeasonEndDate(getLocalToday(), 90),
  goalType: me.value.goalType as GoalType,
  goalTitle: me.value.goalTitle,
  startValue: me.value.currentValue,
  targetValue: me.value.targetValue,
  unit: me.value.unit,
  customMilestoneTitles: ['啟動準備', '完成初稿', '做出第一個成品', '細節打磨', '正式發表']
})

const durationPresets = computed(() => buildSeasonDurationPresets(nextForm.nextStartDate || getLocalToday()))
const nextSeasonDateCheck = computed(() => validateSeasonDateRange(nextForm.nextStartDate, nextForm.nextEndDate))

watch(
  () => nextForm.nextStartDate,
  (nextStart, prevStart) => {
    if (!isValidLocalDate(nextStart) || !isValidLocalDate(prevStart) || nextStart === prevStart) return
    const prevSpan = nextForm.nextEndDate ? getDaysBetween(prevStart, nextForm.nextEndDate) : 90
    const safeSpan = prevSpan > 0 ? prevSpan : 90
    nextForm.nextEndDate = getSmartSeasonEndDate(nextStart, safeSpan)
  }
)

const rematchGoalPresets = computed(() => {
  const slot = activePlayerId.value
  const currentSnap = {
    goalTitle: me.value.goalTitle,
    goalType: me.value.goalType,
    startValue: me.value.startValue,
    endValue: me.value.currentValue,
    targetValue: me.value.targetValue,
    unit: me.value.unit,
    unlockedStages: me.value.stages.filter(s => s.unlocked).length
  }
  const pastSnaps = seasonHistory.value
    .map(s => s.players[slot])
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
  return buildRematchGoalPresets([currentSnap, ...pastSnaps])
})

const activeRematchKey = computed(() =>
  buildGoalCanonicalKey(nextForm.goalType, nextForm.goalTitle, nextForm.unit)
)

function applyRematchGoal(preset: RematchGoalPreset) {
  nextForm.goalType = preset.goalType
  nextForm.goalTitle = preset.goalTitle
  nextForm.unit = preset.unit
  nextForm.startValue = preset.suggestedStart
  nextForm.targetValue = preset.suggestedTarget
}

function openNextSeasonForm() {
  const nextNum = space.value.seasonNumber + 1
  const today = getLocalToday()
  nextForm.nextName = `第 ${nextNum} 季旅途`
  nextForm.nextSharedWish = space.value.sharedWish
  nextForm.nextMapTheme = space.value.mapTheme || mapStyle.value || 'fresh'
  nextForm.nextStartDate = today
  nextForm.nextEndDate = getSmartSeasonEndDate(today, 90)
  nextForm.goalType = me.value.goalType
  nextForm.goalTitle = me.value.goalTitle
  nextForm.startValue = me.value.currentValue
  nextForm.targetValue = me.value.targetValue
  nextForm.unit = me.value.unit
  showNextSeasonForm.value = true
}

function confirmStartNextSeason() {
  if (!nextSeasonDateCheck.value.valid) return
  settleAndStartNextSeason({
    nextName: nextForm.nextName,
    nextSharedWish: nextForm.nextSharedWish,
    nextMapTheme: nextForm.nextMapTheme,
    nextStartDate: nextForm.nextStartDate,
    nextEndDate: nextForm.nextEndDate,
    goalTitle: nextForm.goalTitle,
    goalType: nextForm.goalType,
    startValue: Number(nextForm.startValue),
    targetValue: Number(nextForm.targetValue),
    unit: nextForm.unit,
    customMilestoneTitles: nextForm.customMilestoneTitles
  })
  showNextSeasonForm.value = false
}
</script>
