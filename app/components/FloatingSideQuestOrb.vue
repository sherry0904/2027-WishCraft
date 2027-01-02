<template>
  <div>
    <!-- 可隨意拖曳的「今日支線」懸浮圓球 -->
    <div
      class="fixed z-40 touch-none select-none"
      :style="{ left: `${pos.x}px`, top: `${pos.y}px` }"
      @pointerdown="onPointerDown"
    >
      <button
        type="button"
        data-gift-target="orb"
        class="relative flex h-13 w-13 flex-col items-center justify-center rounded-full border-2 border-[#fcf9f2] bg-[#d96b43] text-white shadow-[0_10px_24px_rgba(24,27,36,0.38)] cursor-grab active:cursor-grabbing transition-transform hover:scale-105"
        aria-label="開啟今日營火支線"
      >
        <Flame class="h-5 w-5" :stroke-width="2" />
        <span class="text-[8.5px] font-bold tracking-tight mt-0.5 leading-none">支線</span>

        <span
          v-if="waitingForMeSideQuestCount > 0"
          class="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2d2a26] border-2 border-[#fcf9f2] px-1 text-[10px] font-bold text-[#f6d365]"
        >
          {{ waitingForMeSideQuestCount }}
        </span>
        <span
          v-else-if="showOrbAttentionDot"
          class="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#2d2a26] border-2 border-[#fcf9f2] text-[9px] font-black text-white"
        >
          !
        </span>
      </button>
    </div>

    <!-- 今日營火支線彈窗 -->
    <Teleport to="body">
      <div
        v-if="isOpen"
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4"
        @click.self="isOpen = false"
      >
        <div class="atlas-card w-full max-w-md rounded-3xl p-5 max-h-[88vh] overflow-y-auto relative">
          <button
            type="button"
            class="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] cursor-pointer"
            @click="isOpen = false"
          >
            <X class="h-4 w-4" />
          </button>

          <div class="mb-4 pr-8">
            <h3 class="text-base font-black text-[var(--ink-primary)]">今日營火支線 · {{ todayQuestion.date }}</h3>
            <p class="text-[11px] text-[var(--ink-secondary)] mt-0.5 leading-relaxed">
              沒做隔天自動略過不留紀錄；只要一人參與就會保留至雙方完成。
            </p>
          </div>

          <div class="grid grid-cols-2 gap-2 mb-4">
            <button
              type="button"
              class="relative inline-flex items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-bold border cursor-pointer transition-colors"
              :class="
                subTab === 'question'
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
                  : 'bg-[var(--bg-paper-soft)] border-[var(--border-warm)] text-[var(--ink-secondary)]'
              "
              @click="subTab = 'question'"
            >
              <MessageCircle class="h-3.5 w-3.5" />
              <span>今日一題問答</span>
              <span
                v-if="partnerTodayAnswer && !myTodayAnswer"
                class="inline-block h-2 w-2 rounded-full bg-[var(--terracotta)]"
                aria-label="對方已作答"
              />
            </button>
            <button
              type="button"
              class="relative inline-flex items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-bold border cursor-pointer transition-colors"
              :class="
                subTab === 'challenge'
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
                  : 'bg-[var(--bg-paper-soft)] border-[var(--border-warm)] text-[var(--ink-secondary)]'
              "
              @click="subTab = 'challenge'"
            >
              <Zap class="h-3.5 w-3.5" />
              <span>今日小挑戰</span>
              <span
                v-if="(partnerChallengeSubmission || partnerAcceptedChallenge) && !myChallengeSubmission"
                class="inline-block h-2 w-2 rounded-full bg-[var(--terracotta)]"
                aria-label="對方已參與"
              />
            </button>
          </div>

          <!-- 今日問答 -->
          <div v-if="subTab === 'question'" class="rounded-2xl bg-[var(--bg-paper-soft)] p-4 border border-[var(--border-warm)]">
            <p class="text-sm font-bold leading-relaxed text-[var(--ink-primary)]">
              「{{ todayQuestion.prompt }}」
            </p>

            <div v-if="!myTodayAnswer" class="mt-3.5 space-y-2.5">
              <div
                v-if="partnerTodayAnswer"
                class="rounded-xl bg-[var(--amber-soft)] border border-[var(--amber)]/35 px-3 py-2 text-xs font-bold text-[var(--ink-primary)] flex items-center gap-2"
              >
                <Lock class="h-3.5 w-3.5 text-[var(--amber)] shrink-0" />
                <span>{{ partner.name }} 已作答，送出你的答案即可解鎖</span>
              </div>

              <textarea
                v-model="draftAnswer"
                rows="3"
                placeholder="寫下你的回答..."
                class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] p-3 text-xs text-[var(--ink-primary)] focus:outline-none focus:border-[var(--terracotta)]"
              />
              <button
                type="button"
                :disabled="!draftAnswer.trim()"
                class="btn-tactile w-full rounded-xl bg-[var(--terracotta)] py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-45"
                @click="submitQuestion"
              >
                {{ partnerTodayAnswer ? `送出並解鎖 ${partner.name} 的回答` : `送出回答並邀請 ${partner.name}` }}
              </button>
            </div>

            <div v-else class="mt-3.5 space-y-2.5">
              <div class="rounded-xl bg-[var(--bg-paper)] p-3 border border-[var(--border-warm)]">
                <div class="flex items-center gap-2 mb-1">
                  <img :src="me.avatarImage" :alt="me.name" class="h-5 w-5 rounded-full object-cover" />
                  <span class="text-xs font-bold" :style="{ color: me.color }">{{ me.name }}（我）</span>
                </div>
                <p class="text-xs leading-relaxed text-[var(--ink-primary)]">{{ myTodayAnswer }}</p>
              </div>

              <div v-if="partnerTodayAnswer" class="rounded-xl bg-[var(--bg-paper)] p-3 border border-[var(--sage)]/40">
                <div class="flex items-center gap-2 mb-1">
                  <img :src="partner.avatarImage" :alt="partner.name" class="h-5 w-5 rounded-full object-cover" />
                  <span class="text-xs font-bold" :style="{ color: partner.color }">{{ partner.name }}</span>
                </div>
                <p class="text-xs leading-relaxed text-[var(--ink-primary)]">{{ partnerTodayAnswer }}</p>
              </div>

              <div v-else class="rounded-xl border border-dashed border-[var(--border-strong)] p-3 text-center text-xs text-[var(--ink-secondary)]">
                已保留至紀念冊「進行中」，等待 {{ partner.name }} 作答解鎖。
              </div>
            </div>
          </div>

          <!-- 今日小挑戰 -->
          <div v-else class="rounded-2xl bg-[var(--bg-paper-soft)] p-4 border border-[var(--border-warm)]">
            <p class="text-sm font-bold leading-relaxed text-[var(--ink-primary)]">
              「{{ todayChallenge.prompt }}」
            </p>

            <div v-if="!myChallengeSubmission" class="mt-3.5 space-y-3">
              <div
                v-if="partnerChallengeSubmission"
                class="rounded-xl bg-[var(--amber-soft)] border border-[var(--amber)]/35 px-3 py-2 text-xs font-bold text-[var(--ink-primary)] flex items-center gap-2"
              >
                <Lock class="h-3.5 w-3.5 text-[var(--amber)] shrink-0" />
                <span>{{ partner.name }} 已完成這題小挑戰，送出你的紀錄即可解鎖查看</span>
              </div>
              <div
                v-else-if="partnerAcceptedChallenge"
                class="rounded-xl bg-[var(--sage-soft)] border border-[var(--sage)]/35 px-3 py-2 text-xs font-bold text-[var(--sage)]"
              >
                {{ partner.name }} 已收藏這題小挑戰，邀請你一起完成！
              </div>

              <div v-if="!hasAcceptedChallenge && !partnerChallengeSubmission && !partnerAcceptedChallenge" class="space-y-1.5">
                <button
                  type="button"
                  class="btn-tactile w-full rounded-xl bg-[var(--amber)] py-2.5 text-xs font-bold text-white cursor-pointer"
                  @click="acceptDailyChallenge(todayChallenge.id)"
                >
                  先收藏這題，晚點再完成
                </button>
                <p class="text-[11px] text-[var(--ink-muted)] text-center">
                  收藏後會留在紀念冊，今天沒做完也不會消失；若已完成也可直接填下方送出
                </p>
              </div>

              <div class="space-y-2">
                <textarea
                  v-model="draftChallengeNote"
                  rows="2"
                  placeholder="寫下挑戰心得或結果..."
                  class="w-full rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] p-2.5 text-xs text-[var(--ink-primary)]"
                />

                <div class="flex items-center justify-between gap-2">
                  <label class="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] px-3 py-1.5 text-xs font-bold text-[var(--ink-secondary)] cursor-pointer">
                    <Camera class="h-3.5 w-3.5" />
                    <span>附加照片（自動壓縮）</span>
                    <input type="file" accept="image/*" class="hidden" @change="onSelectPhoto" />
                  </label>
                  <span v-if="isCompressing" class="text-[11px] text-[var(--ink-muted)]">壓縮中…</span>
                  <button
                    v-else-if="draftPhoto"
                    type="button"
                    class="text-[11px] font-bold text-[var(--terracotta)] cursor-pointer"
                    @click="draftPhoto = ''"
                  >
                    移除照片
                  </button>
                </div>

                <button
                  v-if="draftPhoto"
                  type="button"
                  class="group relative block w-full overflow-hidden rounded-xl border border-[var(--border-warm)] cursor-zoom-in"
                  @click="openPhotoLightbox(draftPhoto, '預覽照片')"
                >
                  <img
                    :src="draftPhoto"
                    alt="預覽照片"
                    class="w-full max-h-48 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                  <span class="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white">
                    <Maximize2 class="h-3 w-3" />
                    <span>看全圖</span>
                  </span>
                </button>

                <button
                  type="button"
                  :disabled="!draftChallengeNote.trim() && !draftPhoto"
                  class="btn-tactile w-full rounded-xl bg-[var(--sage)] py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-45"
                  @click="submitChallenge"
                >
                  {{ partnerChallengeSubmission ? `送出並解鎖 ${partner.name} 的挑戰紀錄` : '送出挑戰紀錄' }}
                </button>
              </div>
            </div>

            <div v-else class="mt-3.5 space-y-2.5">
              <div class="rounded-xl bg-[var(--bg-paper)] p-3 border border-[var(--border-warm)] space-y-2">
                <div class="text-xs font-bold" :style="{ color: me.color }">{{ me.name }}（我）已完成</div>
                <p class="text-xs text-[var(--ink-primary)]">{{ myChallengeSubmission.note }}</p>
                <button
                  v-if="myChallengeSubmission.photoDataUrl"
                  type="button"
                  class="group relative block w-full overflow-hidden rounded-xl cursor-zoom-in"
                  @click="openPhotoLightbox(myChallengeSubmission.photoDataUrl, `${me.name}：${myChallengeSubmission.note}`)"
                >
                  <img
                    :src="myChallengeSubmission.photoDataUrl"
                    alt="挑戰照片"
                    class="w-full max-h-48 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                  <span class="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white">
                    <Maximize2 class="h-3 w-3" />
                    <span>看全圖</span>
                  </span>
                </button>
              </div>

              <div v-if="partnerChallengeSubmission" class="rounded-xl bg-[var(--bg-paper)] p-3 border border-[var(--sage)]/40 space-y-2">
                <div class="text-xs font-bold" :style="{ color: partner.color }">{{ partner.name }} 已完成</div>
                <p class="text-xs text-[var(--ink-primary)]">{{ partnerChallengeSubmission.note }}</p>
                <button
                  v-if="partnerChallengeSubmission.photoDataUrl"
                  type="button"
                  class="group relative block w-full overflow-hidden rounded-xl cursor-zoom-in"
                  @click="openPhotoLightbox(partnerChallengeSubmission.photoDataUrl, `${partner.name}：${partnerChallengeSubmission.note}`)"
                >
                  <img
                    :src="partnerChallengeSubmission.photoDataUrl"
                    alt="夥伴挑戰照片"
                    class="w-full max-h-48 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                  <span class="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white">
                    <Maximize2 class="h-3 w-3" />
                    <span>看全圖</span>
                  </span>
                </button>
              </div>

              <div v-else class="rounded-xl border border-dashed border-[var(--border-strong)] p-3 text-center text-xs text-[var(--ink-secondary)]">
                已保留至紀念冊「進行中」，等待 {{ partner.name }} 完成。
              </div>
            </div>
          </div>

          <button
            type="button"
            class="mt-4 w-full inline-flex items-center justify-center gap-1 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            @click="goToAlbum"
          >
            <span>前往紀念冊查看全部進行中與回憶</span>
            <ChevronRight class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </Teleport>

    <PhotoLightboxModal
      :src="lightboxPhoto?.src || null"
      :caption="lightboxPhoto?.caption"
      alt="支線挑戰照片"
      @close="lightboxPhoto = null"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Camera, ChevronRight, Flame, Lock, Maximize2, MessageCircle, X, Zap } from 'lucide-vue-next'
