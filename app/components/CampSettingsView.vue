<template>
  <div class="space-y-4">
    <!-- 頂部分頁：個人資料 ｜ 雙人目標後台 ｜ 配對與系統 -->
    <div class="grid grid-cols-3 gap-1.5 rounded-2xl bg-[var(--bg-paper-soft)] p-1 border border-[var(--border-warm)]">
      <button
        v-for="t in settingsTabs"
        :key="t.key"
        type="button"
        class="rounded-xl py-2 text-xs font-bold cursor-pointer transition-colors"
        :class="
          section === t.key
            ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]'
            : 'text-[var(--ink-secondary)]'
        "
        @click="section = t.key"
      >
        {{ t.label }}
      </button>
    </div>

    <!-- ============ 分頁 1：個人資料與頭像編輯 ============ -->
    <div v-if="section === 'profile'" class="space-y-5 pb-4">
      <div>
        <h2 class="text-base font-black text-[var(--ink-primary)]">個人資料與頭像</h2>
        <p class="text-[11px] text-[var(--ink-secondary)] mt-0.5">
          隨時更換暱稱、上傳自己的照片頭像或調整代表色。
        </p>
      </div>

      <div class="flex flex-col items-center gap-3 py-1">
        <div class="relative">
          <img
            :src="profileForm.avatarImage"
            alt="個人頭像"
            class="h-22 w-22 rounded-full object-cover border-[3px] shadow-md"
            :style="{ borderColor: profileForm.color }"
          />
          <label
            class="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--ink-primary)] text-[var(--bg-paper)] shadow cursor-pointer"
            title="從相簿上傳自訂頭像"
          >
            <Camera class="h-4 w-4" />
            <input type="file" accept="image/*" class="hidden" @change="onUploadProfileAvatar" />
          </label>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-2">
          <label
            class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border cursor-pointer transition-colors"
            :class="
              isCustomProfileAvatar
                ? 'bg-[var(--sage-soft)] border-[var(--sage)] text-[var(--sage)]'
                : 'border-[var(--border-warm)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)]'
            "
          >
            <Check v-if="isCustomProfileAvatar" class="h-3.5 w-3.5" />
            <Camera v-else class="h-3.5 w-3.5" />
            <span>{{ isCustomProfileAvatar ? '已使用自訂照片' : '上傳自訂照片' }}</span>
            <input type="file" accept="image/*" class="hidden" @change="onUploadProfileAvatar" />
          </label>

          <button
            v-for="preset in avatarPresets"
            :key="preset.src"
            type="button"
            class="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border cursor-pointer"
            :class="
              profileForm.avatarImage === preset.src
                ? 'bg-[var(--bg-paper-soft)] border-[var(--ink-primary)] text-[var(--ink-primary)]'
                : 'border-[var(--border-warm)] text-[var(--ink-secondary)]'
            "
            @click="profileForm.avatarImage = preset.src"
          >
            <img :src="preset.src" :alt="preset.label" class="h-5 w-5 rounded-full object-cover" />
            <span>{{ preset.label }}</span>
          </button>
        </div>
      </div>

      <div class="space-y-3">
        <div>
          <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">我的顯示名稱</label>
          <input
            v-model="profileForm.name"
            type="text"
            maxlength="12"
            class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-xs font-bold text-[var(--ink-primary)]"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1.5">代表色</label>
          <div class="flex items-center gap-2.5">
            <button
              v-for="c in colorPalette"
              :key="c"
              type="button"
              class="h-8 w-8 rounded-full cursor-pointer border-2 transition-transform"
              :class="profileForm.color === c ? 'scale-110 border-[var(--ink-primary)]' : 'border-transparent'"
              :style="{ backgroundColor: c }"
              @click="profileForm.color = c"
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">地圖小旅人（在路上走路的角色）</label>
          <p class="text-[11px] text-[var(--ink-muted)] mb-2">
            跟上方大頭照分開設定，挑選一隻 3D 軟黏土小旅人替你爬山，或切回大頭照圓牌。
          </p>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="ch in MAP_CHARACTER_OPTIONS"
              :key="ch.id"
              type="button"
              class="flex flex-col items-center justify-center gap-1 rounded-2xl p-2.5 border transition-all cursor-pointer"
              :class="
                profileForm.mapCharacterId === ch.id
                  ? 'bg-[var(--sage-soft)] border-[var(--sage)] shadow-xs'
                  : 'bg-[var(--bg-paper-soft)] border-[var(--border-warm)] hover:border-[var(--border-strong)]'
              "
              @click="profileForm.mapCharacterId = ch.id"
            >
              <img
                v-if="ch.spriteImage"
                :src="ch.spriteImage"
                :alt="ch.label"
                class="h-14 w-auto object-contain drop-shadow-sm"
              />
              <img
                v-else
                :src="profileForm.avatarImage"
                alt="大頭照圓牌"
                class="h-11 w-11 rounded-full object-cover border-2 border-white shadow-sm my-1.5"
              />
              <span
                class="text-[11px] font-black leading-tight text-center"
                :class="profileForm.mapCharacterId === ch.id ? 'text-[var(--sage)]' : 'text-[var(--ink-primary)]'"
              >
                {{ ch.label }}
              </span>
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        class="btn-tactile w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--sage)] py-3 text-xs font-bold text-white cursor-pointer"
        @click="saveProfile"
      >
        <Save class="h-3.5 w-3.5" />
        <span>儲存個人資料</span>
      </button>
    </div>

    <!-- ============ 分頁 2：我的目標與 5 階段設定（僅編輯自己，對方僅供檢視） ============ -->
    <div v-else-if="section === 'goals'" class="space-y-5 pb-4">
      <div>
        <h2 class="text-base font-black text-[var(--ink-primary)]">我的目標與 5 階段設定</h2>
        <p class="text-[11px] text-[var(--ink-secondary)] mt-0.5">
          隨時調整自己的目標類型、5 階段條件與犒賞；對方的目標可在地圖上點擊查看。
        </p>
      </div>

      <div class="space-y-3 rounded-2xl bg-[var(--bg-paper-soft)] p-4 border border-[var(--border-warm)]">
        <div>
          <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">我的暱稱</label>
          <input
            v-model="adminForm.name"
            type="text"
            class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-3 py-2 text-xs text-[var(--ink-primary)]"
          />
        </div>

        <div>
          <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1.5">目標類型</label>
          <div class="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="目標類型">
            <button
              v-for="opt in GOAL_TYPE_OPTIONS"
              :key="opt.id"
              type="button"
              role="radio"
              :aria-checked="adminForm.goalType === opt.id"
              class="rounded-xl px-2 py-2 text-left border transition-all cursor-pointer"
              :class="
                adminForm.goalType === opt.id
                  ? 'bg-[var(--sage-soft)] border-[var(--sage)] text-[var(--ink-primary)] shadow-xs'
                  : 'bg-[var(--bg-paper)] border-[var(--border-warm)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
              "
              @click="selectGoalType(opt.id)"
            >
              <div
                class="text-xs font-black leading-tight"
                :class="adminForm.goalType === opt.id ? 'text-[var(--sage)]' : 'text-[var(--ink-primary)]'"
              >
                {{ opt.label }}
              </div>
              <div class="text-[10px] text-[var(--ink-muted)] mt-0.5 leading-snug truncate">
                {{ opt.shortHint }}
              </div>
            </button>
          </div>
        </div>

        <div>
          <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">年度目標名稱</label>
          <input
            v-model="adminForm.goalTitle"
            type="text"
            class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-3 py-2 text-xs text-[var(--ink-primary)]"
          />
        </div>

        <div v-if="adminGoalConfig.usesNumericMetric" class="grid grid-cols-3 gap-2">
          <div>
            <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">起點</label>
            <input v-model.number="adminForm.startValue" type="number" step="0.1" class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-2.5 py-2 text-xs" />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">終點</label>
            <input v-model.number="adminForm.targetValue" type="number" step="0.1" class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-2.5 py-2 text-xs" />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">單位</label>
            <input v-model="adminForm.unit" type="text" class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-2.5 py-2 text-xs" />
          </div>
        </div>
      </div>

      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-[var(--ink-primary)]">5 階段里程碑（點選任一站展開編輯）</span>
          <label v-if="adminGoalConfig.usesNumericMetric" class="inline-flex items-center gap-1.5 text-[11px] text-[var(--ink-secondary)] cursor-pointer shrink-0">
            <input v-model="autoRecalcStages" type="checkbox" />
            <span>依起終點均分</span>
          </label>
        </div>
        <p v-if="adminGoalConfig.usesNumericMetric" class="text-[11px] text-[var(--ink-muted)]">
          {{ autoRecalcStages ? '已勾選均分：各站數值會依起終點自動均分並鎖定；取消勾選即可自訂每站數值。' : '未勾選均分：可自由設定每站的達成數值，打卡達到該數值就會自動解鎖。' }}
        </p>

        <div class="divide-y divide-[var(--border-warm)] rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-paper-soft)]/60 overflow-hidden">
          <div v-for="st in adminForm.stages" :key="st.index">
            <button
              type="button"
              class="w-full flex items-center justify-between gap-2 px-3.5 py-3 text-left cursor-pointer hover:bg-[var(--bg-paper-soft)] transition-colors"
              @click="expandedStageIndex = expandedStageIndex === st.index ? null : st.index"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bg-paper)] font-display text-[11px] font-bold text-[var(--ink-primary)] border border-[var(--border-warm)]">
                  {{ st.index }}
                </span>
                <div class="min-w-0">
                  <div class="text-xs font-bold text-[var(--ink-primary)] truncate">
                    {{ st.title || `第 ${st.index} 站` }} · {{ st.targetLabel || '尚未設定條件' }}
                  </div>
                  <div class="text-[10.5px] text-[var(--ink-muted)] truncate">{{ st.rewardTitle }}</div>
                </div>
              </div>
              <ChevronDown
                class="h-4 w-4 text-[var(--ink-muted)] shrink-0 transition-transform"
                :class="expandedStageIndex === st.index ? 'rotate-180' : ''"
              />
            </button>

            <div v-if="expandedStageIndex === st.index" class="px-3.5 pb-3.5 pt-1 space-y-2 bg-[var(--bg-paper)]/60">
              <div class="grid grid-cols-2 gap-2">
                <input
                  v-model="st.title"
                  type="text"
                  :placeholder="`第 ${st.index} 站名稱`"
                  class="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-2.5 py-2 text-xs font-bold"
                />
                <div v-if="adminGoalConfig.usesNumericMetric" class="relative flex items-center">
                  <input
                    v-model.number="st.targetValue"
                    type="number"
                    step="0.1"
                    :disabled="autoRecalcStages"
                    placeholder="達成數值"
                    class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] pl-2.5 pr-11 py-2 font-display text-xs font-bold disabled:opacity-55"
                    @input="syncStageTargetLabel(st)"
                  />
                  <span class="pointer-events-none absolute right-2.5 text-[11px] font-bold text-[var(--ink-muted)]">
                    {{ adminForm.unit }}
                  </span>
                </div>
                <input
                  v-else
                  v-model="st.targetLabel"
                  type="text"
                  placeholder="達成條件（例如：完成初稿）"
                  class="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-2.5 py-2 text-xs"
                />
              </div>
              <input
                v-model="st.rewardTitle"
                type="text"
                placeholder="破關犒賞"
                class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-2.5 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        class="btn-tactile w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--sage)] py-3 text-xs font-bold text-white cursor-pointer"
        @click="saveAdminForm"
      >
        <Save class="h-3.5 w-3.5" />
        <span>儲存 {{ adminForm.name }} 的目標設定</span>
      </button>

      <!-- 管理我的日常微習慣（搬移自趨勢頁，與目標設定統一管理） -->
      <section class="pt-5 border-t border-[var(--border-warm)] space-y-3">
        <div>
          <h3 class="text-sm font-black text-[var(--ink-primary)]">管理日常微習慣</h3>
          <p class="text-[11px] text-[var(--ink-muted)] mt-0.5">
            可直接點下方預設項目加入，或自行輸入微習慣（新增／移除會即時生效）
          </p>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="preset in quickHabitPresets"
            :key="preset.title"
            type="button"
            :disabled="isHabitAdded(preset.title)"
            class="rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors"
            :class="
              isHabitAdded(preset.title)
                ? 'bg-[var(--sage-soft)] border-[var(--sage)]/55 text-[var(--sage)] cursor-default'
                : 'bg-[var(--bg-paper-soft)] border-[var(--border-warm)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] cursor-pointer'
            "
            @click="addPresetHabit(preset)"
          >
            {{ isHabitAdded(preset.title) ? `✓ ${preset.title}` : `+ ${preset.title}` }}
          </button>
        </div>

        <div class="flex gap-2">
          <input
            v-model="newHabitTitle"
            type="text"
            placeholder="新增微習慣（例如：睡前拉筋 5 分鐘）"
            class="flex-1 min-w-[180px] rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3 py-2 text-xs text-[var(--ink-primary)]"
            @keyup.enter="handleAddHabit"
          />
          <button
            type="button"
            class="btn-tactile shrink-0 rounded-xl bg-[var(--ink-primary)] px-3.5 py-2 text-xs font-bold text-[var(--bg-paper)] cursor-pointer"
            @click="handleAddHabit"
          >
            新增
          </button>
        </div>

        <div v-if="me.habits.length === 0" class="rounded-xl bg-[var(--bg-paper-soft)] px-3 py-3 text-center text-[11px] text-[var(--ink-muted)]">
          目前沒有設定微習慣，可隨時點上方膠囊或輸入新增
        </div>

        <div v-else class="space-y-1.5">
          <div
            v-for="h in me.habits"
            :key="h.id"
            class="flex items-center justify-between rounded-xl bg-[var(--bg-paper-soft)] px-3 py-2 text-xs"
          >
            <span class="font-bold text-[var(--ink-primary)]">{{ h.title }}</span>
            <button
              type="button"
              class="text-[11px] text-[var(--ink-muted)] hover:text-[var(--terracotta)] cursor-pointer"
              @click="removeHabit(h.id)"
            >
              移除
            </button>
          </div>
        </div>
      </section>
    </div>

    <!-- ============ 分頁 3：配對、登入與測試工具 ============ -->
    <template v-else>
      <div class="pb-5 border-b border-[var(--border-warm)]">
        <div class="flex items-center justify-between gap-2 mb-3">
          <div>
            <h3 class="text-sm font-black text-[var(--ink-primary)]">雙人配對碼與帳號</h3>
            <p v-if="authUser" class="text-[11px] text-[var(--ink-muted)] mt-0.5">{{ authUser.email }}</p>
          </div>
          <span
            class="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
            :class="authUser ? 'bg-[var(--sage-soft)] text-[var(--sage)]' : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)]'"
          >
            {{ authUser ? '已雲端同步' : isConfigured ? '尚未登入' : '本機體驗模式' }}
          </span>
        </div>

        <!-- 已與旅伴配對時顯示溫暖同行狀態卡；僅等待旅伴、旅伴離開或示範模式時才顯示邀請碼與配對輸入 -->
        <div
          v-if="isPairedWithActivePartner"
          class="rounded-2xl bg-[var(--sage-soft)] p-3.5 border border-[var(--sage)]/30 flex items-center justify-between gap-3 mb-3"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <img
              :src="partner.avatarImage"
              :alt="partner.name"
              class="h-10 w-10 rounded-full object-cover shrink-0 border-2"
              :style="{ borderColor: partner.color }"
            />
            <div class="min-w-0">
              <div class="text-xs font-black text-[var(--ink-primary)] truncate">
                已與 {{ partner.name }} 並肩同行
              </div>
              <div class="text-[11px] text-[var(--ink-secondary)] truncate mt-0.5">
                {{ space.name }} · 第 {{ space.seasonNumber }} 季
              </div>
            </div>
          </div>
          <span class="shrink-0 rounded-full bg-[var(--sage)] px-2.5 py-0.5 text-[10px] font-bold text-white">
            已配對
          </span>
        </div>

        <div
          v-else
          class="rounded-2xl bg-[var(--bg-paper-soft)] p-3.5 border border-[var(--border-warm)] space-y-3 mb-3"
        >
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <div class="text-[11px] text-[var(--ink-muted)]">專屬 6 碼邀請碼</div>
              <div v-if="space.inviteCode" class="font-display text-xl font-bold tracking-widest text-[var(--ink-primary)] mt-0.5">
                {{ space.inviteCode }}
              </div>
              <div v-else class="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-secondary)]">
                <span class="h-3 w-3 rounded-full border-2 border-[var(--sage)] border-t-transparent animate-spin" />
                <span>邀請碼產生中，請稍候…</span>
              </div>
            </div>
            <button
              type="button"
              :disabled="!space.inviteCode"
              class="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-[var(--ink-primary)] px-3.5 py-2 text-xs font-bold text-[var(--bg-paper)] cursor-pointer disabled:opacity-45"
              @click="copyInviteCode"
            >
              <Copy class="h-3.5 w-3.5" />
              <span>複製邀請碼</span>
            </button>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              :disabled="!space.inviteCode"
              class="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#06C755] py-2.5 px-3 text-xs font-black text-white cursor-pointer disabled:opacity-45"
              @click="shareInviteViaLine"
            >
              <span>用 LINE 傳送邀請連結</span>
            </button>
            <button
              type="button"
              :disabled="!space.inviteCode"
              class="shrink-0 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] py-2.5 px-3 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer disabled:opacity-45"
              @click="copyInviteLink"
            >
              複製連結
            </button>
          </div>
        </div>

        <!-- 輸入對方邀請碼加入雙人空間（僅尚未配對且非旅伴離開保留狀態時顯示） -->
        <div v-if="authUser && !isPairedWithActivePartner && partnerStatus !== 'left'" class="flex items-stretch gap-2 mb-3">
          <input
            v-model="joinCodeInput"
            type="text"
            maxlength="8"
            placeholder="輸入對方給的 6 碼邀請碼"
            class="min-w-0 flex-1 rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3 py-2 text-xs uppercase tracking-widest"
          />
          <button
            type="button"
            class="shrink-0 whitespace-nowrap rounded-xl bg-[var(--sage)] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            @click="handleJoinByCode"
          >
            配對加入
          </button>
        </div>

        <!-- 即時 PWA Web Push 推播開關（完全免費無上限） -->
        <!-- 手機推播通知設定（兩個獨立開關） -->
        <div class="mb-3 rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] divide-y divide-[var(--border-warm)] overflow-hidden">
          <!-- 開關 1：即時旅伴互動推播 -->
          <div class="flex items-center justify-between gap-3 px-3.5 py-3">
            <div class="flex items-start gap-2 min-w-0">
              <Bell class="h-3.5 w-3.5 mt-0.5 shrink-0" :class="isSubscribed ? 'text-[var(--sage)]' : 'text-[var(--ink-secondary)]'" />
              <div class="min-w-0">
                <div class="text-xs font-bold text-[var(--ink-primary)]">即時推播通知</div>
                <div class="text-[11px] text-[var(--ink-muted)] mt-0.5 leading-snug">
                  旅伴寄明信片、回應問答或送互動卡時即時通知
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="isSubscribed"
              :disabled="isSubscribing"
              aria-label="切換即時推播通知"
              class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50"
              :class="isSubscribed ? 'bg-[var(--sage)]' : 'bg-[var(--border-strong)]'"
              @click="handleTogglePush"
            >
              <span
                class="inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform"
                :class="isSubscribed ? 'translate-x-5.5' : 'translate-x-1'"
              />
            </button>
          </div>

          <!-- 開關 2：每日 21:00 溫柔打卡提醒 -->
          <div class="flex items-center justify-between gap-3 px-3.5 py-3">
            <div class="min-w-0 pl-5.5">
              <div class="text-xs font-bold text-[var(--ink-primary)]">每日 21:00 溫柔打卡提醒</div>
              <div class="text-[11px] text-[var(--ink-muted)] mt-0.5 leading-snug">
                {{
                  isSubscribed
                    ? '今天還沒記進度或勾微習慣時，晚上 9 點提醒一下'
                    : '需先開啟上方即時推播通知才能收到'
                }}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="dailyReminderEnabled && isSubscribed"
              aria-label="切換每日 21:00 溫柔打卡提醒"
              class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer"
              :class="dailyReminderEnabled && isSubscribed ? 'bg-[var(--sage)]' : 'bg-[var(--border-strong)]'"
              @click="handleToggleDailyReminder"
            >
              <span
                class="inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform"
                :class="dailyReminderEnabled && isSubscribed ? 'translate-x-5.5' : 'translate-x-1'"
              />
            </button>
          </div>
        </div>

        <div class="grid gap-2" :class="authUser ? 'grid-cols-1' : 'grid-cols-2'">
          <button
            v-if="!authUser"
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--ink-primary)] py-2.5 px-3 text-xs font-bold text-[var(--bg-paper)] cursor-pointer"
            @click="bypassAuthForDemo = false"
          >
            <LogIn class="h-3.5 w-3.5" />
            <span>帳號登入</span>
          </button>
          <button
            v-else
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-strong)] py-2.5 px-3 text-xs font-bold text-[var(--terracotta)] cursor-pointer"
            @click="handleSignOut"
          >
            <LogIn class="h-3.5 w-3.5" />
            <span>登出帳號</span>
          </button>

          <button
            v-if="!authUser"
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] py-2.5 px-3 text-xs font-bold text-[var(--ink-secondary)] cursor-pointer"
            @click="switchDemoPlayer"
          >
            <ArrowLeftRight class="h-3.5 w-3.5" />
            <span>切換視角（{{ me.name }}）</span>
          </button>
        </div>

        <!-- 雲端旅程生命週期管理：離開或封存原旅程 -->
        <div
          v-if="authUser && currentSpaceId"
          class="mt-3 pt-3 border-t border-[var(--border-warm)] space-y-2.5"
        >
          <p
            v-if="partnerStatus === 'left'"
            class="rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3 py-2 text-[11px] text-[var(--ink-secondary)] leading-relaxed"
          >
            旅伴已離開這趟旅程，原位置與紀錄已保留；你可以把上方邀請碼傳給對方重新歸位，或先封存這趟旅程再開啟新冒險。
          </p>

          <div v-if="pendingLifecycleAction" class="rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--terracotta)]/40 p-3 space-y-2.5">
            <p class="text-[11px] font-bold text-[var(--ink-primary)] leading-relaxed">
              {{
                pendingLifecycleAction === 'archive'
                  ? '封存後，這趟旅程將不會再顯示於畫面上（資料僅保留於資料庫），且無法恢復繼續遊玩。確定要封存並開啟新旅程嗎？'
                  : '離開後，你在這趟旅程的位置與紀錄會保留，旅伴只會看到「旅伴已離開」；你可以開始或加入新旅程，日後也可由對方傳送邀請碼回到原位置。確定要離開嗎？'
              }}
            </p>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                :disabled="lifecycleBusy"
                class="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] py-2 text-xs font-bold text-[var(--ink-secondary)] cursor-pointer disabled:opacity-50"
                @click="pendingLifecycleAction = null"
              >
                取消
              </button>
              <button
                type="button"
                :disabled="lifecycleBusy"
                class="rounded-xl bg-[var(--terracotta)] py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                @click="confirmLifecycleAction"
              >
                {{
                  lifecycleBusy
                    ? '處理中…'
                    : pendingLifecycleAction === 'archive'
                      ? '確認封存'
                      : '確認離開'
                }}
              </button>
            </div>
          </div>

          <button
            v-else-if="partnerStatus === 'active'"
            type="button"
            class="w-full rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] py-2.5 px-3 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--terracotta)] cursor-pointer"
            @click="pendingLifecycleAction = 'leave'"
          >
            離開這趟旅程
          </button>

          <button
            v-else
            type="button"
            class="w-full rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] py-2.5 px-3 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--terracotta)] cursor-pointer"
            @click="pendingLifecycleAction = 'archive'"
          >
            封存此旅程並開啟新冒險
          </button>
        </div>
      </div>

      <div class="space-y-4 pb-4">
        <div>
          <label class="block text-xs font-bold text-[var(--ink-primary)] mb-1.5">地圖視覺風格</label>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              class="rounded-xl py-2 px-3 text-xs font-bold border cursor-pointer transition-colors"
              :class="
                mapStyle === 'fresh'
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
                  : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
              "
              @click="updateSpaceMeta({ mapStyle: 'fresh' })"
            >
              明亮現代 3D 微縮
            </button>
            <button
              type="button"
              class="rounded-xl py-2 px-3 text-xs font-bold border cursor-pointer transition-colors"
              :class="
                mapStyle === 'storybook'
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
                  : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
              "
              @click="updateSpaceMeta({ mapStyle: 'storybook' })"
            >
              經典繪本手繪
            </button>
          </div>
        </div>

        <label class="block text-xs font-bold text-[var(--ink-primary)]">兩人共同終點心願</label>
        <input
          v-model="space.sharedWish"
          type="text"
          class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3.5 py-2.5 text-xs text-[var(--ink-primary)]"
          @change="updateSpaceMeta({ sharedWish: space.sharedWish })"
        />

        <!-- 低調收納：手滑設錯日期時可修正本季起訖區間 -->
        <div class="rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] p-3">
          <button
            type="button"
            class="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
            @click="toggleSeasonDateEditor"
          >
            <div>
              <div class="text-xs font-bold text-[var(--ink-primary)]">修正本季起訖日期</div>
              <div class="text-[11px] text-[var(--ink-muted)] font-display mt-0.5">
                目前：{{ space.seasonStartDate }} ～ {{ space.seasonEndDate }}
              </div>
            </div>
            <ChevronDown
              class="h-4 w-4 text-[var(--ink-muted)] transition-transform"
              :class="showSeasonDateEditor ? 'rotate-180' : ''"
            />
          </button>

          <div v-if="showSeasonDateEditor" class="mt-3 pt-3 border-t border-[var(--border-warm)] space-y-2.5">
            <p class="text-[11px] text-[var(--ink-secondary)] leading-relaxed">
              手滑設錯或雙方討論好想微調時使用；修改後會同步通知旅伴（平常建議用「延長 14 天」維持賽季節奏）。
            </p>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[10px] text-[var(--ink-muted)] mb-1">開始日期</label>
                <input
                  v-model="editSeasonStart"
                  type="date"
                  class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] px-2.5 py-2 text-xs font-display text-[var(--ink-primary)]"
                />
              </div>
              <div>
                <label class="block text-[10px] text-[var(--ink-muted)] mb-1">結束日期</label>
                <input
                  v-model="editSeasonEnd"
                  type="date"
                  :min="editSeasonStart"
                  class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] px-2.5 py-2 text-xs font-display text-[var(--ink-primary)]"
                />
              </div>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span v-if="editSeasonDateCheck.valid" class="text-[11px] text-[var(--ink-secondary)] font-display">
                共 {{ editSeasonDateCheck.days }} 天
              </span>
              <span v-else class="text-[11px] font-bold text-[var(--terracotta)]">
                {{ editSeasonDateCheck.error }}
              </span>
              <button
                type="button"
                :disabled="!editSeasonDateCheck.valid"
                class="btn-tactile shrink-0 rounded-xl bg-[var(--ink-primary)] px-3.5 py-1.5 text-xs font-bold text-[var(--bg-paper)] cursor-pointer disabled:opacity-40"
                @click="saveSeasonDates"
              >
                儲存區間
              </button>
            </div>
          </div>
        </div>

        <!-- 僅本機示範模式顯示測試／體驗重設工具，正式雲端帳號隱藏 -->
        <div v-if="!authUser" class="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border-warm)]">
          <button
            type="button"
            class="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-primary)] hover:underline cursor-pointer"
            @click="reopenOnboarding"
          >
            <Sparkles class="h-3.5 w-3.5" />
            <span>重新體驗初次設定</span>
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1 text-xs font-bold text-[var(--sage)] hover:underline cursor-pointer"
            @click="previewStageCelebration"
          >
            <Award class="h-3.5 w-3.5" />
            <span>預覽階段抵達卡</span>
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--terracotta)] cursor-pointer"
            @click="resetDemoData"
          >
            <RotateCcw class="h-3.5 w-3.5" />
            <span>重置示範資料</span>
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ArrowLeftRight, Award, Bell, Camera, Check, ChevronDown, Copy, LogIn, RotateCcw, Save, Sparkles } from 'lucide-vue-next'
import { useSupabaseSync } from '~/composables/useSupabaseSync'
import { useWebPush } from '~/composables/useWebPush'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { validateSeasonDateRange } from '~/utils/seasonDate'
import { compressImageToWebP } from '~/utils/imageCompress'
import {
  GOAL_TYPE_OPTIONS,
  buildEvenlySpacedStages,
  formatStageTargetLabel,
  getGoalTypeConfig
} from '~/config/goalTypes'
import {
  AVATAR_PRESETS,
  DEFAULT_HABIT_PRESETS,
  TRAVELER_COLOR_PALETTE,
  hasDuplicateHabitTitle
} from '~/config/presets'
import { MAP_CHARACTER_OPTIONS } from '~/config/characters'
import type { GoalType, StageMilestone } from '~/types/wishcraft'

