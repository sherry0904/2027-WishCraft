<template>
  <div class="space-y-5 pb-4">
    <!-- 紀念冊頂部四頁籤（明信片 / 支線冊 / 互動卡 / 許願池） -->
    <div class="space-y-3 pb-4 border-b border-[var(--border-warm)]">
      <div class="flex items-center justify-between gap-2">
        <p class="text-xs text-[var(--ink-secondary)]">收錄明信片、支線、互動卡與許願</p>
        <button
          type="button"
          class="btn-tactile shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[var(--terracotta)] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
          @click="$emit('openCompose')"
        >
          <PenLine class="h-3.5 w-3.5" />
          <span>寫明信片</span>
        </button>
      </div>

      <div class="grid grid-cols-4 gap-1.5">
        <button
          type="button"
          class="relative inline-flex items-center justify-center gap-1 rounded-2xl py-2.5 px-1 text-[11px] font-bold whitespace-nowrap border cursor-pointer transition-colors"
          :class="
            albumTab === 'postcards'
              ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
              : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
          "
          @click="albumTab = 'postcards'"
        >
          <Mail class="h-3.5 w-3.5 shrink-0" />
          <span>明信片</span>
          <span
            v-if="postcardAlertCount > 0"
            class="absolute -top-1.5 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--terracotta)] px-1 text-[9px] text-white shadow-sm"
          >
            {{ postcardAlertCount }}
          </span>
        </button>
        <button
          type="button"
          class="relative inline-flex items-center justify-center gap-1 rounded-2xl py-2.5 px-1 text-[11px] font-bold whitespace-nowrap border cursor-pointer transition-colors"
          :class="
            albumTab === 'campfire'
              ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
              : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
          "
          @click="albumTab = 'campfire'"
        >
          <Flame class="h-3.5 w-3.5 shrink-0" />
          <span>支線冊</span>
          <span
            v-if="waitingForMeSideQuestCount > 0"
            class="absolute -top-1.5 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--terracotta)] px-1 text-[9px] text-white shadow-sm"
          >
            {{ waitingForMeSideQuestCount }}
          </span>
        </button>
        <button
          type="button"
          class="relative inline-flex items-center justify-center gap-1 rounded-2xl py-2.5 px-1 text-[11px] font-bold whitespace-nowrap border cursor-pointer transition-colors"
          :class="
            albumTab === 'cards'
              ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
              : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
          "
          @click="albumTab = 'cards'"
        >
          <Ticket class="h-3.5 w-3.5 shrink-0" />
          <span>互動卡</span>
          <span
            v-if="pendingInteractionCardCount > 0"
            class="absolute -top-1.5 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--terracotta)] px-1 text-[9px] text-white shadow-sm"
          >
            {{ pendingInteractionCardCount }}
          </span>
        </button>
        <button
          type="button"
          class="relative inline-flex items-center justify-center gap-1 rounded-2xl py-2.5 px-1 text-[11px] font-bold whitespace-nowrap border cursor-pointer transition-colors"
          :class="
            albumTab === 'wishes'
              ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
              : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
          "
          @click="albumTab = 'wishes'"
        >
          <Sparkles class="h-3.5 w-3.5 shrink-0" />
          <span>許願池</span>
          <span
            v-if="pendingWishResponseCount > 0"
            class="absolute -top-1.5 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--terracotta)] px-1 text-[9px] text-white shadow-sm"
          >
            {{ pendingWishResponseCount }}
          </span>
        </button>
      </div>
    </div>

    <!-- 分頁 1：明信片與核銷券 -->
    <template v-if="albumTab === 'postcards'">
      <div class="flex items-center justify-between gap-2 px-0.5">
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            v-for="tab in filterTabs"
            :key="tab.key"
            type="button"
            class="inline-flex items-center gap-1 shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors"
            :class="
              filter === tab.key
                ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                : 'bg-[var(--bg-card)] text-[var(--ink-secondary)] border border-[var(--border-warm)]'
            "
            @click="filter = tab.key"
          >
            <span>{{ tab.label }}</span>
            <span
              v-if="tab.key === 'coupons' && pendingCouponAlertCount > 0"
              class="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--terracotta)] px-1 text-[9px] font-black text-white"
            >
              {{ pendingCouponAlertCount }}
            </span>
          </button>
        </div>

        <select
          v-if="postcardMonthOptions.length > 1"
          v-model="postcardMonth"
          aria-label="篩選明信片月份"
          class="shrink-0 rounded-full bg-[var(--bg-card)] border border-[var(--border-strong)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--ink-primary)] focus:outline-none focus:border-[var(--terracotta)] cursor-pointer"
        >
          <option value="all">全部月份</option>
          <option v-for="m in postcardMonthOptions" :key="m.key" :value="m.key">
            {{ m.label }} ({{ m.count }})
          </option>
        </select>
      </div>

      <div v-if="filteredPostcards.length === 0" class="atlas-card rounded-3xl p-8 text-center">
        <div class="text-sm font-bold text-[var(--ink-primary)]">
          {{
            postcardMonth !== 'all'
              ? '這個月份沒有符合條件的明信片'
              : filter === 'coupons'
                ? '目前還沒有附帶現實小券的明信片'
                : '信箱目前沒有明信片'
          }}
        </div>
        <p class="text-xs text-[var(--ink-secondary)] mt-1">
          {{
            filter === 'coupons'
              ? '寄明信片時順手填寫「附贈一張現實小券」，就會收錄在這裡方便查詢與蓋章紀念。'
              : '寄出的明信片會自動蓋上當下站點郵戳，並換上寄件人的專屬代表色邊框。'
          }}
        </p>
      </div>

      <div v-else class="space-y-4">
        <article
          v-for="card in visiblePostcards"
          :key="card.id"
          class="postcard-frame rounded-3xl p-5 transition-colors overflow-hidden"
          :style="{ borderTopWidth: '5px', borderTopColor: travelers[card.fromId].color }"
          @click="card.toId === activePlayerId && !card.read && markPostcardRead(card.id)"
        >
          <div class="flex items-start justify-between gap-3 pb-3 border-b border-dashed border-[var(--border-strong)]">
            <div class="flex items-center gap-2.5">
              <img
                :src="travelers[card.fromId].avatarImage"
                :alt="travelers[card.fromId].name"
                decoding="async"
                class="h-10 w-10 shrink-0 rounded-full object-cover border border-[var(--border-strong)] transform-gpu [backface-visibility:hidden]"
              />
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-sm font-black text-[var(--ink-primary)]">
                    {{ travelers[card.fromId].name }}
                  </span>
                  <span
                    v-if="card.toId === activePlayerId && !card.read"
                    class="rounded-full bg-[var(--terracotta)] px-2 py-0.5 text-[9px] font-bold text-white"
                  >
                    未讀
                  </span>
                  <span
                    v-if="card.fromId === activePlayerId && card.couponStatus === 'requested'"
                    class="rounded-full bg-[var(--amber)] px-2 py-0.5 text-[9px] font-bold text-white"
                  >
                    對方召喚兌現
                  </span>
                  <span
                    v-else-if="card.toId === activePlayerId && card.couponStatus === 'fulfilled'"
                    class="rounded-full bg-[var(--sage)] px-2 py-0.5 text-[9px] font-bold text-white"
                  >
                    待驗收蓋章
                  </span>
                </div>
                <div class="text-[11px] font-bold mt-0.5 flex flex-wrap items-center gap-x-1" :style="{ color: getStationBorderColor(card.stationIndex) }">
                  <span>{{ formatPostcardLocationLabel({ stationIndex: card.stationIndex, postmarkLabel: card.postmarkLabel, fallbackLandmark: getStationLandmark(card.stationIndex) }) }}</span>
                </div>
              </div>
            </div>

            <div class="stamp-perforated flex h-11 min-w-12 px-1.5 flex-col items-center justify-center rounded-lg shrink-0 text-[var(--ink-secondary)]">
              <span class="font-display text-[9px] font-bold text-[var(--ink-muted)] leading-none whitespace-nowrap">
                {{ parsePostcardStampDate(card.createdAt).year }}
              </span>
              <span class="font-display text-[11px] font-black leading-tight whitespace-nowrap text-[var(--ink-primary)] mt-0.5">
                {{ parsePostcardStampDate(card.createdAt).monthDay }}
              </span>
            </div>
          </div>

          <p class="mt-3.5 text-sm leading-relaxed text-[var(--ink-primary)] whitespace-pre-line">
            {{ card.message }}
          </p>

          <!-- 現實核銷小券 -->
          <div
            v-if="card.couponTitle"
            class="mt-4 rounded-2xl border border-dashed p-3.5 space-y-2.5"
            :class="
              card.couponStatus === 'verified'
                ? 'border-[var(--sage)]/45 bg-[var(--sage-soft)]'
                : 'border-[var(--amber)] bg-[var(--amber-soft)]'
            "
          >
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-start gap-2">
                <Ticket class="h-4 w-4 text-[var(--amber)] shrink-0 mt-0.5" />
                <div>
                  <div class="text-[10px] font-bold text-[var(--ink-secondary)]">
                    {{ travelers[card.fromId].name }} 承諾的現實小券
                  </div>
                  <div class="text-xs font-black text-[var(--ink-primary)] mt-0.5">
                    {{ card.couponTitle }}
                  </div>
                </div>
              </div>
              <span
                v-if="card.couponStatus === 'verified'"
                class="shrink-0 rounded-full bg-[var(--sage)] px-2.5 py-0.5 text-[10px] font-bold text-white"
              >
                已實現 · {{ card.couponVerifiedAt }}
              </span>
            </div>

            <div v-if="card.couponStatus !== 'verified'" class="flex flex-wrap items-center justify-between gap-2 pt-1">
              <template v-if="!card.couponStatus || card.couponStatus === 'unused'">
                <span class="text-[11px] text-[var(--ink-secondary)]">
                  {{ card.toId === activePlayerId ? '想用時按下通知對方兌現' : `等待 ${travelers[card.toId].name} 使用` }}
                </span>
                <button
                  v-if="card.toId === activePlayerId"
                  type="button"
                  class="btn-tactile inline-flex items-center gap-1 rounded-xl bg-[var(--amber)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  @click.stop="requestCouponRedeem(card.id)"
                >
                  <Bell class="h-3.5 w-3.5" />
                  <span>召喚 {{ travelers[card.fromId].name }} 兌現</span>
                </button>
              </template>

              <template v-else-if="card.couponStatus === 'requested'">
                <span class="text-[11px] font-bold text-[var(--terracotta)]">
                  {{
                    card.fromId === activePlayerId
                      ? `${travelers[card.toId].name} 正在召喚你兌現這張券`
                      : `已通知 ${travelers[card.fromId].name}，等待對方確認`
                  }}
                </span>
                <button
                  v-if="card.fromId === activePlayerId"
                  type="button"
                  class="btn-tactile inline-flex items-center gap-1 rounded-xl bg-[var(--sage)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  @click.stop="fulfillCouponRedeem(card.id)"
                >
                  <Check class="h-3.5 w-3.5" />
                  <span>我已在現實中兌現</span>
                </button>
              </template>

              <template v-else-if="card.couponStatus === 'fulfilled'">
                <span class="text-[11px] font-bold text-[var(--sage)]">
                  {{
                    card.toId === activePlayerId
                      ? `${travelers[card.fromId].name} 已完成兌現，點擊驗收蓋章`
                      : `等待 ${travelers[card.toId].name} 驗收蓋章`
                  }}
                </span>
                <button
                  v-if="card.toId === activePlayerId"
                  type="button"
                  class="btn-tactile inline-flex items-center gap-1 rounded-xl bg-[var(--sage)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  @click.stop="verifyCouponRedeem(card.id)"
                >
                  <CheckCircle2 class="h-3.5 w-3.5" />
                  <span>驗收蓋章</span>
                </button>
              </template>
            </div>
          </div>
        </article>

        <button
          v-if="visiblePostcards.length < filteredPostcards.length"
          type="button"
          class="w-full rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] py-2.5 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
          @click="visibleCount.postcards += PAGE_SIZE"
        >
          查看更多（還有 {{ filteredPostcards.length - visiblePostcards.length }} 筆）
        </button>
      </div>
    </template>

    <!-- 分頁 2：問答與挑戰冊 -->
    <template v-else-if="albumTab === 'campfire'">
      <section class="pb-5 border-b border-[var(--border-warm)] space-y-3">
        <div class="flex items-center gap-2">
          <Clock class="h-4 w-4 text-[var(--amber)]" />
          <h3 class="text-sm font-black text-[var(--ink-primary)]">進行中（等待彼此完成）</h3>
        </div>

        <div
          v-if="pendingQuestions.length === 0 && pendingChallenges.length === 0"
          class="rounded-2xl bg-[var(--bg-paper-soft)] p-4 text-center text-xs text-[var(--ink-secondary)]"
        >
          目前沒有待回應的支線。點擊側邊懸浮球即可開啟今天的問答與挑戰。
        </div>

        <div
          v-for="q in pendingQuestions"
          :key="q.id"
          class="rounded-2xl bg-[var(--bg-paper-soft)] p-4 border border-[var(--amber)]/40 space-y-2.5"
        >
          <div class="flex items-center justify-between text-[11px] font-bold text-[var(--amber)]">
            <span>問答進行中</span>
            <span>{{ q.date }}</span>
          </div>
          <p class="text-xs font-bold text-[var(--ink-primary)]">「{{ q.prompt }}」</p>

          <div v-if="!q.answers[activePlayerId]" class="space-y-2">
            <div class="text-[11px] font-bold text-[var(--terracotta)]">
              {{ partner.name }} 已作答，送出你的答案即可解鎖
            </div>
            <textarea
              v-model="pendingReplyMap[q.id]"
              rows="2"
              placeholder="輸入你的回答..."
              class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] p-2.5 text-xs"
            />
            <button
              type="button"
              :disabled="!(pendingReplyMap[q.id] || '').trim()"
              class="btn-tactile w-full rounded-xl bg-[var(--terracotta)] py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-45"
              @click="submitPendingQuestion(q.id)"
            >
              送出並解鎖對方回答
            </button>
          </div>

          <div v-else class="text-xs text-[var(--ink-secondary)]">
            你已作答：「{{ q.answers[activePlayerId] }}」<br />
            <span class="text-[11px] text-[var(--ink-muted)]">等待 {{ partner.name }} 回應中</span>
          </div>
        </div>

        <div
          v-for="c in pendingChallenges"
          :key="c.id"
          class="rounded-2xl bg-[var(--bg-paper-soft)] p-4 border border-[var(--sage)]/40 space-y-2.5"
        >
          <div class="flex items-center justify-between text-[11px] font-bold text-[var(--sage)]">
            <span>挑戰進行中</span>
            <span>{{ c.date }}</span>
          </div>
          <p class="text-xs font-bold text-[var(--ink-primary)]">「{{ c.prompt }}」</p>

          <div v-if="!c.submissions[activePlayerId]" class="space-y-2">
            <div
              v-if="c.submissions[partner.id]"
              class="text-[11px] font-bold text-[var(--sage)]"
            >
              {{ partner.name }} 已完成，送出你的紀錄即可解鎖查看
            </div>
            <div
              v-else-if="c.acceptedBy.includes(partner.id)"
              class="text-[11px] font-bold text-[var(--amber)]"
            >
              {{ partner.name }} 已收藏這題，邀請你一起完成
            </div>
            <input
              v-model="pendingReplyMap[c.id]"
              type="text"
              placeholder="輸入挑戰心得..."
              class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
            <div class="flex items-center justify-between gap-2">
              <label class="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] px-3 py-1.5 text-[11px] font-bold text-[var(--ink-secondary)] cursor-pointer">
                <Camera class="h-3.5 w-3.5" />
                <span>{{ pendingPhotoMap[c.id] ? '已附照片（可更換）' : '附加照片' }}</span>
                <input type="file" accept="image/*" class="hidden" @change="onPickPendingPhoto(c.id, $event)" />
              </label>
              <button
                type="button"
                :disabled="!(pendingReplyMap[c.id] || '').trim() && !pendingPhotoMap[c.id]"
                class="btn-tactile rounded-xl bg-[var(--sage)] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer disabled:opacity-45"
                @click="submitPendingChallenge(c.id)"
              >
                完成挑戰
              </button>
            </div>
            <div v-if="pendingPhotoMap[c.id]" class="relative inline-block">
              <button
                type="button"
                class="group relative block overflow-hidden rounded-xl border border-[var(--border-warm)] cursor-zoom-in"
                @click="openPhotoLightbox(pendingPhotoMap[c.id], '挑戰照片預覽')"
              >
                <img
                  :src="pendingPhotoMap[c.id]"
                  alt="挑戰照片預覽"
                  class="max-h-40 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                />
                <span class="pointer-events-none absolute left-1.5 bottom-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                  <Maximize2 class="h-2.5 w-2.5" />
                  <span>全圖</span>
                </span>
              </button>
              <button
                type="button"
                class="absolute top-1.5 right-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                @click="pendingPhotoMap[c.id] = ''"
              >
                移除
              </button>
            </div>
          </div>

          <div v-else class="space-y-2 text-xs text-[var(--ink-secondary)]">
            <p>你已完成：「{{ c.submissions[activePlayerId]?.note }}」，等待 {{ partner.name }} 接力完成。</p>
            <button
              v-if="c.submissions[activePlayerId]?.photoDataUrl"
              type="button"
              class="group relative block overflow-hidden rounded-xl border border-[var(--border-warm)] cursor-zoom-in"
              @click="openPhotoLightbox(c.submissions[activePlayerId]!.photoDataUrl!, `${travelers[activePlayerId].name}：${c.submissions[activePlayerId]?.note || ''}`)"
            >
              <img
                :src="c.submissions[activePlayerId]?.photoDataUrl"
                alt="我的挑戰照片"
                loading="lazy"
                class="max-h-36 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
              <span class="pointer-events-none absolute right-1.5 bottom-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                <Maximize2 class="h-2.5 w-2.5" />
                <span>看全圖</span>
              </span>
            </button>
          </div>
        </div>
      </section>

      <section class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-sm font-black text-[var(--ink-primary)]">雙方已完成的問答與挑戰</h3>
          <div
            v-if="completedSideQuests.length > 0"
            class="inline-flex items-center rounded-xl bg-[var(--bg-paper-soft)] p-0.5 border border-[var(--border-warm)] text-[11px] font-bold"
          >
            <button
              v-for="opt in campfireFilterTabs"
              :key="opt.key"
              type="button"
              class="rounded-lg px-2 py-0.5 transition-colors cursor-pointer"
              :class="
                campfireFilter === opt.key
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                  : 'text-[var(--ink-secondary)]'
              "
              @click="campfireFilter = opt.key"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>

        <div
          v-if="filteredCompletedSideQuests.length === 0"
          class="text-xs text-[var(--ink-secondary)] text-center py-4"
        >
          {{
            completedSideQuests.length === 0
              ? '目前尚未有雙方完成的紀錄（未參與的題目會自動略過）。'
              : '這個分類目前還沒有雙方完成的紀錄。'
          }}
        </div>

        <template v-for="entry in visibleCompletedSideQuests" :key="entry.id">
          <div
            v-if="entry.kind === 'question' && entry.question"
            class="rounded-2xl bg-[var(--bg-paper-soft)] p-4 border border-[var(--border-warm)] space-y-2"
          >
            <div class="flex items-center justify-between text-[11px] text-[var(--ink-muted)] font-medium">
              <span>雙人問答</span>
              <span>出題 {{ entry.question.date }}</span>
            </div>
            <div class="text-xs font-bold text-[var(--ink-primary)]">「{{ entry.question.prompt }}」</div>
            <div class="space-y-1.5 pt-1">
              <div class="rounded-xl bg-[var(--bg-paper)] p-2.5 text-xs space-y-1">
                <div class="flex items-center justify-between">
                  <span class="font-bold" :style="{ color: travelers.A.color }">{{ travelers.A.name }}</span>
                  <span v-if="entry.question.answeredAt?.A" class="text-[10px] text-[var(--ink-muted)]">回覆 {{ entry.question.answeredAt.A }}</span>
                </div>
                <div class="text-[var(--ink-primary)]">{{ entry.question.answers.A }}</div>
              </div>
              <div class="rounded-xl bg-[var(--bg-paper)] p-2.5 text-xs space-y-1">
                <div class="flex items-center justify-between">
                  <span class="font-bold" :style="{ color: travelers.B.color }">{{ travelers.B.name }}</span>
                  <span v-if="entry.question.answeredAt?.B" class="text-[10px] text-[var(--ink-muted)]">回覆 {{ entry.question.answeredAt.B }}</span>
                </div>
                <div class="text-[var(--ink-primary)]">{{ entry.question.answers.B }}</div>
              </div>
            </div>
          </div>

          <div
            v-else-if="entry.kind === 'challenge' && entry.challenge"
            class="rounded-2xl bg-[var(--bg-paper-soft)] p-4 border border-[var(--border-warm)] space-y-2.5"
          >
            <div class="flex items-center justify-between text-[11px] text-[var(--ink-muted)] font-medium">
              <span>雙人小挑戰</span>
              <span>出題 {{ entry.challenge.date }}</span>
            </div>
            <div class="text-xs font-bold text-[var(--ink-primary)]">「{{ entry.challenge.prompt }}」</div>
            <div class="grid grid-cols-2 gap-2">
              <div v-for="pid in (['A', 'B'] as const)" :key="pid" class="rounded-xl bg-[var(--bg-paper)] p-2.5 space-y-1.5">
                <div class="flex items-center justify-between">
                  <span class="text-[11px] font-bold" :style="{ color: travelers[pid].color }">{{ travelers[pid].name }}</span>
                  <span v-if="entry.challenge.submissions[pid]?.doneAt" class="text-[9.5px] text-[var(--ink-muted)]">完成 {{ entry.challenge.submissions[pid]?.doneAt }}</span>
                </div>
                <button
                  v-if="entry.challenge.submissions[pid]?.photoDataUrl"
                  type="button"
                  class="group relative block w-full overflow-hidden rounded-lg cursor-zoom-in"
                  @click="openPhotoLightbox(entry.challenge.submissions[pid]!.photoDataUrl!, `${travelers[pid].name}：${entry.challenge.submissions[pid]?.note || ''}`)"
                >
                  <img
                    :src="entry.challenge.submissions[pid]?.photoDataUrl"
                    alt="挑戰紀念照"
                    loading="lazy"
                    class="w-full h-28 object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                  <span class="pointer-events-none absolute right-1.5 bottom-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                    <Maximize2 class="h-2.5 w-2.5" />
                    <span>全圖</span>
                  </span>
                </button>
                <p class="text-[11px] text-[var(--ink-primary)]">{{ entry.challenge.submissions[pid]?.note }}</p>
              </div>
            </div>
          </div>
        </template>

        <button
          v-if="visibleCompletedSideQuests.length < filteredCompletedSideQuests.length"
          type="button"
          class="w-full rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] py-2.5 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
          @click="visibleCount.campfire += PAGE_SIZE"
        >
          查看更多（還有 {{ filteredCompletedSideQuests.length - visibleCompletedSideQuests.length }} 筆）
        </button>
      </section>
    </template>

    <!-- 分頁 3：微習慣互動卡（真心話／輕鬆大冒險，直接回覆與永久收錄） -->
    <template v-else-if="albumTab === 'cards'">
      <div v-if="interactionCards.length > 0" class="flex items-center gap-1.5 px-0.5">
        <button
          v-for="tab in cardFilterTabs"
          :key="tab.key"
          type="button"
          class="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors"
          :class="
            cardFilter === tab.key
              ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]'
              : 'bg-[var(--bg-card)] text-[var(--ink-secondary)] border border-[var(--border-warm)]'
          "
          @click="cardFilter = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>

      <div
        v-if="filteredInteractionCards.length === 0"
        class="rounded-3xl bg-[var(--bg-paper-soft)] p-7 text-center border border-dashed border-[var(--border-strong)] space-y-1.5"
      >
        <div class="text-sm font-black text-[var(--ink-primary)]">
          {{ interactionCards.length === 0 ? '還沒有真心話或大冒險紀錄' : '這個分類目前還沒有互動卡紀錄' }}
        </div>
        <p class="text-xs text-[var(--ink-secondary)] leading-relaxed">
          在「今日打卡」完成微習慣每項 +1 點，集滿 10 點就能換一張互動卡送給對方，對方的回覆與照片都會收錄在這裡！
        </p>
      </div>

      <div v-else class="space-y-3">
        <article
          v-for="card in visibleInteractionCards"
          :key="card.id"
          class="atlas-card rounded-2xl p-4 space-y-3 border-l-4"
          :style="{ borderLeftColor: card.type === 'truth' ? '#d96b43' : '#4f8a6e' }"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <img
                :src="travelers[card.fromId].avatarImage"
                :alt="travelers[card.fromId].name"
                decoding="async"
                class="h-6 w-6 shrink-0 rounded-full object-cover border border-[var(--border-strong)] transform-gpu [backface-visibility:hidden]"
              />
              <span class="text-xs font-black text-[var(--ink-primary)]">
                {{ travelers[card.fromId].name }} → {{ travelers[card.toId].name }}
              </span>
            </div>
            <span
              class="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
              :class="
                card.type === 'truth'
                  ? 'bg-[var(--terracotta-soft)] text-[var(--terracotta)]'
                  : 'bg-[var(--sage-soft)] text-[var(--sage)]'
              "
            >
              {{ card.type === 'truth' ? '真心話卡' : '輕鬆大冒險' }}
            </span>
          </div>

          <p class="text-sm font-bold leading-relaxed text-[var(--ink-primary)]">
            「{{ card.prompt }}」
          </p>

          <!-- 尚未回覆：我是接收者 → 直接打字／傳照片回覆 -->
          <div v-if="!card.replied && card.toId === activePlayerId" class="space-y-2.5 pt-1">
            <textarea
              v-model="pendingReplyMap[card.id]"
              rows="3"
              :placeholder="card.type === 'truth' ? '寫下你的真心話回覆...' : '寫下大冒險完成心得，或附上一張照片...'"
              class="w-full rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] p-3 text-xs text-[var(--ink-primary)] focus:outline-none focus:border-[var(--terracotta)]"
            />
            <div class="flex items-center justify-between gap-2">
              <label class="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3 py-1.5 text-[11px] font-bold text-[var(--ink-secondary)] cursor-pointer">
                <Camera class="h-3.5 w-3.5" />
                <span>{{ pendingPhotoMap[card.id] ? '已附照片（可更換）' : '附加照片' }}</span>
                <input type="file" accept="image/*" class="hidden" @change="onPickPendingPhoto(card.id, $event)" />
              </label>

              <button
                type="button"
                :disabled="!pendingReplyMap[card.id]?.trim() && !pendingPhotoMap[card.id]"
                class="btn-tactile rounded-xl px-4 py-2 text-xs font-black text-white cursor-pointer disabled:opacity-45"
                :class="card.type === 'truth' ? 'bg-[var(--terracotta)]' : 'bg-[var(--sage)]'"
                @click="submitInteractionReply(card.id)"
              >
                {{ card.type === 'truth' ? '送出真心話回覆' : '完成大冒險' }}
              </button>
            </div>
            <button
              v-if="pendingPhotoMap[card.id]"
              type="button"
              class="group relative block overflow-hidden rounded-xl border border-[var(--border-warm)] cursor-zoom-in"
              @click="openPhotoLightbox(pendingPhotoMap[card.id], '互動卡回覆預覽')"
            >
              <img
                :src="pendingPhotoMap[card.id]"
                alt="互動卡回覆預覽"
                class="max-h-40 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
              <span class="pointer-events-none absolute right-1.5 bottom-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                <Maximize2 class="h-2.5 w-2.5" />
                <span>看全圖</span>
              </span>
            </button>
          </div>

          <!-- 尚未回覆：我是出題者 → 等待對方 -->
          <div
            v-else-if="!card.replied"
            class="rounded-xl bg-[var(--bg-paper-soft)] border border-dashed border-[var(--border-strong)] px-3 py-2 text-xs text-[var(--ink-secondary)] flex items-center justify-between"
          >
            <span>等待 {{ travelers[card.toId].name }} 回覆中…</span>
            <span class="font-display text-[10px] text-[var(--ink-muted)]">出題 {{ card.createdAt }}</span>
          </div>

          <!-- 已回覆：永久收錄雙人互動回憶 -->
          <div v-else class="rounded-xl bg-[var(--bg-paper-soft)] p-3 border border-[var(--border-warm)] space-y-2">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <img
                  :src="travelers[card.toId].avatarImage"
                  :alt="travelers[card.toId].name"
                  decoding="async"
                  class="h-5 w-5 shrink-0 rounded-full object-cover transform-gpu [backface-visibility:hidden]"
                />
                <span class="text-xs font-bold" :style="{ color: travelers[card.toId].color }">
                  {{ travelers[card.toId].name }} 的回覆
                </span>
              </div>
              <span class="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--sage)]">
                <CheckCircle2 class="h-3 w-3" />
                <span>已完成</span>
              </span>
            </div>
            <p class="text-xs leading-relaxed text-[var(--ink-primary)] whitespace-pre-wrap">{{ card.replyText }}</p>
            <button
              v-if="card.replyPhotoUrl"
              type="button"
              class="group relative block overflow-hidden rounded-xl border border-[var(--border-warm)] cursor-zoom-in"
              @click="openPhotoLightbox(card.replyPhotoUrl, `${travelers[card.toId].name}：${card.replyText || ''}`)"
            >
              <img
                :src="card.replyPhotoUrl"
                alt="互動卡照片紀錄"
                loading="lazy"
                class="max-h-52 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
              <span class="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white">
                <Maximize2 class="h-3 w-3" />
                <span>看全圖</span>
              </span>
            </button>
            <div class="font-display text-[10px] text-[var(--ink-muted)] pt-1 border-t border-[var(--border-warm)]/60">
              出題 {{ card.createdAt }} · 回覆 {{ card.repliedAt || card.createdAt }}
            </div>
          </div>
        </article>

        <button
          v-if="visibleInteractionCards.length < filteredInteractionCards.length"
          type="button"
          class="w-full rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] py-2.5 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
          @click="visibleCount.cards += PAGE_SIZE"
        >
          查看更多（還有 {{ filteredInteractionCards.length - visibleInteractionCards.length }} 筆）
        </button>
      </div>
    </template>

    <!-- 分頁 4：雙人許願池（零門檻、隨時丟進想一起做的事或小願望） -->
    <template v-else>
      <section class="pb-4 border-b border-[var(--border-warm)] space-y-3">
        <div>
          <h3 class="text-sm font-black text-[var(--ink-primary)]">雙人許願池</h3>
          <p class="text-[11px] text-[var(--ink-secondary)] mt-0.5">
            看到想吃的店、想去的地方或想一起做的小事隨時丟進來；達成階段或假日有空時就能挑一個實現。
          </p>
        </div>

        <div class="space-y-2 rounded-2xl bg-[var(--bg-paper-soft)] p-3 border border-[var(--border-warm)]">
          <input
            v-model="newWishTitle"
            type="text"
            placeholder="寫下一個想實現的心願（例如：去海邊看夕陽、吃某間拉麵）"
            class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-3 py-2 text-xs text-[var(--ink-primary)]"
          />
          <input
            v-model="newWishNote"
            type="text"
            placeholder="補充備註或連結（選填）"
            class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-3 py-1.5 text-xs text-[var(--ink-secondary)]"
          />
          <div class="flex items-center justify-between gap-2 pt-0.5">
            <div class="inline-flex rounded-xl bg-[var(--bg-paper)] p-0.5 border border-[var(--border-warm)]">
              <button
                type="button"
                class="rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                :class="newWishScope === 'together' ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]' : 'text-[var(--ink-secondary)]'"
                @click="newWishScope = 'together'"
              >
                想一起做
              </button>
              <button
                type="button"
                class="rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                :class="newWishScope === 'personal' ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]' : 'text-[var(--ink-secondary)]'"
                @click="newWishScope = 'personal'"
              >
                個人心願
              </button>
            </div>
            <button
              type="button"
              :disabled="!newWishTitle.trim()"
              class="btn-tactile rounded-xl bg-[var(--sage)] px-4 py-1.5 text-xs font-bold text-white cursor-pointer disabled:opacity-45"
              @click="submitNewWish"
            >
              投入許願池
            </button>
          </div>
        </div>
      </section>

      <!-- 許願清單（未實現直接顯示，已圓夢折疊收納在下方） -->
      <div class="space-y-2.5">
        <div
          v-if="activeWishes.length === 0"
          class="rounded-2xl bg-[var(--bg-paper-soft)] border border-dashed border-[var(--border-strong)] px-4 py-6 text-center text-xs text-[var(--ink-secondary)]"
        >
          {{ fulfilledWishes.length > 0 ? '目前的心願都已圓夢！快丟進下一個想一起做的事吧' : '許願池目前空空的，丟進第一個想實現的小心願吧！' }}
        </div>

        <div
          v-for="wish in visibleActiveWishes"
          :key="wish.id"
          class="atlas-card rounded-2xl p-4 space-y-2 transition-opacity"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-start gap-2.5 min-w-0">
              <img
                :src="travelers[wish.authorId].avatarImage"
                :alt="travelers[wish.authorId].name"
                decoding="async"
                class="h-7 w-7 rounded-full object-cover shrink-0 mt-0.5 border border-[var(--border-strong)] transform-gpu [backface-visibility:hidden]"
              />
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span
                    class="text-xs font-black leading-snug"
                    :class="wish.fulfilled ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink-primary)]'"
                  >
                    {{ wish.title }}
                  </span>
                  <span class="rounded-md bg-[var(--bg-paper-soft)] px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--ink-secondary)]">
                    {{ wish.scope === 'together' ? '一起做' : '個人' }}
                  </span>
                </div>
                <p v-if="wish.note" class="text-[11px] text-[var(--ink-secondary)] mt-0.5">{{ wish.note }}</p>
              </div>
            </div>

            <button
              type="button"
              class="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold border cursor-pointer"
              :class="
                wish.fulfilled
                  ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                  : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-strong)]'
              "
              @click="toggleWishFulfilled(wish.id)"
            >
              {{ wish.fulfilled ? `已實現 · ${wish.fulfilledAt}` : '標記已實現' }}
            </button>
          </div>

          <div class="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-warm)] text-[11px]">
            <div class="flex items-center gap-2">
              <!-- 已實現的願望：不再顯示可點擊的回應按鈕或等待回應 -->
              <template v-if="wish.fulfilled">
                <span class="inline-flex items-center gap-1 rounded-full bg-[var(--sage-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--sage)]">
                  <CheckCircle2 class="h-3 w-3" />
                  <span>{{ wish.resonatedBy.length >= 2 ? '雙人共鳴 · 已圓夢' : '心願已圓夢' }}</span>
                </span>
              </template>

              <!-- 自己發出的願望：顯示狀態（不給自己按「我也想」） -->
              <template v-else-if="wish.authorId === activePlayerId">
                <span
                  v-if="wish.resonatedBy.length >= 2"
                  class="inline-flex items-center gap-1 rounded-full bg-[var(--terracotta-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--terracotta)]"
                >
                  <Heart class="h-3 w-3 fill-current" />
                  <span>{{ wish.scope === 'together' ? `${partner.name} 也想去` : `${partner.name} 幫你加油` }}</span>
                </span>
                <span
                  v-else
                  class="inline-flex items-center gap-1 rounded-full bg-[var(--bg-paper-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)]"
                >
                  <Clock class="h-3 w-3" />
                  <span>等待 {{ partner.name }} 回應</span>
                </span>
              </template>

              <!-- 對方發出的願望：醒目可點擊的回應按鈕 -->
              <template v-else>
                <button
                  type="button"
                  class="btn-tactile inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold cursor-pointer transition-colors"
                  :class="
                    wish.resonatedBy.includes(activePlayerId)
                      ? 'bg-[var(--terracotta-soft)] text-[var(--terracotta)] border border-[var(--terracotta)]/40'
                      : 'bg-[var(--terracotta)] text-white'
                  "
                  @click="toggleWishResonate(wish.id)"
                >
                  <Heart class="h-3.5 w-3.5" :class="wish.resonatedBy.includes(activePlayerId) ? 'fill-current' : ''" />
                  <span>
                    {{
                      wish.resonatedBy.includes(activePlayerId)
                        ? (wish.scope === 'together' ? '已回應：我也想去' : '已回應：幫你加油')
                        : (wish.scope === 'together' ? '我也想去！' : '幫你加油！')
                    }}
                  </span>
                </button>
              </template>

              <span class="text-[10px] text-[var(--ink-muted)]">許願 {{ wish.createdAt }}</span>
            </div>

            <button
              v-if="wish.authorId === activePlayerId"
              type="button"
              class="text-[10px] text-[var(--ink-muted)] hover:text-[var(--terracotta)] cursor-pointer"
              @click="removeWish(wish.id)"
            >
              移除
            </button>
          </div>
        </div>

        <button
          v-if="visibleActiveWishes.length < activeWishes.length"
          type="button"
          class="w-full rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] py-2.5 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
          @click="visibleCount.wishes += PAGE_SIZE"
        >
          查看更多心願（還有 {{ activeWishes.length - visibleActiveWishes.length }} 筆）
        </button>
      </div>

      <!-- 已圓夢的心願折疊區 -->
      <section v-if="fulfilledWishes.length > 0" class="pt-2 space-y-2.5">
        <button
          type="button"
          class="w-full flex items-center justify-between rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-4 py-3 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
          @click="showFulfilledWishes = !showFulfilledWishes"
        >
          <span class="inline-flex items-center gap-1.5">
            <CheckCircle2 class="h-3.5 w-3.5 text-[var(--sage)]" />
            <span>已圓夢的心願（{{ fulfilledWishes.length }}）</span>
          </span>
          <ChevronDown
            class="h-4 w-4 transition-transform duration-200"
            :class="showFulfilledWishes ? 'rotate-180' : ''"
          />
        </button>

        <div v-if="showFulfilledWishes" class="space-y-2.5">
          <div
            v-for="wish in visibleFulfilledWishes"
            :key="wish.id"
            class="atlas-card rounded-2xl p-4 space-y-2 opacity-75"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-start gap-2.5 min-w-0">
                <img
                  :src="travelers[wish.authorId].avatarImage"
                  :alt="travelers[wish.authorId].name"
                  decoding="async"
                  class="h-7 w-7 rounded-full object-cover shrink-0 mt-0.5 border border-[var(--border-strong)] transform-gpu [backface-visibility:hidden]"
                />
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="text-xs font-black leading-snug line-through text-[var(--ink-muted)]">
                      {{ wish.title }}
                    </span>
                    <span class="rounded-md bg-[var(--bg-paper-soft)] px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--ink-secondary)]">
                      {{ wish.scope === 'together' ? '一起做' : '個人' }}
                    </span>
                  </div>
                  <p v-if="wish.note" class="text-[11px] text-[var(--ink-secondary)] mt-0.5">{{ wish.note }}</p>
                </div>
              </div>

              <button
                type="button"
                class="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold border cursor-pointer bg-[var(--sage)] text-white border-[var(--sage)]"
                @click="toggleWishFulfilled(wish.id)"
              >
                已實現 · {{ wish.fulfilledAt }}
              </button>
            </div>

            <div class="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-warm)] text-[11px]">
              <div class="flex items-center gap-2">
                <span class="inline-flex items-center gap-1 rounded-full bg-[var(--sage-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--sage)]">
                  <CheckCircle2 class="h-3 w-3" />
                  <span>{{ wish.resonatedBy.length >= 2 ? '雙人共鳴 · 已圓夢' : '心願已圓夢' }}</span>
                </span>
                <span class="text-[10px] text-[var(--ink-muted)]">許願 {{ wish.createdAt }}</span>
              </div>

              <button
                v-if="wish.authorId === activePlayerId"
                type="button"
                class="text-[10px] text-[var(--ink-muted)] hover:text-[var(--terracotta)] cursor-pointer"
                @click="removeWish(wish.id)"
              >
                移除
              </button>
            </div>
          </div>

          <button
            v-if="visibleFulfilledWishes.length < fulfilledWishes.length"
            type="button"
            class="w-full rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] py-2.5 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
            @click="visibleCount.fulfilledWishes += PAGE_SIZE"
          >
            查看更多已圓夢心願（還有 {{ fulfilledWishes.length - visibleFulfilledWishes.length }} 筆）
          </button>
        </div>
      </section>
    </template>

    <PhotoLightboxModal
      :src="lightboxPhoto?.src || null"
      :caption="lightboxPhoto?.caption"
      alt="紀念冊照片"
      @close="lightboxPhoto = null"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { Bell, Camera, Check, CheckCircle2, ChevronDown, Clock, Flame, Heart, Mail, Maximize2, PenLine, Sparkles, Ticket } from 'lucide-vue-next'
