<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-300 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="shouldShowOnboarding"
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141720]/70 backdrop-blur-md p-3 sm:p-5"
      >
        <div class="w-full max-w-md rounded-[28px] bg-[var(--bg-paper)] border border-[var(--border-strong)] shadow-[0_24px_64px_rgba(0,0,0,0.55)] overflow-hidden flex flex-col max-h-[90dvh]">
          <!-- 頂部步驟進度條與略過鈕 -->
          <div v-if="step > 0" class="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[var(--border-warm)]">
            <div class="flex items-center gap-1.5">
              <span
                v-for="s in 4"
                :key="s"
                class="h-1.5 rounded-full transition-all duration-300"
                :class="
                  s === step
                    ? 'w-6 bg-[var(--ink-primary)]'
                    : s < step
                      ? 'w-2.5 bg-[var(--sage)]'
                      : 'w-2 bg-[var(--border-strong)]'
                "
              />
            </div>
            <button
              v-if="!authUser"
              type="button"
              class="text-[11px] font-bold text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
              @click="completeOnboarding()"
            >
              略過，直接進入地圖
            </button>
          </div>

          <!-- 步驟內容區 -->
          <div class="flex-1 overflow-y-auto px-5 py-5 space-y-4 no-scrollbar">
            <!-- Step 0: 已登入但目前沒有進行中旅程的啟程選擇頁（開新旅程／持邀請碼歸位或加入） -->
            <template v-if="step === 0">
              <div class="text-center space-y-2 pt-1">
                <img
                  :src="form.avatarImage || '/images/avatar-a.jpg'"
                  :alt="form.name || '旅人'"
                  class="mx-auto h-16 w-16 rounded-full object-cover border-[3px] shadow-md"
                  :style="{ borderColor: form.color || '#d96b43' }"
                />
                <h2 class="text-lg font-black text-[var(--ink-primary)]">
                  {{ form.name ? `${form.name}，準備好出發了嗎？` : '選擇你的下一段旅途' }}
                </h2>
                <p class="text-xs text-[var(--ink-secondary)] leading-relaxed">
                  你目前沒有進行中的雙人旅程。可以開啟一趟新冒險，或輸入旅伴的 6 碼邀請碼加入／重返原旅程。
                </p>
              </div>

              <button
                type="button"
                class="btn-tactile w-full rounded-2xl bg-[var(--sage)] py-3.5 px-4 text-xs font-black text-white cursor-pointer"
                @click="startCreateFlow"
              >
                開啟新的雙人冒險
              </button>

              <div class="rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] p-4 space-y-2.5">
                <label class="block text-xs font-bold text-[var(--ink-primary)]">
                  我有邀請碼，加入或重返原旅途
                </label>
                <input
                  v-model="partnerCodeInput"
                  type="text"
                  maxlength="8"
                  placeholder="輸入 6 碼邀請碼（例如：WC2027）"
                  class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] px-3.5 py-2.5 text-center font-display text-base font-bold uppercase tracking-[0.25em] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--sage)]"
                  @input="finishError = ''"
                  @keydown.enter.prevent="handleQuickJoin"
                />
                <p v-if="finishError" role="alert" class="text-xs font-bold text-[#a13f35]">{{ finishError }}</p>
                <button
                  type="button"
                  :disabled="!partnerCodeInput.trim() || isFinishing"
                  class="btn-tactile w-full rounded-2xl bg-[var(--ink-primary)] py-3 px-4 text-xs font-bold text-[var(--bg-paper)] cursor-pointer disabled:opacity-45"
                  @click="handleQuickJoin"
                >
                  {{ isFinishing ? '加入旅途中…' : '以邀請碼直接歸位／加入' }}
                </button>
                <button
                  type="button"
                  :disabled="isFinishing"
                  class="w-full text-center text-[11px] font-bold text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                  @click="startJoinWithSetup"
                >
                  加入全新旅伴？改先自訂新目標再加入 →
                </button>
              </div>

              <div class="pt-1 text-center">
                <button
                  type="button"
                  :disabled="isFinishing"
                  class="text-xs font-bold text-[var(--ink-muted)] hover:text-[var(--terracotta)] cursor-pointer"
                  @click="handleSignOutFromWizard"
                >
                  登出目前帳號
                </button>
              </div>
            </template>

            <!-- Step 1: 名稱、頭像與代表色 -->
            <template v-else-if="step === 1">
              <div>
                <h2 class="text-lg font-black text-[var(--ink-primary)]">建立你的旅人檔案</h2>
                <p class="text-xs text-[var(--ink-secondary)] mt-1">
                  設定你的名稱與頭像，這會顯示在冒險地圖與寄給對方的明信片上。
                </p>
              </div>

              <!-- 頭像選擇（內建手繪角色＋自行上傳照片） -->
              <div class="flex flex-col items-center gap-3 py-2">
                <div class="relative">
                  <img
                    :src="form.avatarImage"
                    alt="旅人頭像預覽"
                    class="h-24 w-24 rounded-full object-cover border-[3px] shadow-md"
                    :style="{ borderColor: form.color }"
                  />
                  <label
                    class="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--ink-primary)] text-[var(--bg-paper)] shadow cursor-pointer"
                    title="上傳自己的照片"
                  >
                    <Camera class="h-4 w-4" />
                    <input type="file" accept="image/*" class="hidden" @change="onUploadAvatar" />
                  </label>
                </div>

                <p class="text-[11px] text-[var(--ink-muted)] text-center">
                  可上傳自己的照片，或先挑一張預設插畫當頭像
                </p>

                <div class="flex flex-wrap items-center justify-center gap-2">
                  <label
                    class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border cursor-pointer transition-colors"
                    :class="
                      isCustomAvatar
                        ? 'bg-[var(--sage-soft)] border-[var(--sage)] text-[var(--sage)]'
                        : 'bg-transparent border-[var(--border-warm)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)]'
                    "
                  >
                    <Check v-if="isCustomAvatar" class="h-3.5 w-3.5" />
                    <Camera v-else class="h-3.5 w-3.5" />
                    <span>{{ isCustomAvatar ? '已使用自訂照片' : '上傳自訂照片' }}</span>
                    <input type="file" accept="image/*" class="hidden" @change="onUploadAvatar" />
                  </label>

                  <button
                    v-for="preset in avatarPresets"
                    :key="preset.src"
                    type="button"
                    class="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border cursor-pointer transition-colors"
                    :class="
                      form.avatarImage === preset.src
                        ? 'bg-[var(--bg-paper-soft)] border-[var(--ink-primary)] text-[var(--ink-primary)]'
                        : 'bg-transparent border-[var(--border-warm)] text-[var(--ink-secondary)]'
                    "
                    @click="form.avatarImage = preset.src"
                  >
                    <img :src="preset.src" :alt="preset.label" class="h-5 w-5 rounded-full object-cover" />
                    <span>{{ preset.label }}</span>
                  </button>
                </div>
              </div>

              <div class="space-y-3 pb-4">
                <div>
                  <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">你的暱稱</label>
                  <input
                    v-model="form.name"
                    type="text"
                    maxlength="12"
                    placeholder="輸入你想顯示的名稱"
                    class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm font-bold text-[var(--ink-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1.5">代表色（地圖標記與曲線顏色）</label>
                  <div class="flex items-center gap-2.5">
                    <button
                      v-for="c in colorPalette"
                      :key="c"
                      type="button"
                      class="h-8 w-8 rounded-full cursor-pointer border-2 transition-transform"
                      :class="form.color === c ? 'scale-110 border-[var(--ink-primary)]' : 'border-transparent'"
                      :style="{ backgroundColor: c }"
                      @click="form.color = c"
                    />
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">選擇地圖小旅人（在路上走路的角色）</label>
                  <p class="text-[11px] text-[var(--ink-muted)] mb-2">
                    大頭照用在頂部與明信片；這隻 3D 軟黏土小旅人會替你沿著山路往前走。
                  </p>
                  <div class="grid grid-cols-3 gap-2">
                    <button
                      v-for="ch in MAP_CHARACTER_OPTIONS"
                      :key="ch.id"
                      type="button"
                      class="flex flex-col items-center justify-center gap-1 rounded-2xl p-2 border transition-all cursor-pointer"
                      :class="
                        form.mapCharacterId === ch.id
                          ? 'bg-[var(--sage-soft)] border-[var(--sage)] shadow-xs'
                          : 'bg-[var(--bg-paper-soft)] border-[var(--border-warm)] hover:border-[var(--border-strong)]'
                      "
                      @click="form.mapCharacterId = ch.id"
                    >
                      <img
                        v-if="ch.spriteImage"
                        :src="ch.spriteImage"
                        :alt="ch.label"
                        class="h-13 w-auto object-contain drop-shadow-sm"
                      />
                      <img
                        v-else
                        :src="form.avatarImage"
                        alt="大頭照圓牌"
                        class="h-10 w-10 rounded-full object-cover border-2 border-white shadow-sm my-1.5"
                      />
                      <span
                        class="text-[10.5px] font-black leading-tight text-center"
                        :class="form.mapCharacterId === ch.id ? 'text-[var(--sage)]' : 'text-[var(--ink-primary)]'"
                      >
                        {{ ch.label }}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </template>

            <!-- Step 2: 設定這趟冒險（名稱、慶功心願、起訖區間；或輸入邀請碼加入） -->
            <template v-else-if="step === 2">
              <div>
                <h2 class="text-lg font-black text-[var(--ink-primary)]">
                  {{ pendingAdventureMode === 'join' ? '輸入邀請碼加入夥伴的冒險' : '設定這趟冒險與旅程區間' }}
                </h2>
                <p class="text-xs text-[var(--ink-secondary)] mt-1">
                  {{
                    pendingAdventureMode === 'join'
                      ? '先填入對方給你的 6 碼邀請碼，下一步再設定你自己的目標。'
                      : '先決定這趟冒險要走幾天、從哪天開始，下一步更好抓適合的目標難度。'
                  }}
                </p>
              </div>

              <div v-if="pendingAdventureMode !== 'join'" class="space-y-3">
                <div>
                  <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">這趟雙人冒險的名稱</label>
                  <input
                    v-model="form.spaceName"
                    type="text"
                    placeholder="例如：我們的輕盈慢跑冒險"
                    class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-xs font-bold text-[var(--ink-primary)]"
                  />
                </div>

                <div>
                  <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">兩人一起實現的慶功心願</label>
                  <input
                    v-model="form.sharedWish"
                    type="text"
                    placeholder="例如：一起去一趟不趕行程的小旅行"
                    class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-xs font-bold text-[var(--ink-primary)]"
                  />
                </div>

                <div>
                  <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1.5">第一季旅程區間（可快選天數或自訂起訖）</label>
                  <div class="flex flex-wrap gap-1.5 mb-2">
                    <button
                      v-for="preset in seasonDurationPresets"
                      :key="preset.label"
                      type="button"
                      class="rounded-full px-2.5 py-1 text-[11px] font-bold border cursor-pointer transition-colors"
                      :class="
                        form.seasonEndDate === preset.date
                          ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
                          : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
                      "
                      @click="form.seasonEndDate = preset.date"
                    >
                      {{ preset.label }}
                    </button>
                  </div>
                  <div class="grid grid-cols-2 gap-2">
                    <div>
                      <label class="block text-[10px] text-[var(--ink-muted)] mb-1">開始日期</label>
                      <input
                        v-model="form.seasonStartDate"
                        type="date"
                        class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-2.5 py-2 text-xs font-display text-[var(--ink-primary)]"
                      />
                    </div>
                    <div>
                      <label class="block text-[10px] text-[var(--ink-muted)] mb-1">結束日期</label>
                      <input
                        v-model="form.seasonEndDate"
                        type="date"
                        :min="form.seasonStartDate"
                        class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-2.5 py-2 text-xs font-display text-[var(--ink-primary)]"
                      />
                    </div>
                  </div>
                  <div class="mt-1.5 text-[11px] text-[var(--ink-secondary)] font-display">
                    <span v-if="onboardingSeasonDateCheck.valid">
                      區間：{{ form.seasonStartDate }} ～ {{ form.seasonEndDate }}（共 {{ onboardingSeasonDateCheck.days }} 天）
                    </span>
                    <span v-else class="text-[var(--terracotta)] font-bold">
                      {{ onboardingSeasonDateCheck.error }}
                    </span>
                  </div>
                </div>

                <!-- 選擇第一季共同旅行目的地（可放大預覽，開季後鎖定直到下一季） -->
                <div class="pt-1">
                  <MapThemePicker
                    v-model="form.mapTheme"
                    label="選擇第一季旅行目的地"
                  />
                </div>
              </div>

              <div v-if="pendingAdventureMode === 'join'" class="space-y-3">
                <div>
                  <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">對方給你的 6 碼邀請碼</label>
                  <input
                    v-model="partnerCodeInput"
                    type="text"
                    maxlength="8"
                    placeholder="例如：WC2027"
                    class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-center font-display text-base font-bold uppercase tracking-[0.25em]"
                  />
                </div>

                <div
                  v-if="invitePreview"
                  class="rounded-2xl bg-[var(--sage-soft)] border border-[var(--sage)]/35 p-3.5 space-y-1 text-xs"
                >
                  <div class="font-black text-[var(--ink-primary)]">
                    {{ invitePreview.creatorName }} 邀請你加入「{{ invitePreview.name }}」
                  </div>
                  <div v-if="invitePreview.seasonStartDate && invitePreview.seasonEndDate" class="text-[11px] text-[var(--ink-secondary)] font-display">
                    本季區間：{{ invitePreview.seasonStartDate }} ～ {{ invitePreview.seasonEndDate }}（共 {{ invitePreviewDays }} 天）
                  </div>
                  <div v-if="invitePreview.sharedWish" class="text-[11px] text-[var(--ink-secondary)]">
                    兩人慶功心願：{{ invitePreview.sharedWish }}
                  </div>
                  <div v-if="invitePreview.mapTheme" class="text-[11px] text-[var(--ink-secondary)]">
                    本季旅行目的地：<span class="font-bold text-[var(--ink-primary)]">{{ getMapTheme(invitePreview.mapTheme).name }}</span>
                  </div>
                  <div v-if="invitePreview.isFull" class="text-[11px] font-bold text-[var(--terracotta)] pt-0.5">
                    這趟冒險目前已滿 2 人，請確認邀請碼是否正確。
                  </div>
                </div>
              </div>

              <div v-if="authUser" class="pt-1 text-center">
                <button
                  type="button"
                  class="text-[11px] font-bold text-[var(--ink-muted)] hover:text-[var(--ink-primary)] underline underline-offset-2 cursor-pointer"
                  @click="pendingAdventureMode = pendingAdventureMode === 'join' ? 'create' : 'join'; stepError = ''; finishError = ''"
                >
                  {{ pendingAdventureMode === 'join' ? '沒有邀請碼？改成自己開啟新冒險' : '其實有收到旅伴邀請碼？改用邀請碼加入' }}
                </button>
              </div>
            </template>

            <!-- Step 3: 明確目標與目標類型（不預填範例，中性提示，隨時可修改） -->
            <template v-else-if="step === 3">
              <!-- 被邀請加入時：先清楚展示即將加入的冒險名稱、區間天數與慶功心願 -->
              <div
                v-if="pendingAdventureMode === 'join' && invitePreview"
                class="rounded-2xl bg-[var(--sage-soft)] border border-[var(--sage)]/35 p-3.5 space-y-1"
              >
                <div class="text-[10px] font-bold text-[var(--sage)]">
                  即將加入 {{ invitePreview.creatorName }} 的雙人冒險
                </div>
                <div class="text-sm font-black text-[var(--ink-primary)]">
                  {{ invitePreview.name }}
                </div>
                <div v-if="invitePreview.seasonStartDate && invitePreview.seasonEndDate" class="text-[11px] text-[var(--ink-secondary)] font-display">
                  第 {{ invitePreview.seasonNumber }} 季區間：{{ invitePreview.seasonStartDate }} ～ {{ invitePreview.seasonEndDate }}（共 {{ invitePreviewDays }} 天）
                </div>
                <div v-if="invitePreview.sharedWish" class="text-[11px] text-[var(--ink-secondary)]">
                  共同慶功心願：{{ invitePreview.sharedWish }}
                </div>
              </div>

              <div>
                <h2 class="text-lg font-black text-[var(--ink-primary)]">訂下你的本季目標</h2>
                <p class="text-xs text-[var(--ink-secondary)] mt-1">
                  <template v-if="pendingAdventureMode !== 'join' && onboardingSeasonDateCheck.valid">
                    本季共 <b class="text-[var(--ink-primary)]">{{ onboardingSeasonDateCheck.days }} 天</b>（{{ form.seasonStartDate }} ～ {{ form.seasonEndDate }}），挑一種紀錄方式，訂下這段期間想推進的方向（之後隨時可在設定微調）。
                  </template>
                  <template v-else-if="pendingAdventureMode === 'join' && invitePreview && invitePreviewDays > 0">
                    這趟冒險共 <b class="text-[var(--ink-primary)]">{{ invitePreviewDays }} 天</b>，挑一種紀錄方式，訂一個這段期間舒服做得到的目標吧（之後隨時可在設定微調）。
                  </template>
                  <template v-else>
                    挑一種最適合你的紀錄方式，把想完成的事拆成地圖上的 5 個站點（之後隨時可在設定微調）。
                  </template>
                </p>
              </div>

              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="gt in goalTypes"
                  :key="gt.key"
                  type="button"
                  class="rounded-xl p-2.5 text-left border cursor-pointer transition-colors"
                  :class="
                    form.goalType === gt.key
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
                      : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
                  "
                  @click="selectGoalType(gt.key)"
                >
                  <div class="text-xs font-bold">{{ gt.label }}</div>
                  <div class="text-[10px] opacity-75 mt-0.5">{{ gt.hint }}</div>
                </button>
              </div>

              <div class="space-y-3">
                <div>
                  <label class="block text-xs font-bold text-[var(--ink-secondary)] mb-1">目標名稱</label>
                  <input
                    v-model="form.goalTitle"
                    type="text"
                    :placeholder="goalPlaceholders.title"
                    class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-3.5 py-2.5 text-xs font-bold text-[var(--ink-primary)]"
                  />
                </div>

                <div v-if="form.goalType !== 'milestone_only'" class="grid grid-cols-3 gap-2">
                  <div>
                    <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">目前起點</label>
                    <input
                      v-model.number="form.startValue"
                      type="number"
                      step="0.1"
                      :placeholder="goalPlaceholders.start"
                      class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-2.5 py-2 text-xs font-display font-bold"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">本季目標</label>
                    <input
                      v-model.number="form.targetValue"
                      type="number"
                      step="0.1"
                      :placeholder="goalPlaceholders.target"
                      class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-2.5 py-2 text-xs font-display font-bold"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold text-[var(--ink-secondary)] mb-1">單位</label>
                    <input
                      v-model="form.unit"
                      type="text"
                      :placeholder="goalPlaceholders.unit"
                      class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-2.5 py-2 text-xs font-bold"
                    />
                  </div>
                </div>

                <div v-if="form.goalType === 'milestone_only'" class="space-y-2">
                  <label class="block text-[11px] font-bold text-[var(--ink-secondary)]">
                    填寫你的 5 個階段站點（可先寫個大概，之後隨時可改）
                  </label>
                  <div v-for="(_, idx) in form.customMilestoneTitles" :key="idx" class="flex items-center gap-2">
                    <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bg-paper-soft)] font-display text-[11px] font-bold text-[var(--ink-secondary)]">
                      {{ idx + 1 }}
                    </span>
                    <input
                      v-model="form.customMilestoneTitles[idx]"
                      type="text"
                      :placeholder="milestonePlaceholders[idx]"
                      class="flex-1 rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3 py-1.5 text-xs text-[var(--ink-primary)]"
                    />
                  </div>
                </div>

                <div v-else class="rounded-xl bg-[var(--bg-paper-soft)] p-3 text-[11px] text-[var(--ink-secondary)]">
                  <template v-if="hasValidNumericGoalPreview">
                    系統將自動切分 5 個階段站點，每站推進約
                    <b class="text-[var(--ink-primary)]">
                      {{ Math.abs(Math.round(((Number(form.targetValue) - Number(form.startValue)) / 5) * 10) / 10) }} {{ form.unit.trim() || '單位' }}
                    </b>
                    ，之後隨時可在設定後台微調每站獎勵。
                  </template>
                  <template v-else>
                    填好起點與目標數字後，系統會自動幫你切分地圖上的 5 個站點；所有欄位之後都能隨時調整。
                  </template>
                </div>
              </div>
            </template>

            <!-- Step 4: 選填微習慣（預設 0 項不預先勾選） -->
            <template v-else>
              <div>
                <div class="flex items-center justify-between gap-2">
                  <h2 class="text-lg font-black text-[var(--ink-primary)]">日常微習慣（選填）</h2>
                  <button
                    v-if="form.selectedHabits.length > 0"
                    type="button"
                    class="shrink-0 rounded-full bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink-secondary)] hover:text-[var(--terracotta)] cursor-pointer"
                    @click="form.selectedHabits = []"
                  >
                    一鍵清空（已選 {{ form.selectedHabits.length }}）
                  </button>
                  <span v-else class="shrink-0 text-[11px] font-bold text-[var(--ink-muted)]">目前 0 項（可直接啟程）</span>
                </div>
                <p class="text-xs text-[var(--ink-secondary)] mt-1">
                  預設不勾選，可依需要自由勾選或自訂。每次打卡 +1 互動積分，滿 10 點就能換一張真心話或輕鬆大冒險送給對方！
                </p>
              </div>

              <!-- 自訂微習慣輸入列 -->
              <div class="flex gap-1.5 rounded-2xl bg-[var(--bg-paper-soft)] p-2.5 border border-[var(--border-warm)]">
                <input
                  v-model="customHabitInput"
                  type="text"
                  placeholder="自訂微習慣（例如：晚餐後不碰零食）"
                  class="flex-1 min-w-[160px] rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-3 py-2 text-xs text-[var(--ink-primary)]"
                  @keydown.enter.prevent="addCustomHabit"
                />
                <button
                  type="button"
                  class="rounded-xl bg-[var(--ink-primary)] px-3.5 py-2 text-xs font-bold text-[var(--bg-paper)] cursor-pointer"
                  @click="addCustomHabit"
                >
                  加入
                </button>
              </div>

              <div class="space-y-2">
                <button
                  v-for="item in allHabitChoices"
                  :key="item.title"
                  type="button"
                  class="w-full flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-left border cursor-pointer transition-colors"
                  :class="
                    isHabitPicked(item.title)
                      ? 'bg-[var(--sage-soft)] border-[var(--sage)] text-[var(--ink-primary)]'
                      : 'bg-[var(--bg-paper-soft)] border-[var(--border-warm)] text-[var(--ink-secondary)]'
                  "
                  @click="toggleHabitPreset(item)"
                >
                  <div class="pr-2">
                    <div class="text-xs font-bold">{{ item.title }}</div>
                  </div>
                  <span
                    class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border"
                    :class="isHabitPicked(item.title) ? 'bg-[var(--sage)] border-[var(--sage)] text-white' : 'border-[var(--border-strong)]'"
                  >
                    <Check v-if="isHabitPicked(item.title)" class="h-3.5 w-3.5" />
                  </span>
                </button>
              </div>
            </template>
          </div>

          <!-- 步驟驗證／送出錯誤行內提示（永遠顯示於底部操作列上方，不被彈窗遮擋） -->
          <div
            v-if="step > 0 && (stepError || finishError)"
            role="alert"
            class="px-5 py-2 bg-[#fae8df] border-t border-[#d96b43]/30 text-xs font-bold text-[#a13f35]"
          >
            {{ stepError || finishError }}
          </div>

          <!-- 底部上一步 / 下一步 -->
          <div v-if="step > 0" class="flex items-center justify-between gap-2.5 px-5 py-4 border-t border-[var(--border-warm)] bg-[var(--bg-paper)]">
            <button
              v-if="step > 1 || authUser"
              type="button"
              :disabled="isFinishing"
              class="rounded-2xl bg-[var(--bg-paper-soft)] px-4 py-2.5 text-xs font-bold text-[var(--ink-secondary)] cursor-pointer disabled:opacity-50"
              @click="step = step > 1 ? step - 1 : 0; stepError = ''; finishError = ''"
            >
              {{ step > 1 ? '上一步' : '返回選擇' }}
            </button>
            <div v-else />

            <button
              v-if="step < 4"
              type="button"
              class="btn-tactile rounded-2xl bg-[var(--ink-primary)] px-6 py-2.5 text-xs font-bold text-[var(--bg-paper)] cursor-pointer"
              @click="handleNextStep"
            >
              下一步
            </button>
            <button
              v-else
              type="button"
              :disabled="isFinishing"
              class="btn-tactile rounded-2xl bg-[var(--sage)] px-6 py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              @click="finish"
            >
              {{ isFinishing ? '儲存中…' : '踏上旅途' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { Camera, Check, Copy } from 'lucide-vue-next'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { buildSeasonDurationPresets, getDaysBetween, getLocalToday, getSmartSeasonEndDate, isValidLocalDate, validateSeasonDateRange } from '~/utils/seasonDate'
import { useSupabaseSync } from '~/composables/useSupabaseSync'
import { compressImageToWebP } from '~/utils/imageCompress'
import { GOAL_TYPE_OPTIONS } from '~/config/goalTypes'
import {
  AVATAR_PRESETS,
  DEFAULT_HABIT_PRESETS,
  TRAVELER_COLOR_PALETTE,
  hasDuplicateHabitTitle
} from '~/config/presets'
import { MAP_CHARACTER_OPTIONS } from '~/config/characters'
import { getMapTheme } from '~/config/mapThemes'
import type { GoalType } from '~/types/wishcraft'

const emit = defineEmits<{
  (e: 'spaceCreated'): void
}>()

const { appScreen, space, me, completeOnboarding, joinPartnerSpace, showToast } = useWishcraftStore()
const { authUser, pendingInviteCode, pendingAdventureMode, signOut } = useSupabaseSync()

const shouldShowOnboarding = computed(() => appScreen.value === 'onboarding')

const step = ref(1)
const isFinishing = ref(false)
const stepError = ref('')
const finishError = ref('')
const partnerCodeInput = ref(pendingInviteCode.value || '')

interface InviteSpacePreview {
  name: string
  sharedWish: string
  mapTheme?: string
  seasonNumber: number
  seasonStartDate: string
  seasonEndDate: string
  creatorName: string
  isFull: boolean
}

const invitePreview = ref<InviteSpacePreview | null>(null)
const invitePreviewDays = computed(() =>
  invitePreview.value?.seasonStartDate && invitePreview.value?.seasonEndDate
    ? Math.max(0, getDaysBetween(invitePreview.value.seasonStartDate, invitePreview.value.seasonEndDate))
    : 0
)

let previewReqSeq = 0
async function loadInvitePreview(rawCode: string) {
  const code = rawCode.trim().toUpperCase()
  if (code.length < 4) {
    invitePreview.value = null
    return
  }
  const reqId = ++previewReqSeq
  try {
    const res = await $fetch<{ ok: boolean; preview?: InviteSpacePreview }>('/api/space/preview', {
      query: { code }
    })
    if (reqId !== previewReqSeq) return
    invitePreview.value = res.ok && res.preview ? res.preview : null
  } catch {
    if (reqId === previewReqSeq) invitePreview.value = null
  }
}

watch(
  [() => pendingAdventureMode.value, partnerCodeInput, pendingInviteCode],
  ([mode, inputCode, pendingCode]) => {
    if (mode !== 'join') {
      invitePreview.value = null
      return
    }
    loadInvitePreview(inputCode || pendingCode || '')
  },
  { immediate: true }
)

const avatarPresets = AVATAR_PRESETS
const isCustomAvatar = computed(
  () => !avatarPresets.some(p => p.src === form.avatarImage)
)

const colorPalette = TRAVELER_COLOR_PALETTE

const goalTypes: { key: GoalType; label: string; hint: string }[] = GOAL_TYPE_OPTIONS.map(opt => ({
  key: opt.id,
  label: opt.label,
  hint: opt.shortHint
}))

const milestonePlaceholders = [
  '第 1 站達成條件（例：決定主題或完成準備）',
  '第 2 站達成條件（例：做出第一版進度）',
  '第 3 站達成條件（例：完成一半或關鍵里程碑）',
  '第 4 站達成條件（例：修正細節與整理）',
  '第 5 站達成條件（例：正式完成或驗收）'
]

const habitPresets: { title: string; subtitle: string; tier: 'core' | 'bonus' }[] =
  DEFAULT_HABIT_PRESETS.map(p => ({
    title: p.title,
    subtitle: '',
    tier: p.tier
  }))

const customHabitInput = ref('')
const customHabitTier = ref<'core' | 'bonus'>('core')
const customHabitsList = ref<{ title: string; subtitle: string; tier: 'core' | 'bonus' }[]>([])
const allHabitChoices = computed(() => [...customHabitsList.value, ...habitPresets])

function addCustomHabit() {
  const title = customHabitInput.value.trim()
  if (!title) return
  if (hasDuplicateHabitTitle(allHabitChoices.value.map(h => h.title), title)) {
    // 若清單裡已經有同名習慣但尚未勾選，直接幫使用者勾起來
    const existing = allHabitChoices.value.find(h => hasDuplicateHabitTitle([h.title], title))
    if (existing && !isHabitPicked(existing.title)) {
      form.selectedHabits = [...form.selectedHabits, existing]
    }
    customHabitInput.value = ''
    return
  }
  const newItem = {
    title,
    subtitle: '',
    tier: customHabitTier.value
  }
  customHabitsList.value.unshift(newItem)
  form.selectedHabits = [newItem, ...form.selectedHabits]
  customHabitInput.value = ''
}

const form = reactive({
  spaceName: '',
  name: '',
  avatarImage: '/images/avatar-a.jpg',
  mapCharacterId: 'traveler-beret',
  color: '#d96b43',
  goalTitle: '',
  goalType: 'numeric_up' as GoalType,
  startValue: null as number | null,
  targetValue: null as number | null,
  unit: '',
  customMilestoneTitles: ['', '', '', '', ''],
  sharedWish: '',
  mapTheme: 'fresh',
  seasonStartDate: getLocalToday(),
  seasonEndDate: getSmartSeasonEndDate(getLocalToday(), 90),
  selectedHabits: [] as { title: string; subtitle: string; tier: 'core' | 'bonus' }[]
})

// 行動裝置切換 App 若被系統回收重載，自動暫存草稿於 sessionStorage 避免填到一半跳回第 1 步
const draftStorageKey = computed(() => `wishcraft:onboardingDraft:${authUser.value?.id || 'demo'}`)

function restoreOnboardingDraft() {
  if (typeof window === 'undefined') return
  try {
    const raw = window.sessionStorage.getItem(draftStorageKey.value)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      if (typeof parsed.step === 'number' && parsed.step >= 1 && parsed.step <= 4) {
        step.value = parsed.step
      }
      if (typeof parsed.partnerCodeInput === 'string' && parsed.partnerCodeInput) {
        partnerCodeInput.value = parsed.partnerCodeInput
      }
      if (parsed.form && typeof parsed.form === 'object') {
        const f = parsed.form
        if (typeof f.spaceName === 'string') form.spaceName = f.spaceName
        if (typeof f.name === 'string') form.name = f.name
        if (typeof f.avatarImage === 'string' && f.avatarImage) form.avatarImage = f.avatarImage
        if (typeof f.mapCharacterId === 'string' && f.mapCharacterId) form.mapCharacterId = f.mapCharacterId
        if (typeof f.color === 'string' && f.color) form.color = f.color
        if (typeof f.goalTitle === 'string') form.goalTitle = f.goalTitle
        if (f.goalType === 'numeric_up' || f.goalType === 'weight_loss' || f.goalType === 'milestone_only') {
          form.goalType = f.goalType
        }
        if (typeof f.startValue === 'number' || f.startValue === null) form.startValue = f.startValue
        if (typeof f.targetValue === 'number' || f.targetValue === null) form.targetValue = f.targetValue
        if (typeof f.unit === 'string') form.unit = f.unit
        if (Array.isArray(f.customMilestoneTitles) && f.customMilestoneTitles.length === 5) {
          form.customMilestoneTitles = f.customMilestoneTitles.map((x: unknown) => String(x ?? ''))
        }
        if (typeof f.sharedWish === 'string') form.sharedWish = f.sharedWish
        if (typeof f.mapTheme === 'string' && f.mapTheme) form.mapTheme = f.mapTheme
        if (typeof f.seasonStartDate === 'string' && f.seasonStartDate) form.seasonStartDate = f.seasonStartDate
        if (typeof f.seasonEndDate === 'string' && f.seasonEndDate) form.seasonEndDate = f.seasonEndDate
        if (Array.isArray(f.selectedHabits)) form.selectedHabits = f.selectedHabits
      }
    }
  } catch {
    // ignore corrupted draft
  }
}

function saveOnboardingDraft() {
  if (typeof window === 'undefined') return
  try {
    const safeAvatar = form.avatarImage.startsWith('data:') ? '' : form.avatarImage
    window.sessionStorage.setItem(
      draftStorageKey.value,
      JSON.stringify({
        step: step.value,
        partnerCodeInput: partnerCodeInput.value,
        form: {
          ...form,
          avatarImage: safeAvatar
        }
      })
    )
  } catch {
    // ignore quota / private mode errors
  }
}

function clearOnboardingDraft() {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(draftStorageKey.value)
  } catch {
    // ignore storage errors
  }
}

