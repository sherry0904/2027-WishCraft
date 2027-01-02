<template>
  <Teleport to="body">
    <div
      v-if="visibleCards.length > 0"
      class="pointer-events-none fixed inset-x-0 bottom-[88px] z-45 flex flex-col-reverse items-center gap-2 px-4"
    >
      <div
        v-for="entry in visibleCards"
        :key="entry.gift.key"
        :ref="el => setCardRef(entry.gift.key, el as HTMLElement | null)"
        role="button"
        tabindex="0"
        class="pointer-events-auto relative flex w-full max-w-[340px] items-center gap-2.5 rounded-2xl bg-[var(--bg-paper)]/96 backdrop-blur-md border border-[var(--border-strong)] shadow-[0_12px_28px_rgba(24,27,36,0.28)] px-3 py-2.5 text-left cursor-pointer select-none will-change-transform"
        :style="getCardMotionStyle(entry)"
        @click="handleOpenGift(entry.gift)"
        @keydown.enter.prevent="handleOpenGift(entry.gift)"
      >
        <!-- 左側主題色條 -->
        <span
          class="pointer-events-none absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full"
          :class="accentBarClass(entry.gift.accent)"
        />

        <!-- 輕巧類型圖示 -->
        <div
          class="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
          :class="accentIconBoxClass(entry.gift.accent)"
        >
          <Mail v-if="entry.gift.kind === 'postcard'" class="h-4 w-4" :stroke-width="2" />
          <Ticket v-else-if="entry.gift.kind === 'coupon' || entry.gift.kind === 'card'" class="h-4 w-4" :stroke-width="2" />
          <Flame v-else-if="entry.gift.kind === 'sidequest'" class="h-4 w-4" :stroke-width="2" />
          <Sparkles v-else class="h-4 w-4" :stroke-width="2" />
        </div>

        <!-- 精簡雙行內容 -->
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <span
              class="shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-black leading-none"
              :class="accentPillClass(entry.gift.accent)"
            >
              {{ entry.gift.badge }}
            </span>
            <span class="truncate text-xs font-black text-[var(--ink-primary)]">
              {{ entry.gift.title }}
            </span>
          </div>
          <p
            v-if="entry.gift.preview"
            class="mt-0.5 truncate text-[11px] text-[var(--ink-secondary)]"
          >
            {{ entry.gift.preview }}
          </p>
        </div>

        <!-- 右側快速查看與單則收起 -->
        <div class="flex shrink-0 items-center gap-1">
          <ChevronRight class="h-4 w-4 text-[var(--sage)]" />
          <button
            type="button"
            class="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-paper-soft)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
            aria-label="先收進紀念冊"
            @click.stop="tuckSingleCard(entry.gift.key)"
          >
            <X class="h-3 w-3" />
          </button>
        </div>
      </div>

      <!-- 超過 3 則時的超精簡提示膠囊 -->
      <button
        v-if="overflowCount > 0 && showOverflowPill"
        type="button"
        class="pointer-events-auto rounded-full bg-[#181b24]/82 backdrop-blur-md border border-white/15 px-3 py-1 text-[10.5px] font-bold text-white/90 shadow-md cursor-pointer"
        @click="openAlbumOverview"
      >
        另外還有 {{ overflowCount }} 則新驚喜，已一起收進紀念冊 →
      </button>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { ChevronRight, Flame, Mail, Sparkles, Ticket, X } from 'lucide-vue-next'
import { useSupabaseSync } from '~/composables/useSupabaseSync'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import {
  buildArrivalGifts,
  getArrivalPersistentSeenStorageKey,
  isPersistentArrivalGiftKey,
  markPersistentArrivalGiftSeen,
  selectArrivalGiftBatch,
  type ArrivalGiftItem
} from '~/utils/arrivalGifts'

interface RelayCardState {
  gift: ArrivalGiftItem
  phase: 'hidden' | 'enter' | 'stay' | 'fly' | 'done'
  flyTransform: string
}

const props = defineProps<{
  ready: boolean
}>()

const emit = defineEmits<{
  (e: 'openGift', gift: ArrivalGiftItem): void
}>()

const {
  activePlayerId,
  partner,
  currentLocalDate,
  regularPostcards,
  interactionCards,
  pendingQuestions,
  pendingChallenges,
  completedQuestions,
  completedChallenges,
  wishPool
} = useWishcraftStore()

const { currentSpaceId, authUser } = useSupabaseSync()

const cardElMap = new Map<string, HTMLElement>()
const cards = ref<RelayCardState[]>([])
const overflowCount = ref(0)
const showOverflowPill = ref(false)
const timers: ReturnType<typeof setTimeout>[] = []

const visibleCards = computed(() =>
  cards.value.filter(c => c.phase !== 'hidden' && c.phase !== 'done')
)