import PhotoLightboxModal from '~/components/PhotoLightboxModal.vue'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { getThemeStation } from '~/config/mapThemes'
import {
  formatPostcardLocationLabel,
  parsePostcardStampDate
} from '~/utils/postcardPostmark'
import { compressImageToWebP } from '~/utils/imageCompress'
import {
  buildMonthOptions,
  extractYearMonth,
  mergeCompletedSideQuests,
  sortInteractionCards
} from '~/utils/albumList'

const props = withDefaults(
  defineProps<{
    initialTab?: 'postcards' | 'campfire' | 'cards' | 'wishes'
    initialPostcardFilter?: 'all' | 'inbox' | 'sent' | 'coupons'
  }>(),
  {
    initialTab: 'postcards',
    initialPostcardFilter: 'all'
  }
)

defineEmits<{ (e: 'openCompose'): void }>()

const {
  activePlayerId,
  mapStyle,
  partner,
  travelers,
  regularPostcards,
  interactionCards,
  pendingQuestions,
  completedQuestions,
  pendingChallenges,
  completedChallenges,
  wishPool,
  postcardAlertCount,
  pendingCouponAlertCount,
  waitingForMeSideQuestCount,
  pendingInteractionCardCount,
  pendingWishResponseCount,
  markPostcardRead,
  markAllRegularPostcardsRead,
  markPendingCouponAlertsSeen,
  requestCouponRedeem,
  fulfillCouponRedeem,
  verifyCouponRedeem,
  replyInteractionCard,
  answerDailyQuestion,
  submitDailyChallenge,
  addWishToPool,
  toggleWishResonate,
  toggleWishFulfilled,
  removeWish,
  showToast
} = useWishcraftStore()