restoreOnboardingDraft()

watch(
  [step, partnerCodeInput, () => ({ ...form, customMilestoneTitles: [...form.customMilestoneTitles], selectedHabits: [...form.selectedHabits] })],
  () => {
    saveOnboardingDraft()
  },
  { deep: true }
)

const goalPlaceholders = computed(() => {
  if (form.goalType === 'weight_loss') {
    return {
      title: '想慢慢降低的目標（例：體脂、外食花費、螢幕時間）',
      start: '例：65',
      target: '例：60',
      unit: '例：kg、元'
    }
  }
  if (form.goalType === 'milestone_only') {
    return {
      title: '想分階段完成的事（例：學一項技能、整理房間、完成專案）',
      start: '',
      target: '',
      unit: ''
    }
  }
  return {
    title: '想一步步累積的目標（例：運動次數、閱讀本數、儲蓄金額）',
    start: '例：0',
    target: '例：30',
    unit: '例：次、本、km'
  }
})

const hasValidNumericGoalPreview = computed(() => {
  const s = form.startValue
  const t = form.targetValue
  return typeof s === 'number' && Number.isFinite(s) && typeof t === 'number' && Number.isFinite(t) && s !== t
})

const seasonDurationPresets = computed(() => buildSeasonDurationPresets(form.seasonStartDate || getLocalToday()))
const onboardingSeasonDateCheck = computed(() => validateSeasonDateRange(form.seasonStartDate, form.seasonEndDate))