const { isConfigured, authUser, bypassAuthForDemo, currentSpaceId, partnerStatus, signOut } = useSupabaseSync()
const { isSubscribed, isSubscribing, enablePush, disablePush } = useWebPush()
const joinCodeInput = ref('')
const pendingLifecycleAction = ref<null | 'leave' | 'archive'>(null)
const lifecycleBusy = ref(false)
const showSeasonDateEditor = ref(false)
const editSeasonStart = ref('')
const editSeasonEnd = ref('')
const {
  space,
  me,
  partner,
  mapStyle,
  dailyReminderEnabled,
  setDailyReminderEnabled,
  travelers,
  showToast,
  joinPartnerSpace,
  leaveJourney,
  archiveJourney,
  switchDemoPlayer,
  resetDemoData,
  updateTravelerAdmin,
  updateMyProfile,
  updateSpaceMeta,
  updateCurrentSeasonDates,
  previewStageCelebration,
  reopenOnboarding,
  addHabit,
  removeHabit
} = useWishcraftStore()

const newHabitTitle = ref('')
const quickHabitPresets = DEFAULT_HABIT_PRESETS

function isHabitAdded(title: string): boolean {
  return hasDuplicateHabitTitle(
    me.value.habits.map(h => h.title),
    title
  )
}

function addPresetHabit(preset: { title: string; tier: 'core' | 'bonus' }) {
  if (isHabitAdded(preset.title)) return
  addHabit({
    title: preset.title,
    subtitle: '',
    icon: '',
    tier: preset.tier
  })
}

