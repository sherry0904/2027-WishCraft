<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[3px]"
        @click.self="$emit('close')"
      >
        <div
          class="sheet-panel w-full max-w-lg rounded-t-[28px] bg-[var(--bg-canvas)] border-t border-[var(--border-strong)] shadow-[0_-18px_48px_rgba(12,10,8,0.45)] flex flex-col max-h-[86dvh]"
        >
          <!-- 頂部滑動把手與標題欄 -->
          <div class="shrink-0 px-5 pt-3 pb-3 border-b border-[var(--border-warm)]">
            <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-strong)]" />
            <div class="flex items-center justify-between gap-3">
              <div>
                <h2 class="text-base font-black text-[var(--ink-primary)]">{{ title }}</h2>
                <p v-if="subtitle" class="text-[11px] text-[var(--ink-muted)] mt-0.5">{{ subtitle }}</p>
              </div>
              <button
                type="button"
                class="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                aria-label="關閉視窗"
                @click="$emit('close')"
              >
                <X class="h-4 w-4" />
              </button>
            </div>
          </div>

          <!-- 內容捲動區 -->
          <div class="flex-1 overflow-y-auto px-4 py-4 no-scrollbar">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { X } from 'lucide-vue-next'

defineProps<{
  open: boolean
  title: string
  subtitle?: string
}>()

defineEmits<{
  (e: 'close'): void
}>()
</script>

<style scoped>
@keyframes sheetSlideUp {
  0% {
    transform: translateY(36px);
    opacity: 0.6;
  }
  100% {
    transform: translateY(0);
    opacity: 1;
  }
}

.sheet-panel {
  animation: sheetSlideUp 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
</style>