const seenStorageKey = computed(
  () => `wishcraft:arrival-seen:${currentSpaceId.value || 'local'}:${authUser.value?.id || activePlayerId.value}`
)

const persistentSeenStorageKey = computed(() =>
  getArrivalPersistentSeenStorageKey(
    currentSpaceId.value || 'local',
    authUser.value?.id || activePlayerId.value
  )
)

function setCardRef(key: string, el: HTMLElement | null) {
  if (el) cardElMap.set(key, el)
  else cardElMap.delete(key)
}

function schedule(fn: () => void, ms: number) {
  const id = setTimeout(fn, ms)
  timers.push(id)
  return id
}

function clearAllTimers() {
  while (timers.length) {
    const id = timers.pop()
    if (id) clearTimeout(id)
  }
}

function readSeenKeys(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  const set = new Set<string>()
  try {
    const raw = window.sessionStorage.getItem(seenStorageKey.value)
    if (raw) {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr)) {
        for (const k of arr) set.add(k)
      }
    }
  } catch {
    // ignore
  }
  try {
    const rawPersistent = window.localStorage.getItem(persistentSeenStorageKey.value)
    if (rawPersistent) {
      const arr = JSON.parse(rawPersistent)
      if (Array.isArray(arr)) {
        for (const k of arr) set.add(k)
      }
    }
  } catch {
    // ignore
  }
  return set
}

function saveSeenKeys(keys: string[]) {
  if (typeof window === 'undefined' || !keys.length) return
  try {
    const set = readSeenKeys()
    for (const k of keys) set.add(k)
    window.sessionStorage.setItem(seenStorageKey.value, JSON.stringify(Array.from(set).slice(-120)))
  } catch {
    // ignore storage errors
  }
  const spaceKey = currentSpaceId.value || 'local'
  const userKey = authUser.value?.id || activePlayerId.value
  for (const k of keys) {
    if (isPersistentArrivalGiftKey(k)) {
      markPersistentArrivalGiftSeen(spaceKey, userKey, k)
    }
  }
}

function getCardMotionStyle(entry: RelayCardState) {
  if (entry.phase === 'enter') {
    return {
      transform: 'translate3d(0px, 16px, 0px) scale(0.92)',
      opacity: '0',
      transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease'
    }
  }
  if (entry.phase === 'stay') {
    return {
      transform: 'translate3d(0px, 0px, 0px) scale(1)',
      opacity: '1',
      transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease'
    }
  }
  return {
    transform: entry.flyTransform,
    opacity: '0.1',
    transition: 'transform 560ms cubic-bezier(0.32, 0.08, 0.24, 1), opacity 520ms ease-in'
  }
}

function accentBarClass(a: ArrivalGiftItem['accent']) {
  if (a === 'amber') return 'bg-[var(--amber)]'
  if (a === 'sage') return 'bg-[var(--sage)]'
  if (a === 'plum') return 'bg-[var(--plum)]'
  return 'bg-[var(--terracotta)]'
}

function accentIconBoxClass(a: ArrivalGiftItem['accent']) {
  if (a === 'amber') return 'bg-[var(--amber-soft)] text-[var(--amber)] border-[var(--amber)]/35'
  if (a === 'sage') return 'bg-[var(--sage-soft)] text-[var(--sage)] border-[var(--sage)]/35'
  if (a === 'plum') return 'bg-[var(--plum-soft)] text-[var(--plum)] border-[var(--plum)]/35'
  return 'bg-[var(--terracotta-soft)] text-[var(--terracotta)] border-[var(--terracotta)]/35'
}

function accentPillClass(a: ArrivalGiftItem['accent']) {
  if (a === 'amber') return 'bg-[var(--amber-soft)] text-[var(--amber)]'
  if (a === 'sage') return 'bg-[var(--sage-soft)] text-[var(--sage)]'
  if (a === 'plum') return 'bg-[var(--plum-soft)] text-[var(--plum)]'
  return 'bg-[var(--terracotta-soft)] text-[var(--terracotta)]'
}

function pulseTargetDock(target: 'album' | 'orb') {
  if (typeof document === 'undefined') return
  const el = document.querySelector(`[data-gift-target="${target}"]`) as HTMLElement | null
  if (!el) return
  el.classList.remove('animate-gift-catch')
  void el.offsetWidth
  el.classList.add('animate-gift-catch')
  schedule(() => {
    el.classList.remove('animate-gift-catch')
  }, 700)
}