function handleAddHabit() {
  if (!newHabitTitle.value.trim()) return
  const added = addHabit({
    title: newHabitTitle.value,
    subtitle: '',
    icon: '',
    tier: 'core'
  })
  if (added !== false) {
    newHabitTitle.value = ''
  }
}

const section = ref<'profile' | 'goals' | 'space'>('profile')
const settingsTabs = [
  { key: 'profile' as const, label: '個人資料' },
  { key: 'goals' as const, label: '我的目標' },
  { key: 'space' as const, label: '配對設定' }
]

const avatarPresets = AVATAR_PRESETS
const isCustomProfileAvatar = computed(
  () => !avatarPresets.some(p => p.src === profileForm.avatarImage)
)
const colorPalette = TRAVELER_COLOR_PALETTE

const profileForm = reactive({
  name: me.value.name,
  avatarImage: me.value.avatarImage,
  color: me.value.color,
  mapCharacterId: me.value.mapCharacterId || 'traveler-beret'
})

watch(me, val => {
  profileForm.name = val.name
  profileForm.avatarImage = val.avatarImage
  profileForm.color = val.color
  profileForm.mapCharacterId = val.mapCharacterId || 'traveler-beret'
})

async function onUploadProfileAvatar(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    profileForm.avatarImage = await compressImageToWebP(file, 400, 0.82)
    showToast('已選取新頭像，記得點下方儲存')
  } catch {
    showToast('頭像讀取失敗，請換一張試試')
  } finally {
    input.value = ''
  }
}

