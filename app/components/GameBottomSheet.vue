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
        <!-- 與滿版地圖 HUD 統一的霧面紙感玻璃抽屜（預設最高 75dvh，往上拉可展開至接近滿版 97dvh，往下拉超過一半才收合） -->
        <div
          ref="panelRef"
          class="sheet-panel w-full max-w-lg rounded-t-[30px] bg-[var(--bg-paper)]/94 backdrop-blur-2xl border-t border-white/40 shadow-[0_-20px_56px_rgba(10,14,24,0.42)] flex flex-col"
          :class="[
            isExpanded ? 'h-[97dvh] max-h-[97dvh] rounded-t-[20px]' : 'max-h-[75dvh]',
            isDragging ? '' : 'transition-[max-height,height,transform,border-radius] duration-250 ease-out'
          ]"
          :style="panelStyle"
        >
          <!-- 頂部手勢區：按住橫槓或標題上下拖曳，不干擾下方內容捲動 -->
          <div
            class="shrink-0 px-5 pt-3 pb-3.5 border-b border-[var(--border-warm)] touch-none select-none cursor-grab active:cursor-grabbing"
            @pointerdown="onHeaderPointerDown"
          >
            <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--ink-muted)]/40" />
            <div class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <h2 class="text-base font-black tracking-tight text-[var(--ink-primary)]">{{ title }}</h2>
                <p v-if="subtitle" class="text-[11px] text-[var(--ink-secondary)] mt-0.5">{{ subtitle }}</p>
              </div>
              <button
                type="button"
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-paper-soft)]/85 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
                aria-label="關閉視窗"
                @pointerdown.stop
                @click="$emit('close')"
              >
                <X class="h-4 w-4" />
              </button>
            </div>
          </div>

          <div class="flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] no-scrollbar">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { X } from 'lucide-vue-next'

const props = defineProps<{
  open: boolean
  title: string
  subtitle?: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const panelRef = ref<HTMLElement | null>(null)
const isExpanded = ref(false)
const isDragging = ref(false)
const dragOffsetY = ref(0)

let startY = 0
let cleanupListeners: (() => void) | null = null

const panelStyle = computed(() => {
  if (!dragOffsetY.value) return undefined
  return {
    transform: `translateY(${dragOffsetY.value}px)`
  }
})

function resetGestureState() {
  isDragging.value = false
  dragOffsetY.value = 0
  if (cleanupListeners) {
    cleanupListeners()
    cleanupListeners = null
  }
}

watch(
  () => props.open,
  opened => {
    if (opened) {
      isExpanded.value = false
      resetGestureState()
    } else {
      resetGestureState()
    }
  }
)

onBeforeUnmount(() => {
  resetGestureState()
})

function onHeaderPointerDown(e: PointerEvent) {
  if (e.button !== 0 && e.pointerType === 'mouse') return
  startY = e.clientY
  isDragging.value = true
  dragOffsetY.value = 0

  const onMove = (ev: PointerEvent) => {
    if (!isDragging.value) return
    const dy = ev.clientY - startY
    if (dy >= 0) {
      // 往下拉：1:1 跟手下移
      dragOffsetY.value = dy
    } else if (!isExpanded.value) {
      // 往上拉：帶輕微跟手阻尼，提示可拉高至接近滿版
      dragOffsetY.value = Math.max(-44, dy * 0.35)
    } else {
      dragOffsetY.value = 0
    }
  }

  const onUp = (ev: PointerEvent) => {
    const dy = ev.clientY - startY
    const panelHeight = panelRef.value?.offsetHeight || Math.round(window.innerHeight * 0.75)
    const halfHeight = panelHeight * 0.5

    resetGestureState()

    // 往上拉超過 50px → 展開至接近頂部（97dvh）
    if (!isExpanded.value && dy < -50) {
      isExpanded.value = true
      return
    }

    // 往下拉超過整個抽屜的一半 → 收合關閉
    if (dy >= halfHeight) {
      emit('close')
      return
    }

    // 若目前在接近頂部展開狀態，往下拉 80px～一半之間 → 先縮回預設高度（75dvh）
    if (isExpanded.value && dy > 80) {
      isExpanded.value = false
    }
  }

  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  cleanupListeners = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
  }
}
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
  animation: sheetSlideUp 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}
</style>