watch(
  () => form.seasonStartDate,
  (nextStart, prevStart) => {
    if (!isValidLocalDate(nextStart) || !isValidLocalDate(prevStart) || nextStart === prevStart) return
    const prevSpan = form.seasonEndDate ? getDaysBetween(prevStart, form.seasonEndDate) : 90
    const safeSpan = prevSpan > 0 ? prevSpan : 90
    form.seasonEndDate = getSmartSeasonEndDate(nextStart, safeSpan)
  }
)

watch(
  shouldShowOnboarding,
  visible => {
    if (!visible) return
    stepError.value = ''
    finishError.value = ''
    isFinishing.value = false
    partnerCodeInput.value = pendingInviteCode.value || ''
    form.selectedHabits = []
    form.goalTitle = ''
    form.startValue = null
    form.targetValue = null
    form.unit = ''
    form.customMilestoneTitles = ['', '', '', '', '']
    const today = getLocalToday()
    form.seasonStartDate = today
    form.seasonEndDate = getSmartSeasonEndDate(today, 90)
    if (authUser.value) {
      form.name = me.value.name || ''
      form.avatarImage = me.value.avatarImage || '/images/avatar-a.jpg'
      form.color = me.value.color || '#d96b43'
      form.spaceName = ''
      form.sharedWish = ''
      // 已有旅人檔案但目前無進行中旅程（例如剛離開／封存或重整）：先顯示啟程選擇頁，可直接輸邀請碼歸位或開新旅程
      step.value = me.value.name ? 0 : 1
    } else {
      step.value = 1
      form.name = me.value.name || ''
      form.avatarImage = me.value.avatarImage || '/images/avatar-a.jpg'
      form.color = me.value.color || '#d96b43'
      form.spaceName = space.value.name || ''
      form.sharedWish = space.value.sharedWish || ''
    }
  },
  { immediate: true }
)

