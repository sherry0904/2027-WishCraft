<template>
  <div class="space-y-5 pb-4">
    <!-- 紀念冊頂部三頁籤（無嵌套外框） -->
    <div class="space-y-3 pb-4 border-b border-[var(--border-warm)]">
      <div class="flex items-center justify-between gap-2">
        <p class="text-xs text-[var(--ink-secondary)]">收錄明信片、支線回憶與雙人許願</p>
        <button
          type="button"
          class="btn-tactile shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[var(--terracotta)] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
          @click="$emit('openCompose')"
        >
          <PenLine class="h-3.5 w-3.5" />
          <span>寫明信片</span>
        </button>
      </div>

      <div class="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          class="inline-flex items-center justify-center gap-1 rounded-2xl py-2.5 text-xs font-bold border cursor-pointer transition-colors"
          :class="
            albumTab === 'postcards'
              ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
              : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
          "
          @click="albumTab = 'postcards'"
        >
          <Mail class="h-3.5 w-3.5" />
          <span>明信片</span>
          <span
            v-if="postcardAlertCount > 0"
            class="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--terracotta)] px-1 text-[9px] text-white"
          >
            {{ postcardAlertCount }}
          </span>
        </button>
        <button
          type="button"
          class="inline-flex items-center justify-center gap-1 rounded-2xl py-2.5 text-xs font-bold border cursor-pointer transition-colors"
          :class="
            albumTab === 'campfire'
              ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
              : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
          "
          @click="albumTab = 'campfire'"
        >
          <Flame class="h-3.5 w-3.5" />
          <span>支線冊</span>
          <span
            v-if="waitingForMeSideQuestCount > 0"
            class="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--terracotta)] px-1 text-[9px] text-white"
          >
            {{ waitingForMeSideQuestCount }}
          </span>
        </button>
        <button
          type="button"
          class="inline-flex items-center justify-center gap-1 rounded-2xl py-2.5 text-xs font-bold border cursor-pointer transition-colors"
          :class="
            albumTab === 'wishes'
              ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
              : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] border-[var(--border-warm)]'
          "
          @click="albumTab = 'wishes'"
        >
          <Sparkles class="h-3.5 w-3.5" />
          <span>許願池</span>
          <span
            v-if="pendingWishResponseCount > 0"
            class="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--terracotta)] px-1 text-[9px] text-white"
          >
            {{ pendingWishResponseCount }}
          </span>
        </button>
      </div>
    </div>

    <!-- 分頁 1：明信片與核銷券 -->
    <template v-if="albumTab === 'postcards'">
      <div class="flex items-center gap-2 px-1">
        <button
          v-for="tab in filterTabs"
          :key="tab.key"
          type="button"
          class="rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-colors"
          :class="
            filter === tab.key
              ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]'
              : 'bg-[var(--bg-card)] text-[var(--ink-secondary)] border border-[var(--border-warm)]'
          "
          @click="filter = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>

      <div v-if="filteredPostcards.length === 0" class="atlas-card rounded-3xl p-8 text-center">
        <div class="text-sm font-bold text-[var(--ink-primary)]">信箱目前沒有明信片</div>
        <p class="text-xs text-[var(--ink-secondary)] mt-1">
          在不同站點寄出的明信片，會自動蓋上該站專屬郵戳與邊框色。
        </p>
      </div>

      <div v-else class="space-y-4">
        <article
          v-for="card in filteredPostcards"
          :key="card.id"
          class="postcard-frame rounded-3xl p-5 transition-all overflow-hidden"
          :style="{ borderTopWidth: '5px', borderTopColor: getStationBorderColor(card.stationIndex) }"
          @click="card.toId === activePlayerId && !card.read && markPostcardRead(card.id)"
        >
          <div class="flex items-start justify-between gap-3 pb-3 border-b border-dashed border-[var(--border-strong)]">
            <div class="flex items-center gap-2.5">
              <img
                :src="travelers[card.fromId].avatarImage"
                :alt="travelers[card.fromId].name"
                class="h-10 w-10 rounded-full object-cover border border-[var(--border-strong)]"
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
                </div>
                <div class="text-[11px] font-bold mt-0.5" :style="{ color: getStationBorderColor(card.stationIndex) }">
                  {{ card.postmarkLabel || card.stationName }} · 寄出 {{ card.createdAt }}
                </div>
              </div>
            </div>

            <div class="stamp-perforated flex h-11 w-11 flex-col items-center justify-center rounded-lg shrink-0 text-[var(--ink-secondary)]">
              <span class="font-display text-xs font-bold">0{{ card.stationIndex }}</span>
              <span class="text-[8px] font-display text-[var(--ink-muted)]">2027</span>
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
            <input
              v-model="pendingReplyMap[c.id]"
              type="text"
              placeholder="輸入挑戰心得..."
              class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
            <div class="flex items-center justify-between gap-2">
              <label class="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] px-3 py-1.5 text-[11px] font-bold text-[var(--ink-secondary)] cursor-pointer">
                <Camera class="h-3.5 w-3.5" />
                <span>附加照片</span>
                <input type="file" accept="image/*" class="hidden" @change="onPickPendingPhoto(c.id, $event)" />
              </label>
              <button
                type="button"
                class="btn-tactile rounded-xl bg-[var(--sage)] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                @click="submitPendingChallenge(c.id)"
              >
                完成挑戰
              </button>
            </div>
          </div>

          <div v-else class="text-xs text-[var(--ink-secondary)]">
            你已完成：「{{ c.submissions[activePlayerId]?.note }}」，等待 {{ partner.name }} 接力完成。
          </div>
        </div>
      </section>

      <section class="space-y-3">
        <h3 class="text-sm font-black text-[var(--ink-primary)]">雙方已完成的問答與挑戰</h3>

        <div
          v-if="completedQuestions.length === 0 && completedChallenges.length === 0"
          class="text-xs text-[var(--ink-secondary)] text-center py-4"
        >
          目前尚未有雙方完成的紀錄（未參與的題目會自動略過）。
        </div>

        <div
          v-for="q in completedQuestions"
          :key="q.id"
          class="rounded-2xl bg-[var(--bg-paper-soft)] p-4 border border-[var(--border-warm)] space-y-2"
        >
          <div class="flex items-center justify-between text-[11px] text-[var(--ink-muted)] font-medium">
            <span>雙人問答</span>
            <span>出題 {{ q.date }}</span>
          </div>
          <div class="text-xs font-bold text-[var(--ink-primary)]">「{{ q.prompt }}」</div>
          <div class="space-y-1.5 pt-1">
            <div class="rounded-xl bg-[var(--bg-paper)] p-2.5 text-xs space-y-1">
              <div class="flex items-center justify-between">
                <span class="font-bold" :style="{ color: travelers.A.color }">{{ travelers.A.name }}</span>
                <span v-if="q.answeredAt?.A" class="text-[10px] text-[var(--ink-muted)]">回覆 {{ q.answeredAt.A }}</span>
              </div>
              <div class="text-[var(--ink-primary)]">{{ q.answers.A }}</div>
            </div>
            <div class="rounded-xl bg-[var(--bg-paper)] p-2.5 text-xs space-y-1">
              <div class="flex items-center justify-between">
                <span class="font-bold" :style="{ color: travelers.B.color }">{{ travelers.B.name }}</span>
                <span v-if="q.answeredAt?.B" class="text-[10px] text-[var(--ink-muted)]">回覆 {{ q.answeredAt.B }}</span>
              </div>
              <div class="text-[var(--ink-primary)]">{{ q.answers.B }}</div>
            </div>
          </div>
        </div>

        <div
          v-for="c in completedChallenges"
          :key="c.id"
          class="rounded-2xl bg-[var(--bg-paper-soft)] p-4 border border-[var(--border-warm)] space-y-2.5"
        >
          <div class="flex items-center justify-between text-[11px] text-[var(--ink-muted)] font-medium">
            <span>雙人小挑戰</span>
            <span>出題 {{ c.date }}</span>
          </div>
          <div class="text-xs font-bold text-[var(--ink-primary)]">「{{ c.prompt }}」</div>
          <div class="grid grid-cols-2 gap-2">
            <div v-for="pid in (['A', 'B'] as const)" :key="pid" class="rounded-xl bg-[var(--bg-paper)] p-2.5 space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold" :style="{ color: travelers[pid].color }">{{ travelers[pid].name }}</span>
                <span v-if="c.submissions[pid]?.doneAt" class="text-[9.5px] text-[var(--ink-muted)]">完成 {{ c.submissions[pid]?.doneAt }}</span>
              </div>
              <img
                v-if="c.submissions[pid]?.photoDataUrl"
                :src="c.submissions[pid]?.photoDataUrl"
                alt="挑戰紀念照"
                class="w-full h-28 rounded-lg object-cover"
              />
              <p class="text-[11px] text-[var(--ink-primary)]">{{ c.submissions[pid]?.note }}</p>
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- 分頁 3：雙人許願池（零門檻、隨時丟進想一起做的事或小願望） -->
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

      <!-- 許願清單（未實現置頂，已實現收錄在下方） -->
      <div class="space-y-2.5">
        <div
          v-for="wish in sortedWishPool"
          :key="wish.id"
          class="atlas-card rounded-2xl p-4 space-y-2 transition-opacity"
          :class="wish.fulfilled ? 'opacity-70' : ''"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-start gap-2.5 min-w-0">
              <img
                :src="travelers[wish.authorId].avatarImage"
                :alt="travelers[wish.authorId].name"
                class="h-7 w-7 rounded-full object-cover shrink-0 mt-0.5 border border-[var(--border-strong)]"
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
              <!-- 自己發出的願望：顯示狀態（不給自己按「我也想」） -->
              <template v-if="wish.authorId === activePlayerId">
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
              type="button"
              class="text-[10px] text-[var(--ink-muted)] hover:text-[var(--terracotta)] cursor-pointer"
              @click="removeWish(wish.id)"
            >
              移除
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { Bell, Camera, Check, CheckCircle2, Clock, Flame, Heart, Mail, PenLine, Sparkles, Ticket } from 'lucide-vue-next'
import { BIOME_STATIONS, useWishcraftStore } from '~/composables/useWishcraftStore'
import { compressImageToWebP } from '~/utils/imageCompress'