import PhotoLightboxModal from '~/components/PhotoLightboxModal.vue'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { compressImageToWebP } from '~/utils/imageCompress'

const {
  activeTab,
  activePlayerId,
  me,
  partner,
  todayQuestion,
  todayChallenge,
  hasOpenedTodayOrb,
  waitingForMeSideQuestCount,
  markTodayOrbOpened,
  answerDailyQuestion,
  acceptDailyChallenge,
  submitDailyChallenge,
  showToast
} = useWishcraftStore()

const isOpen = ref(false)
const subTab = ref<'question' | 'challenge'>('question')
const draftAnswer = ref('')
const draftChallengeNote = ref('')
const draftPhoto = ref('')
const isCompressing = ref(false)
const lightboxPhoto = ref<{ src: string; caption?: string } | null>(null)

function openPhotoLightbox(src: string, caption?: string) {
  lightboxPhoto.value = { src, caption }
}

const pos = reactive({ x: 320, y: 520 })
let dragging = false
let moved = false
let startX = 0
let startY = 0
let originX = 0
let originY = 0

onMounted(() => {
  pos.x = Math.max(16, window.innerWidth - 70)
  // 放在右下角松樹區、避開第 1 站木牌並貼近底部操作列上方
  pos.y = Math.max(120, window.innerHeight - 146)
})