function computeFlyVector(key: string, target: 'album' | 'orb'): string {
  const cardEl = cardElMap.get(key)
  if (typeof document === 'undefined' || !cardEl) {
    return target === 'orb'
      ? 'translate3d(130px, 520px, 0px) scale(0.16) rotate(10deg)'
      : 'translate3d(-130px, 560px, 0px) scale(0.16) rotate(-10deg)'
  }
  const cardRect = cardEl.getBoundingClientRect()
  const targetEl = document.querySelector(`[data-gift-target="${target}"]`) as HTMLElement | null
  if (!targetEl) {
    return target === 'orb'
      ? 'translate3d(130px, 520px, 0px) scale(0.16) rotate(10deg)'
      : 'translate3d(-130px, 560px, 0px) scale(0.16) rotate(-10deg)'
  }
  const tRect = targetEl.getBoundingClientRect()
  const dx = tRect.left + tRect.width / 2 - (cardRect.left + cardRect.width / 2)
  const dy = tRect.top + tRect.height / 2 - (cardRect.top + cardRect.height / 2)
  const tilt = dx >= 0 ? 10 : -10
  return `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0px) scale(0.16) rotate(${tilt}deg)`
}

function flyCardByKey(key: string) {
  const entry = cards.value.find(c => c.gift.key === key)
  if (!entry || entry.phase === 'fly' || entry.phase === 'done') return

  entry.flyTransform = computeFlyVector(key, entry.gift.target)
  entry.phase = 'fly'

  schedule(() => {
    pulseTargetDock(entry.gift.target)
  }, 430)

  schedule(() => {
    entry.phase = 'done'
    if (visibleCards.value.length === 0) {
      showOverflowPill.value = false
      overflowCount.value = 0
      cards.value = []
    }
  }, 580)
}

function tuckSingleCard(key: string) {
  flyCardByKey(key)
}

function handleOpenGift(gift: ArrivalGiftItem) {
  clearAllTimers()
  cards.value = []
  showOverflowPill.value = false
  overflowCount.value = 0
  emit('openGift', gift)
}

function openAlbumOverview() {
  clearAllTimers()
  cards.value = []
  showOverflowPill.value = false
  overflowCount.value = 0
  emit('openGift', {
    key: 'overflow-album',
    kind: 'postcard',
    target: 'album',
    albumTab: 'postcards',
    postcardFilter: 'all',
    accent: 'terracotta',
    badge: '紀念冊',
    title: '旅途紀念冊',
    preview: '',
    targetLabel: '旅途紀念冊'
  })
}

function startStaggeredRelay(items: ArrivalGiftItem[], overflow: number) {
  clearAllTimers()
  overflowCount.value = overflow
  showOverflowPill.value = false
  cards.value = items.map(gift =>
    reactive<RelayCardState>({
      gift,
      phase: 'hidden',
      flyTransform: 'translate3d(0px, 0px, 0px) scale(1)'
    })
  )

  const enterStepMs = 420
  const holdAfterAllInMs = 3000
  const flyStepMs = 300

  // 1. 依序一則一則跳出來疊加呈現
  items.forEach((gift, idx) => {
    schedule(() => {
      const entry = cards.value.find(c => c.gift.key === gift.key)
      if (!entry) return
      entry.phase = 'enter'
      nextTick(() => {
        requestAnimationFrame(() => {
          if (entry.phase === 'enter') entry.phase = 'stay'
        })
      })
    }, idx * enterStepMs)
  })

  if (overflow > 0) {
    schedule(() => {
      showOverflowPill.value = true
    }, items.length * enterStepMs)
  }

  // 2. 全部出現並停留約 3 秒後，再一則一則依序飛進各自對應的底部按鈕
  const flyStartMs = (items.length - 1) * enterStepMs + holdAfterAllInMs
  items.forEach((gift, idx) => {
    schedule(() => {
      flyCardByKey(gift.key)
    }, flyStartMs + idx * flyStepMs)
  })
}

const allGifts = computed(() =>
  buildArrivalGifts({
    activePlayerId: activePlayerId.value,
    partnerName: partner.value.name,
    today: currentLocalDate.value,
    regularPostcards: regularPostcards.value,
    interactionCards: interactionCards.value,
    pendingQuestions: pendingQuestions.value,
    pendingChallenges: pendingChallenges.value,
    completedQuestions: completedQuestions.value,
    completedChallenges: completedChallenges.value,
    wishPool: wishPool.value
  })
)

// 示範模式切換視角時清掉目標視角的已看紀錄，方便直接反覆測試動畫效果
watch(activePlayerId, (nextId, prevId) => {
  if (authUser.value || !prevId || nextId === prevId || typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(`wishcraft:arrival-seen:local:${nextId}`)
  } catch {
    // ignore
  }
})

watch(
  [() => props.ready, allGifts],
  ([isReady, gifts]) => {
    if (!isReady) {
      if (cards.value.length) {
        clearAllTimers()
        cards.value = []
        showOverflowPill.value = false
        overflowCount.value = 0
      }
      return
    }
    if (visibleCards.value.length > 0 || !gifts.length) return

    const batch = selectArrivalGiftBatch(gifts, readSeenKeys(), 3)
    if (!batch.visible.length) return

    saveSeenKeys(batch.allKeys)
    startStaggeredRelay(batch.visible, batch.overflowCount)
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  clearAllTimers()
})
</script>
