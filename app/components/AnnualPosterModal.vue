<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[90] flex items-center justify-center bg-[#121621]/80 p-4"
      @click.self="$emit('close')"
    >
      <div class="w-full max-w-sm overflow-hidden rounded-[26px] border border-white/20 bg-[var(--bg-paper)] shadow-2xl">
        <div class="flex items-center justify-between px-4 py-3 border-b border-[var(--border-warm)]">
          <div>
            <h3 class="text-sm font-black text-[var(--ink-primary)]">{{ posterInput.year }} 年度旅途紀念海報</h3>
            <p class="text-[10.5px] text-[var(--ink-secondary)]">9:16 繪本風長圖，可一鍵下載或長按存相簿</p>
          </div>
          <button
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            aria-label="關閉海報預覽"
            @click="$emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <div class="p-4 flex flex-col items-center gap-3">
          <div class="relative w-full max-w-[270px] aspect-[9/16] max-h-[60dvh] overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-paper-soft)] shadow-lg flex items-center justify-center">
            <div v-if="isRendering" class="text-xs font-bold text-[var(--ink-secondary)]">
              正在繪製專屬紀念海報…
            </div>
            <img
              v-else-if="posterDataUrl"
              :src="posterDataUrl"
              :alt="`${posterInput.year} 年度旅途紀念海報`"
              class="h-full w-full object-contain"
            />
            <div v-else class="px-4 text-center text-xs text-[var(--terracotta)] font-bold">
              {{ renderError || '海報生成失敗，請稍後再試' }}
            </div>
          </div>

          <p class="text-[10.5px] text-[var(--ink-muted)] text-center">
            iPhone Safari 也可直接長按上方海報選擇「儲存到照片」
          </p>

          <div class="flex w-full items-center gap-2">
            <button
              type="button"
              class="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper-soft)] py-2.5 text-xs font-bold text-[var(--ink-secondary)] cursor-pointer"
              @click="$emit('close')"
            >
              關閉
            </button>
            <button
              type="button"
              :disabled="!posterDataUrl || isRendering"
              class="btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--terracotta)] py-2.5 text-xs font-black text-white cursor-pointer disabled:opacity-50"
              @click="downloadPoster"
            >
              <Download class="h-3.5 w-3.5" />
              <span>下載海報 PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Download, X } from 'lucide-vue-next'
import { renderAnnualRecapPosterDataUrl, type AnnualPosterInput } from '~/utils/annualRecapPoster'

const props = defineProps<{
  open: boolean
  posterInput: AnnualPosterInput
}>()

defineEmits<{
  (e: 'close'): void
}>()

const posterDataUrl = ref('')
const isRendering = ref(false)
const renderError = ref('')

async function generatePoster() {
  if (!import.meta.client) return
  isRendering.value = true
  renderError.value = ''
  try {
    posterDataUrl.value = await renderAnnualRecapPosterDataUrl(props.posterInput)
  } catch (err) {
    renderError.value = err instanceof Error ? err.message : '無法繪製海報'
    posterDataUrl.value = ''
  } finally {
    isRendering.value = false
  }
}

watch(
  () => [props.open, props.posterInput.year],
  ([opened]) => {
    if (opened) {
      generatePoster()
    }
  },
  { immediate: true }
)

function downloadPoster() {
  if (!posterDataUrl.value) return
  const link = document.createElement('a')
  link.href = posterDataUrl.value
  link.download = `wishcraft-${props.posterInput.year}-recap.png`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
</script>