const albumTab = ref<'postcards' | 'campfire' | 'cards' | 'wishes'>(props.initialTab)
watch(
  () => props.initialTab,
  next => {
    if (next) albumTab.value = next
  }
)
// 停留在明信片頁時先保留「未讀」標籤方便辨認新訊息；切換頁籤或關閉紀念冊時自動標記已讀
watch(albumTab, (_next, prev) => {
  if (prev === 'postcards') {
    markAllRegularPostcardsRead()
    if (filter.value === 'coupons') markPendingCouponAlertsSeen()
  }
})
onBeforeUnmount(() => {
  if (albumTab.value === 'postcards') {
    markAllRegularPostcardsRead()
    if (filter.value === 'coupons') markPendingCouponAlertsSeen()
  }
})
const PAGE_SIZE = 10
const visibleCount = reactive({
  postcards: PAGE_SIZE,
  campfire: PAGE_SIZE,
  cards: PAGE_SIZE,
  wishes: PAGE_SIZE,
  fulfilledWishes: PAGE_SIZE
})

const newWishTitle = ref('')
const newWishNote = ref('')
const newWishScope = ref<'together' | 'personal'>('together')
const showFulfilledWishes = ref(false)

const activeWishes = computed(() => wishPool.value.filter(w => !w.fulfilled))
const fulfilledWishes = computed(() => wishPool.value.filter(w => w.fulfilled))
const visibleActiveWishes = computed(() => activeWishes.value.slice(0, visibleCount.wishes))
const visibleFulfilledWishes = computed(() => fulfilledWishes.value.slice(0, visibleCount.fulfilledWishes))