function onPointerDown(e: PointerEvent) {
  dragging = true
  moved = false
  startX = e.clientX
  startY = e.clientY
  originX = pos.x
  originY = pos.y

  const onMove = (ev: PointerEvent) => {
    if (!dragging) return
    const dx = ev.clientX - startX
    const dy = ev.clientY - startY
    if (Math.hypot(dx, dy) > 6) moved = true
    pos.x = Math.max(10, Math.min(window.innerWidth - 64, originX + dx))
    pos.y = Math.max(70, Math.min(window.innerHeight - 140, originY + dy))
  }

  const onUp = () => {
    dragging = false
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    if (!moved) {
      isOpen.value = true
      markTodayOrbOpened()
    } else {
      pos.x = pos.x < window.innerWidth / 2 - 26 ? 14 : window.innerWidth - 68
    }
  }

  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}

const myTodayAnswer = computed(() => todayQuestion.value.answers[activePlayerId.value])
const partnerTodayAnswer = computed(() => todayQuestion.value.answers[partner.value.id])
const hasAcceptedChallenge = computed(() => todayChallenge.value.acceptedBy.includes(activePlayerId.value))
const partnerAcceptedChallenge = computed(() => todayChallenge.value.acceptedBy.includes(partner.value.id))
const myChallengeSubmission = computed(() => todayChallenge.value.submissions[activePlayerId.value])
const partnerChallengeSubmission = computed(() => todayChallenge.value.submissions[partner.value.id])
const showOrbAttentionDot = computed(
  () => !hasOpenedTodayOrb.value && !myTodayAnswer.value && !myChallengeSubmission.value
)

function submitQuestion() {
  if (!draftAnswer.value.trim()) return
  answerDailyQuestion(todayQuestion.value.id, draftAnswer.value)
  draftAnswer.value = ''
}

async function onSelectPhoto(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  isCompressing.value = true
  try {
    draftPhoto.value = await compressImageToWebP(file)
  } catch {
    showToast('照片讀取失敗，請換一張試試')
  } finally {
    isCompressing.value = false
    input.value = ''
  }
}

function submitChallenge() {
  if (!draftChallengeNote.value.trim() && !draftPhoto.value) return
  submitDailyChallenge(todayChallenge.value.id, draftChallengeNote.value, draftPhoto.value || undefined)
  draftChallengeNote.value = ''
  draftPhoto.value = ''
}

function openWithTab(tab: 'question' | 'challenge') {
  subTab.value = tab
  isOpen.value = true
  markTodayOrbOpened()
}

defineExpose({ openWithTab })

function goToAlbum() {
  isOpen.value = false
  activeTab.value = 'postcards'
}
</script>
