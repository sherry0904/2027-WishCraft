<template>
  <Teleport to="body">
    <Transition name="lightbox-fade">
      <div
        v-if="src"
        class="fixed inset-0 z-[110] flex flex-col items-center justify-center bg-black/88 backdrop-blur-xs p-4 sm:p-6"
        role="dialog"
        aria-modal="true"
        :aria-label="alt || '查看完整照片'"
        @click.self="emit('close')"
      >
        <button
          type="button"
          class="fixed right-4 top-4 z-[111] flex h-10 w-10 items-center justify-center rounded-full bg-white/15 border border-white/20 text-white hover:bg-white/25 transition-colors cursor-pointer"
          aria-label="關閉全圖檢視"
          @click="emit('close')"
        >
          <X class="h-5 w-5" />
        </button>

        <img
          :src="src"
          :alt="alt || '完整照片'"
          class="max-h-[82dvh] max-w-[94vw] rounded-2xl object-contain shadow-2xl select-none"
        />

        <p
          v-if="caption"
          class="mt-3 max-w-md rounded-xl bg-black/55 border border-white/12 px-3.5 py-2 text-center text-xs leading-relaxed text-white/92"
        >
          {{ caption }}
        </p>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'
import { X } from 'lucide-vue-next'

const props = defineProps<{
  src: string | null
  alt?: string
  caption?: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.src) {
    emit('close')
  }
}

watch(
  () => props.src,
  (val) => {
    if (typeof window === 'undefined') return
    if (val) {
      window.addEventListener('keydown', onKeydown)
    } else {
      window.removeEventListener('keydown', onKeydown)
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', onKeydown)
  }
})
</script>

<style scoped>
.lightbox-fade-enter-active,
.lightbox-fade-leave-active {
  transition: opacity 0.18s ease;
}
.lightbox-fade-enter-from,
.lightbox-fade-leave-to {
  opacity: 0;
}
</style>