function submitNewWish() {
  if (!newWishTitle.value.trim()) return
  addWishToPool({
    title: newWishTitle.value,
    note: newWishNote.value,
    scope: newWishScope.value
  })
  newWishTitle.value = ''
  newWishNote.value = ''
}
const filter = ref<'all' | 'inbox' | 'sent' | 'coupons'>(props.initialPostcardFilter)
watch(
  () => props.initialPostcardFilter,
  next => {
    if (next) filter.value = next
  }
)
const postcardMonth = ref<string>('all')
watch(filter, (_next, prev) => {
  visibleCount.postcards = PAGE_SIZE
  if (prev === 'coupons') {
    markPendingCouponAlertsSeen()
  }
})
watch(postcardMonth, () => {
  visibleCount.postcards = PAGE_SIZE
})
const filterTabs = [
  { key: 'all' as const, label: '全部' },
  { key: 'inbox' as const, label: '我收到的' },
  { key: 'sent' as const, label: '我寄出的' },
  { key: 'coupons' as const, label: '小券' }
]

const postcardMonthOptions = computed(() =>
  buildMonthOptions(regularPostcards.value.map(p => p.createdAt))
)
watch(postcardMonthOptions, options => {
  if (postcardMonth.value !== 'all' && !options.some(o => o.key === postcardMonth.value)) {
    postcardMonth.value = 'all'
  }
})