function startCreateFlow() {
  pendingAdventureMode.value = 'create'
  finishError.value = ''
  step.value = 1
}

function startJoinWithSetup() {
  pendingAdventureMode.value = 'join'
  finishError.value = ''
  step.value = 1
}

async function handleQuickJoin() {
  const code = partnerCodeInput.value.trim().toUpperCase()
  if (!code || isFinishing.value) return
  isFinishing.value = true
  finishError.value = ''
  try {
    const res = await joinPartnerSpace(code)
    if (!res.ok) {
      finishError.value = res.error || '無法加入旅途，請確認邀請碼是否正確。'
      return
    }
    partnerCodeInput.value = ''
    showToast('歡迎回到旅途！資料已同步')
  } finally {
    isFinishing.value = false
  }
}

async function handleSignOutFromWizard() {
  if (isFinishing.value) return
  try {
    clearOnboardingDraft()
    await signOut()
    showToast('已登出帳號')
  } catch {
    finishError.value = '登出失敗，請稍後再試。'
  }
}

function validateGoalStep(): string | null {
  if (!form.goalTitle.trim()) {
    return '請先寫下這季想完成的目標名稱'
  }
  if (form.goalType !== 'milestone_only') {
    const startVal = form.startValue
    const targetVal = form.targetValue
    if (typeof startVal !== 'number' || !Number.isFinite(startVal) || typeof targetVal !== 'number' || !Number.isFinite(targetVal)) {
      return '請填入目前起點與本季目標數值'
    }
    if (startVal === targetVal) {
      return '起點與目標數值需不同，才能計算前進進度'
    }
    if (form.goalType === 'weight_loss' && targetVal > startVal) {
      return '數值遞減的目標應小於起點（想往上累積可切到「數值累積」）'
    }
    if (form.goalType === 'numeric_up' && targetVal < startVal) {
      return '數值累積的目標應大於起點（想往下減少可切到「數值遞減」）'
    }
  }
  return null
}