function saveProfile() {
  updateMyProfile({ ...profileForm })
}

const editingTargetId = ref<'A' | 'B'>('A')
const expandedStageIndex = ref<number | null>(1)
const autoRecalcStages = ref(false)

const adminForm = reactive<{
  name: string
  goalTitle: string
  goalType: GoalType
  startValue: number
  targetValue: number
  unit: string
  weeklyRechargeQuota: number
  stages: StageMilestone[]
}>({
  name: '',
  goalTitle: '',
  goalType: 'weight_loss',
  startValue: 68,
  targetValue: 58,
  unit: 'kg',
  weeklyRechargeQuota: 2,
  stages: []
})

function loadFormFor(pid: 'A' | 'B') {
  editingTargetId.value = pid
  const t = travelers.value[pid]
  adminForm.name = t.name
  adminForm.goalTitle = t.goalTitle
  adminForm.goalType = t.goalType
  adminForm.startValue = t.startValue
  adminForm.targetValue = t.targetValue
  adminForm.unit = t.unit
  adminForm.weeklyRechargeQuota = t.weeklyRechargeQuota
  adminForm.stages = t.stages.map(s => ({ ...s }))
  autoRecalcStages.value = false
}

loadFormFor(me.value.id)

watch(() => me.value.id, pid => {
  loadFormFor(pid)
})