const campfireFilter = ref<'all' | 'question' | 'challenge'>('all')
const campfireFilterTabs = [
  { key: 'all' as const, label: '全部' },
  { key: 'question' as const, label: '問答' },
  { key: 'challenge' as const, label: '挑戰' }
]
watch(campfireFilter, () => {
  visibleCount.campfire = PAGE_SIZE
})
const completedSideQuests = computed(() =>
  mergeCompletedSideQuests(completedQuestions.value, completedChallenges.value)
)
const filteredCompletedSideQuests = computed(() => {
  if (campfireFilter.value === 'all') return completedSideQuests.value
  return completedSideQuests.value.filter(entry => entry.kind === campfireFilter.value)
})
const visibleCompletedSideQuests = computed(() =>
  filteredCompletedSideQuests.value.slice(0, visibleCount.campfire)
)

const cardFilter = ref<'all' | 'truth' | 'dare'>('all')
const cardFilterTabs = [
  { key: 'all' as const, label: '全部' },
  { key: 'truth' as const, label: '真心話' },
  { key: 'dare' as const, label: '大冒險' }
]
watch(cardFilter, () => {
  visibleCount.cards = PAGE_SIZE
})
const filteredInteractionCards = computed(() => {
  const sorted = sortInteractionCards(interactionCards.value, activePlayerId.value)
  if (cardFilter.value === 'all') return sorted
  return sorted.filter(c => c.type === cardFilter.value)
})
const visibleInteractionCards = computed(() =>
  filteredInteractionCards.value.slice(0, visibleCount.cards)
)

