<template>
  <Teleport to="body">
    <Transition name="sheet-backdrop">
      <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-end justify-center bg-[#121621]/55 backdrop-blur-[4px]"
        @click.self="$emit('close')"
      >
        <!-- 與滿版地圖 HUD 統一的霧面紙感玻璃抽屜（預設最高 75dvh，往上拉可展開至接近滿版 97dvh，往下拉超過一半才平滑滑到底部收合） -->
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

          <div class="flex-1 overflow-y-auto overscroll-contain isolate px-5 pt-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] no-scrollbar">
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
const isClosingByDrag = ref(false)
const dragOffsetY = ref(0)

let startY = 0
let startTime = 0
let capturedTarget: HTMLElement | null = null
let capturedPointerId: number | null = null
let cleanupListeners: (() => void) | null = null
let dragCloseTimer: ReturnType<typeof setTimeout> | null = null

const panelStyle = computed(() => {
  if (isClosingByDrag.value) {
    return { transform: 'translateY(100%)' }
  }
  if (!dragOffsetY.value) return undefined
  return {
    transform: `translateY(${dragOffsetY.value}px)`
  }
})

function detachListeners() {
  if (capturedTarget && capturedPointerId !== null) {
    try {
      capturedTarget.releasePointerCapture(capturedPointerId)
    } catch {
      // ignore if already released
    }
  }
  capturedTarget = null
  capturedPointerId = null
  if (cleanupListeners) {
    cleanupListeners()
    cleanupListeners = null
  }
}

function resetGestureState() {
  isDragging.value = false
  isClosingByDrag.value = false
  dragOffsetY.value = 0
  detachListeners()
  if (dragCloseTimer) {
    clearTimeout(dragCloseTimer)
    dragCloseTimer = null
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
  if ((e.button !== 0 && e.pointerType === 'mouse') || isClosingByDrag.value) return
  startY = e.clientY
  startTime = performance.now()
  isDragging.value = true
  dragOffsetY.value = 0

  const target = e.currentTarget as HTMLElement | null
  if (target?.setPointerCapture) {
    try {
      target.setPointerCapture(e.pointerId)
      capturedTarget = target
      capturedPointerId = e.pointerId
    } catch {
      // ignore if pointer capture is unsupported
    }
  }

  const onMove = (ev: PointerEvent) => {
    if (!isDragging.value) return
    const dy = ev.clientY - startY
    if (dy >= 0) {
      // 往下拉：1:1 跟手下移，保持 100% 不透明不提前淡出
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
    const elapsed = Math.max(1, performance.now() - startTime)
    const velocity = dy / elapsed // px/ms
    const panelHeight = panelRef.value?.offsetHeight || Math.round(window.innerHeight * 0.75)

    detachListeners()
    isDragging.value = false

    // 往上拉超過 45px → 展開至接近頂部（97dvh）
    if (!isExpanded.value && dy < -45) {
      dragOffsetY.value = 0
      isExpanded.value = true
      return
    }

    // 往下拉：慢拉超過抽屜 40%，或單手快速往下甩（> 110px 且速度夠快）→ 平滑滑出底部收合
    const shouldClose = dy >= panelHeight * 0.4 || (dy > 110 && velocity > 0.65)
    if (shouldClose) {
      isClosingByDrag.value = true
      dragCloseTimer = setTimeout(() => {
        emit('close')
      }, 220)
      return
    }

    // 若目前在接近頂部展開狀態，往下拉超過 75px → 先縮回預設高度（75dvh）
    dragOffsetY.value = 0
    if (isExpanded.value && dy > 75) {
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
.sheet-backdrop-enter-active,
.sheet-backdrop-leave-active {
  transition: background-color 0.24s ease, backdrop-filter 0.24s ease;
}

.sheet-backdrop-enter-from,
.sheet-backdrop-leave-to {
  background-color: rgba(18, 22, 33, 0);
  backdrop-filter: blur(0px);
}

.sheet-backdrop-enter-active .sheet-panel {
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.sheet-backdrop-leave-active .sheet-panel {
  transition: transform 0.24s cubic-bezier(0.32, 0, 0.67, 0);
}

.sheet-backdrop-enter-from .sheet-panel,
.sheet-backdrop-leave-to .sheet-panel {
  transform: translateY(100%);
}
</style>
