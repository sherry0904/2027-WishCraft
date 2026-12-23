<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4"
      @click.self="$emit('close')"
    >
      <div class="postcard-frame w-full max-w-md rounded-3xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 class="text-base font-black text-[var(--ink-primary)]">
              寄一張明信片給 {{ partner.name }}
            </h3>
            <p class="text-[11px] text-[var(--ink-muted)] mt-0.5">
              將自動蓋上你目前所在站點的專屬郵戳
            </p>
          </div>
          <button
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] cursor-pointer"
            @click="$emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <div class="flex flex-wrap gap-1.5 mb-3">
          <button
            v-for="preset in quickMessages"
            :key="preset"
            type="button"
            class="rounded-full bg-[var(--bg-paper-soft)] px-3 py-1.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer border border-[var(--border-warm)] text-left"
            @click="message = preset"
          >
            {{ preset.length > 18 ? `${preset.slice(0, 18)}…` : preset }}
          </button>
        </div>

        <textarea
          v-model="message"
          rows="4"
          placeholder="寫下想跟對方說的話..."
          class="w-full rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] p-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--terracotta)] leading-relaxed"
        />

        <div class="mt-3">
          <label class="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-secondary)] mb-1.5">
            <Ticket class="h-3.5 w-3.5" />
            <span>附贈一張現實小券（選填）</span>
          </label>
          <input
            v-model="couponTitle"
            type="text"
            placeholder="例如：週末肩頸按摩 15 分鐘、請喝無糖拿鐵"
            class="w-full rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3.5 py-2.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--sage)]"
          />
        </div>

        <button
          type="button"
          :disabled="!message.trim()"
          class="btn-tactile mt-5 w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--terracotta)] py-3 text-xs font-bold text-white cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          @click="handleSend"
        >
          <Send class="h-3.5 w-3.5" />
          <span>寄出並通知 {{ partner.name }}</span>
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Send, Ticket, X } from 'lucide-vue-next'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { pickDailyPostcardPrompts } from '~/data/postcardPrompts'
import { getLocalToday } from '~/utils/seasonDate'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const { me, partner, todayQuestion, sendPostcard } = useWishcraftStore()

// 每天固定給每位玩家 3 句專屬靈感（隔天自動更新，且雙方看到的預設語不同）
const quickMessages = computed(() =>
  pickDailyPostcardPrompts(todayQuestion.value.date || getLocalToday(), me.value.id, 3)
)

const message = ref('')
const couponTitle = ref('')

function handleSend() {
  if (!message.value.trim()) return
  sendPostcard({
    message: message.value,
    stampEmoji: '',
    theme: 'terracotta',
    couponTitle: couponTitle.value
  })
  message.value = ''
  couponTitle.value = ''
  emit('close')
}
</script>