watch(
  () => [form.name, form.seasonStartDate, form.seasonEndDate, form.goalTitle, form.goalType, form.startValue, form.targetValue, partnerCodeInput.value],
  () => {
    if (stepError.value) stepError.value = ''
  }
)

function handleNextStep() {
  stepError.value = ''
  if (step.value === 1) {
    if (!form.name.trim()) {
      stepError.value = '請先輸入你的暱稱喔'
      return
    }
    // 旅伴若已在前一步填好邀請碼，直接跳到第 3 步設定自己的目標，少繞一圈
    if (pendingAdventureMode.value === 'join' && (partnerCodeInput.value || pendingInviteCode.value).trim()) {
      step.value = 3
      return
    }
  }
  if (step.value === 2) {
    if (pendingAdventureMode.value === 'join' && !(partnerCodeInput.value || pendingInviteCode.value).trim()) {
      stepError.value = '請先輸入旅伴的 6 碼邀請碼'
      return
    }
    if (pendingAdventureMode.value !== 'join' && !onboardingSeasonDateCheck.value.valid) {
      stepError.value = onboardingSeasonDateCheck.value.error
      return
    }
  }
  if (step.value === 3) {
    const goalErr = validateGoalStep()
    if (goalErr) {
      stepError.value = goalErr
      return
    }
  }
  step.value++
}