const adminGoalConfig = computed(() => getGoalTypeConfig(adminForm.goalType))

function selectGoalType(nextType: GoalType) {
  adminForm.goalType = nextType
  const cfg = getGoalTypeConfig(nextType)
  if (cfg.usesNumericMetric) {
    recalcStageLabelsLive()
  }
}

function syncStageTargetLabel(st: StageMilestone) {
  if (!adminGoalConfig.value.usesNumericMetric) return
  const num = Number(st.targetValue)
  if (!Number.isFinite(num)) return
  st.targetLabel = formatStageTargetLabel({
    goalType: adminForm.goalType,
    targetValue: num,
    unit: adminForm.unit
  })
}

function recalcStageLabelsLive() {
  if (!adminGoalConfig.value.usesNumericMetric) return
  if (autoRecalcStages.value) {
    const start = Number(adminForm.startValue)
    const target = Number(adminForm.targetValue)
    if (!Number.isFinite(start) || !Number.isFinite(target)) return
    const nextStages = buildEvenlySpacedStages({
      goalType: adminForm.goalType,
      startValue: start,
      targetValue: target,
      unit: adminForm.unit,
      stages: adminForm.stages
    })
    adminForm.stages.forEach((st, idx) => {
      st.targetValue = nextStages[idx].targetValue
      st.targetLabel = nextStages[idx].targetLabel
    })
    return
  }
  adminForm.stages.forEach(st => {
    syncStageTargetLabel(st)
  })
}