defineEmits<{ (e: 'openCompose'): void }>()

const {
  activePlayerId,
  partner,
  travelers,
  postcards,
  pendingQuestions,
  completedQuestions,
  pendingChallenges,
  completedChallenges,
  wishPool,
  postcardAlertCount,
  waitingForMeSideQuestCount,
  pendingWishResponseCount,
  markPostcardRead,
  requestCouponRedeem,
  fulfillCouponRedeem,
  verifyCouponRedeem,
  answerDailyQuestion,
  submitDailyChallenge,
  addWishToPool,
  toggleWishResonate,
  toggleWishFulfilled,
  removeWish
} = useWishcraftStore()

const albumTab = ref<'postcards' | 'campfire' | 'wishes'>('postcards')
const newWishTitle = ref('')
const newWishNote = ref('')
const newWishScope = ref<'together' | 'personal'>('together')

const sortedWishPool = computed(() =>
  [...wishPool.value].sort((a, b) => Number(a.fulfilled) - Number(b.fulfilled))
)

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
const filter = ref<'all' | 'inbox' | 'sent'>('all')
const filterTabs = [
  { key: 'all' as const, label: '全部' },
  { key: 'inbox' as const, label: '我收到的' },
  { key: 'sent' as const, label: '我寄出的' }
]

const pendingReplyMap = reactive<Record<string, string>>({})
const pendingPhotoMap = reactive<Record<string, string>>({})

const filteredPostcards = computed(() => {
  if (filter.value === 'inbox') return postcards.value.filter(p => p.toId === activePlayerId.value)
  if (filter.value === 'sent') return postcards.value.filter(p => p.fromId === activePlayerId.value)
  return postcards.value
})

function getStationBorderColor(stationIndex: number) {
  return BIOME_STATIONS[stationIndex]?.borderAccent || '#d96b43'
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
  } catch {
    // ignore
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
</script>