const pendingReplyMap = reactive<Record<string, string>>({})
const pendingPhotoMap = reactive<Record<string, string>>({})
const lightboxPhoto = ref<{ src: string; caption?: string } | null>(null)

function openPhotoLightbox(src: string, caption?: string) {
  lightboxPhoto.value = { src, caption }
}

const filteredPostcards = computed(() => {
  let list = regularPostcards.value
  if (postcardMonth.value !== 'all') {
    list = list.filter(p => extractYearMonth(p.createdAt) === postcardMonth.value)
  }
  if (filter.value === 'inbox') return list.filter(p => p.toId === activePlayerId.value)
  if (filter.value === 'sent') return list.filter(p => p.fromId === activePlayerId.value)
  if (filter.value === 'coupons') {
    const withCoupons = list.filter(p => Boolean(p.couponTitle))
    const rank = (p: (typeof withCoupons)[number]) => {
      if (p.fromId === activePlayerId.value && p.couponStatus === 'requested') return 0
      if (p.toId === activePlayerId.value && p.couponStatus === 'fulfilled') return 1
      if (p.couponStatus !== 'verified') return 2
      return 3
    }
    return [...withCoupons].sort((a, b) => rank(a) - rank(b))
  }
  return list
})
const visiblePostcards = computed(() =>
  filteredPostcards.value.slice(0, visibleCount.postcards)
)