watch(
  [
    autoRecalcStages,
    () => adminForm.goalType,
    () => adminForm.startValue,
    () => adminForm.targetValue,
    () => adminForm.unit
  ],
  () => {
    recalcStageLabelsLive()
  }
)

async function saveAdminForm() {
  await updateTravelerAdmin(editingTargetId.value, {
    ...adminForm,
    autoRecalcStages: autoRecalcStages.value
  })
  loadFormFor(editingTargetId.value)
}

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
  if (!import.meta.client || !space.value.inviteCode) return
  const link = `${window.location.origin}/?invite=${space.value.inviteCode}`
  try {
    await navigator.clipboard.writeText(link)
    showToast(`已複製邀請連結（邀請碼 ${space.value.inviteCode}）`)
  } catch {
    showToast(`邀請碼：${space.value.inviteCode}`)
  }
}

function shareInviteViaLine() {
  if (!import.meta.client || !space.value.inviteCode) return
  const link = `${window.location.origin}/?invite=${space.value.inviteCode}`
  const text = `我開了一趟 WishCraft 雙人目標冒險「${space.value.name}」，快用這個連結加入我的地圖吧！\n${link}\n（邀請碼：${space.value.inviteCode}）`
  window.open(`https://line.me/R/share?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
}

async function handleJoinByCode() {
  if (!joinCodeInput.value.trim()) return
  const res = await joinPartnerSpace(joinCodeInput.value)
  if (res.ok) {
    showToast('已成功配對加入雙人空間！資料已同步')
    joinCodeInput.value = ''
  } else {
    showToast(res.error || '配對失敗，請確認邀請碼')
  }
}

async function confirmLifecycleAction() {
  if (!pendingLifecycleAction.value || lifecycleBusy.value) return
  lifecycleBusy.value = true
  try {
    const res =
      pendingLifecycleAction.value === 'archive'
        ? await archiveJourney()
        : await leaveJourney()
    if (res.ok) {
      pendingLifecycleAction.value = null
    } else {
      showToast(res.error || '操作失敗，請稍後再試。')
    }
  } finally {
    lifecycleBusy.value = false
  }
}

async function handleToggleDailyReminder() {
  const next = !dailyReminderEnabled.value
  if (next && !isSubscribed.value) {
    showToast('請先開啟上方「即時推播通知」授權手機通知喔！')
    return
  }
  await setDailyReminderEnabled(next)
}

async function handleTogglePush() {
  if (isSubscribed.value) {
    const res = await disablePush()
    showToast(res.message)
    return
  }
  const uid = authUser.value?.id || 'local-demo-user'
  const res = await enablePush(uid)
  showToast(res.message)
}

const editSeasonDateCheck = computed(() => validateSeasonDateRange(editSeasonStart.value, editSeasonEnd.value))
const isPairedWithActivePartner = computed(() => Boolean(authUser.value && partnerStatus.value === 'active'))

function toggleSeasonDateEditor() {
  showSeasonDateEditor.value = !showSeasonDateEditor.value
  if (showSeasonDateEditor.value) {
    editSeasonStart.value = space.value.seasonStartDate
    editSeasonEnd.value = space.value.seasonEndDate
  }
}

function saveSeasonDates() {
  const res = updateCurrentSeasonDates(editSeasonStart.value, editSeasonEnd.value)
  if (res.ok) {
    showSeasonDateEditor.value = false
  } else if (res.error) {
    showToast(res.error)
  }
}

async function handleSignOut() {
  try {
    await signOut()
    showToast('已登出帳號')
  } catch {
    showToast('登出失敗，請稍後再試。')
  }
}
</script>