function selectGoalType(key: GoalType) {
  form.goalType = key
}

function isHabitPicked(title: string) {
  return form.selectedHabits.some(h => h.title === title)
}

function toggleHabitPreset(item: { title: string; subtitle: string; tier: 'core' | 'bonus' }) {
  if (isHabitPicked(item.title)) {
    form.selectedHabits = form.selectedHabits.filter(h => h.title !== item.title)
  } else {
    form.selectedHabits = [...form.selectedHabits, item]
  }
}

async function onUploadAvatar(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    form.avatarImage = await compressImageToWebP(file, 400, 0.82)
    showToast('已套用自訂頭像')
  } catch {
    showToast('頭像讀取失敗，請換一張試試')
  } finally {
    input.value = ''
  }
}

async function copyCode() {
  if (!import.meta.client) return
  try {
    await navigator.clipboard.writeText(space.value.inviteCode)
    showToast(`已複製邀請碼 ${space.value.inviteCode}`)
  } catch {
    showToast(`邀請碼：${space.value.inviteCode}`)
  }
}

async function finish() {
  if (isFinishing.value) return
  finishError.value = ''
  if (pendingAdventureMode.value === 'join' && !(partnerCodeInput.value || pendingInviteCode.value).trim()) {
    finishError.value = '請先輸入旅伴的邀請碼'
    return
  }
  if (pendingAdventureMode.value !== 'join' && !onboardingSeasonDateCheck.value.valid) {
    finishError.value = onboardingSeasonDateCheck.value.error
    return
  }
  const goalErr = validateGoalStep()
  if (goalErr) {
    finishError.value = goalErr
    return
  }
  isFinishing.value = true
  const isCreator = Boolean(authUser.value && pendingAdventureMode.value !== 'join')
  const normalizedMilestones = form.customMilestoneTitles.map((title, idx) => title.trim() || `第 ${idx + 1} 站`)
  try {
    const result = await completeOnboarding({
      spaceName: form.spaceName,
      name: form.name,
      avatarImage: form.avatarImage,
      mapCharacterId: form.mapCharacterId,
      color: form.color,
      goalTitle: form.goalTitle.trim(),
      goalType: form.goalType,
      startValue: form.goalType === 'milestone_only' ? 0 : Number(form.startValue),
      targetValue: form.goalType === 'milestone_only' ? 5 : Number(form.targetValue),
      unit: form.goalType === 'milestone_only' ? '站' : form.unit.trim(),
      customMilestoneTitles: normalizedMilestones,
      partnerInviteCode: pendingAdventureMode.value === 'join' ? partnerCodeInput.value || pendingInviteCode.value : undefined,
      sharedWish: form.sharedWish,
      mapTheme: form.mapTheme,
      seasonStartDate: form.seasonStartDate,
      seasonEndDate: form.seasonEndDate,
      selectedHabits: form.selectedHabits
    })
    if (!result.ok) {
      finishError.value = result.error || '儲存失敗，請稍後再試。'
      return
    }
    clearOnboardingDraft()
    if (isCreator) emit('spaceCreated')
  } catch {
    finishError.value = '儲存失敗，請稍後再試。'
  } finally {
    isFinishing.value = false
  }
}
</script>
