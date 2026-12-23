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

      <!-- 有待處理小券時於頂部顯示輕量提醒條，不打亂下方明信片由新到舊的時間順序 -->
      <div v-if="pendingCouponCards.length > 0" class="space-y-2">
        <div
          v-for="couponCard in pendingCouponCards"
          :key="`pending-coupon-${couponCard.id}`"
          class="rounded-2xl border border-[var(--amber)]/50 bg-[var(--amber-soft)] px-3.5 py-2.5 flex items-center justify-between gap-2.5"
        >
          <div class="flex items-start gap-2 min-w-0">
            <Ticket class="h-4 w-4 text-[var(--amber)] shrink-0 mt-0.5" />
            <div class="min-w-0">
              <div class="text-[11px] font-black text-[var(--ink-primary)] truncate">
                {{
                  couponCard.couponStatus === 'requested'
                    ? `${travelers[couponCard.toId].name} 正在召喚兌現：${couponCard.couponTitle}`
                    : `${travelers[couponCard.fromId].name} 已兌現：${couponCard.couponTitle}`
                }}
              </div>
              <div class="text-[10px] text-[var(--ink-secondary)] mt-0.5">
                {{ couponCard.couponStatus === 'requested' ? '完成後按下即可通知對方驗收' : '點右側按鈕蓋上已實現紀念章' }}
              </div>
            </div>
          </div>
          <button
            v-if="couponCard.couponStatus === 'requested'"
            type="button"
            class="btn-tactile shrink-0 whitespace-nowrap rounded-xl bg-[var(--sage)] px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
            @click="fulfillCouponRedeem(couponCard.id)"
          >
            我已兌現
          </button>
          <button
            v-else
            type="button"
            class="btn-tactile shrink-0 whitespace-nowrap rounded-xl bg-[var(--sage)] px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
            @click="verifyCouponRedeem(couponCard.id)"
          >
            驗收蓋章
          </button>
        </div>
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
                  <span>{{ card.postmarkLabel || card.stationName }}</span>
                  <span class="whitespace-nowrap">· 寄出 {{ card.createdAt }}</span>
                </div>
              </div>
            </div>

            <div class="stamp-perforated flex h-11 min-w-11 px-1.5 flex-col items-center justify-center rounded-lg shrink-0 text-[var(--ink-secondary)]">
              <span class="text-[10px] font-black leading-tight whitespace-nowrap">
                {{ card.stationIndex === 0 ? '起點' : `第 ${card.stationIndex} 站` }}
              </span>
              <span class="text-[8.5px] font-display text-[var(--ink-muted)] mt-0.5">
                {{ (card.createdAt || '').slice(0, 4) || new Date().getFullYear() }}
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

    <!-- 分頁 3：微習慣互動卡（真心話／輕鬆大冒險，直接回覆與永久收錄） -->
    <template v-else-if="albumTab === 'cards'">
      <div
        v-if="interactionCards.length === 0"
        class="rounded-3xl bg-[var(--bg-paper-soft)] p-7 text-center border border-dashed border-[var(--border-strong)] space-y-1.5"
      >
        <div class="text-sm font-black text-[var(--ink-primary)]">還沒有真心話或大冒險紀錄</div>
        <p class="text-xs text-[var(--ink-secondary)] leading-relaxed">
          在「今日打卡」完成微習慣每項 +1 點，集滿 10 點就能換一張互動卡送給對方，對方的回覆與照片都會收錄在這裡！
        </p>
      </div>

      <div v-else class="space-y-3">
        <article
          v-for="card in interactionCards"
          :key="card.id"
          class="atlas-card rounded-2xl p-4 space-y-3 border-l-4"
          :style="{ borderLeftColor: card.type === 'truth' ? '#d96b43' : '#4f8a6e' }"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <img
                :src="travelers[card.fromId].avatarImage"
                :alt="travelers[card.fromId].name"
                class="h-6 w-6 rounded-full object-cover border border-[var(--border-strong)]"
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
            <img
              v-if="pendingPhotoMap[card.id]"
              :src="pendingPhotoMap[card.id]"
              alt="互動卡回覆預覽"
              class="max-h-40 rounded-xl object-cover border border-[var(--border-warm)]"
            />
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
                  class="h-5 w-5 rounded-full object-cover"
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
            <img
              v-if="card.replyPhotoUrl"
              :src="card.replyPhotoUrl"
              alt="互動卡照片紀錄"
              class="max-h-52 rounded-xl object-cover border border-[var(--border-warm)]"
            />
            <div class="font-display text-[10px] text-[var(--ink-muted)] pt-1 border-t border-[var(--border-warm)]/60">
              出題 {{ card.createdAt }} · 回覆 {{ card.repliedAt || card.createdAt }}
            </div>
          </div>
        </article>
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
              v-if="wish.authorId === activePlayerId"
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
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { Bell, Camera, Check, CheckCircle2, Clock, Flame, Heart, Mail, PenLine, Sparkles, Ticket } from 'lucide-vue-next'
import { BIOME_STATIONS, useWishcraftStore } from '~/composables/useWishcraftStore'
import { compressImageToWebP } from '~/utils/imageCompress'

defineEmits<{ (e: 'openCompose'): void }>()

const {
  activePlayerId,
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
  waitingForMeSideQuestCount,
  pendingInteractionCardCount,
  pendingWishResponseCount,
  markPostcardRead,
  markAllRegularPostcardsRead,
  requestCouponRedeem,
  fulfillCouponRedeem,
  verifyCouponRedeem,
  replyInteractionCard,
  answerDailyQuestion,
  submitDailyChallenge,
  addWishToPool,
  toggleWishResonate,
  toggleWishFulfilled,
  removeWish
} = useWishcraftStore()

const albumTab = ref<'postcards' | 'campfire' | 'cards' | 'wishes'>('postcards')
// 停留在明信片頁時先保留「未讀」標籤方便辨認新訊息；切換頁籤或關閉紀念冊時自動標記已讀
watch(albumTab, (_next, prev) => {
  if (prev === 'postcards') {
    markAllRegularPostcardsRead()
  }
})
onBeforeUnmount(() => {
  if (albumTab.value === 'postcards') {
    markAllRegularPostcardsRead()
  }
})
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

const pendingCouponCards = computed(() =>
  regularPostcards.value.filter(
    p =>
      Boolean(p.couponTitle) &&
      ((p.fromId === activePlayerId.value && p.couponStatus === 'requested') ||
        (p.toId === activePlayerId.value && p.couponStatus === 'fulfilled'))
  )
)

const filteredPostcards = computed(() => {
  if (filter.value === 'inbox') return regularPostcards.value.filter(p => p.toId === activePlayerId.value)
  if (filter.value === 'sent') return regularPostcards.value.filter(p => p.fromId === activePlayerId.value)
  return regularPostcards.value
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

function submitInteractionReply(id: string) {
  const txt = pendingReplyMap[id] || ''
  const photo = pendingPhotoMap[id]
  if (!txt.trim() && !photo) return
  replyInteractionCard(id, txt, photo)
  pendingReplyMap[id] = ''
  pendingPhotoMap[id] = ''
}
</script>