function getStationBorderColor(stationIndex: number) {
  return getThemeStation(mapStyle.value, stationIndex).borderAccent || '#d96b43'
}

function getStationLandmark(stationIndex: number) {
  return getThemeStation(mapStyle.value, stationIndex).name
}

function submitPendingQuestion(id: string) {
  const txt = pendingReplyMap[id]
  if (!txt?.trim()) return
  answerDailyQuestion(id, txt)
  pendingReplyMap[id] = ''
}

async function onPickPendingPhoto(id: string, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    pendingPhotoMap[id] = await compressImageToWebP(file)
  } catch (err) {
    const msg = err instanceof Error ? err.message : '照片讀取失敗'
    showToast(`${msg}，請改選 JPG / PNG / WebP 格式照片`)
  } finally {
    input.value = ''
  }
}

function submitPendingChallenge(id: string) {
  const txt = pendingReplyMap[id] || ''
  const photo = pendingPhotoMap[id]
  if (!txt.trim() && !photo) return
  submitDailyChallenge(id, txt, photo)
  pendingReplyMap[id] = ''
  pendingPhotoMap[id] = ''
}

function submitInteractionReply(id: string) {
  const txt = pendingReplyMap[id] || ''
  const photo = pendingPhotoMap[id]
  if (!txt.trim() && !photo) return
  replyInteractionCard(id, txt, photo)
  pendingReplyMap[id] = ''
  pendingPhotoMap[id] = ''
}
</script>
