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
        class="fixed inset-0 z-50 flex items-end justify-center bg-[#121621]/55 backdrop-blur-[4px]"
        @click.self="$emit('close')"
      >
        <!-- 與滿版地圖 HUD 統一的霧面紙感玻璃抽屜（消除工具感雙重卡片） -->
        <div
          class="sheet-panel w-full max-w-lg rounded-t-[30px] bg-[var(--bg-paper)]/94 backdrop-blur-2xl border-t border-white/40 shadow-[0_-20px_56px_rgba(10,14,24,0.42)] flex flex-col max-h-[85dvh]"
        >
          <div class="shrink-0 px-5 pt-3 pb-3.5 border-b border-[var(--border-warm)]">
            <div class="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--ink-muted)]/35" />
            <div class="flex items-center justify-between gap-3">
              <div>
                <h2 class="text-base font-black tracking-tight text-[var(--ink-primary)]">{{ title }}</h2>
                <p v-if="subtitle" class="text-[11px] text-[var(--ink-secondary)] mt-0.5">{{ subtitle }}</p>
              </div>
              <button
                type="button"
                class="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-paper-soft)]/85 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
                aria-label="關閉視窗"
                @click="$emit('close')"
              >
                <X class="h-4 w-4" />
              </button>
            </div>
          </div>

          <div class="flex-1 overflow-y-auto px-5 pt-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] no-scrollbar">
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
    transform: translateY(34px);
    opacity: 0.7;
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
