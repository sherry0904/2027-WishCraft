<template>
  <div class="space-y-2">
    <div class="flex items-center justify-between gap-2">
      <label class="text-[11px] font-bold text-[var(--ink-secondary)]">
        {{ label }}
      </label>
      <span class="text-[10px] font-bold text-[var(--ink-muted)]">
        開季後鎖定，下季可換新風景
      </span>
    </div>

    <div class="grid grid-cols-2 gap-2">
      <div
        v-for="theme in MAP_THEME_LIST"
        :key="theme.id"
        class="relative overflow-hidden rounded-2xl border-2 transition-colors cursor-pointer"
        :class="
          modelValue === theme.id
            ? 'border-[var(--terracotta)] bg-[var(--terracotta-soft)]/50 shadow-sm'
            : 'border-[var(--border-warm)] bg-[var(--bg-paper-soft)] hover:border-[var(--border-strong)]'
        "
        @click="$emit('update:modelValue', theme.id)"
      >
        <div class="relative h-24 w-full overflow-hidden bg-[#1b2232]">
          <img
            :src="theme.image"
            :alt="theme.name"
            loading="lazy"
            class="h-full w-full object-cover object-center"
          />
          <div class="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/55 to-transparent" />

          <!-- 右上角放大預覽按鈕 -->
          <button
            type="button"
            class="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-full bg-[#181b24]/75 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#181b24] cursor-pointer transition-colors"
            :aria-label="`預覽 ${theme.name}`"
            @click.stop="previewTheme = theme"
          >
            <Eye class="h-3 w-3" />
            <span>預覽</span>
          </button>

          <!-- 左上角已選徽章 -->
          <span
            v-if="modelValue === theme.id"
            class="absolute top-1.5 left-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--terracotta)] text-white shadow-xs"
          >
            <Check class="h-3 w-3" :stroke-width="3" />
          </span>

          <span class="absolute bottom-1.5 left-2 rounded-full bg-black/45 px-2 py-0.5 text-[9.5px] font-bold text-white/95">
            {{ theme.badge }}
          </span>
        </div>

        <div class="px-2.5 py-2">
          <div class="text-xs font-black text-[var(--ink-primary)] truncate">{{ theme.name }}</div>
          <div class="text-[10px] text-[var(--ink-secondary)] truncate mt-0.5">
            {{ theme.stationPins[0].name }} → {{ theme.stationPins[5].name }}
          </div>
        </div>
      </div>
    </div>

    <!-- 全圖預覽燈箱（Teleport 至 body，方便玩家看清楚整張 9:16 風景與 6 站地景再決定） -->
    <Teleport to="body">
      <div
        v-if="previewTheme"
        class="fixed inset-0 z-[90] flex items-center justify-center bg-[#121621]/78 p-4"
        @click.self="previewTheme = null"
      >
        <div class="w-full max-w-sm overflow-hidden rounded-[26px] border border-white/20 bg-[var(--bg-paper)] shadow-2xl">
          <div class="relative aspect-[9/14] max-h-[68dvh] w-full overflow-hidden bg-[#181f2e]">
            <img
              :src="previewTheme.image"
              :alt="previewTheme.name"
              class="h-full w-full object-cover object-center"
            />
            <button
              type="button"
              class="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#181b24]/75 text-white hover:bg-[#181b24] cursor-pointer"
              aria-label="關閉預覽"
              @click="previewTheme = null"
            >
              <X class="h-4 w-4" />
            </button>
            <div class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#121621]/90 via-[#121621]/45 to-transparent px-4 pt-10 pb-3.5 text-white">
              <div class="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-2.5 py-0.5 text-[10px] font-bold">
                {{ previewTheme.badge }}
              </div>
              <div class="mt-1 text-base font-black">{{ previewTheme.name }}</div>
              <div class="mt-0.5 text-[11px] text-white/85 leading-snug">
                {{ previewTheme.description }}
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 p-3.5">
            <button
              type="button"
              class="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper-soft)] py-2.5 text-xs font-bold text-[var(--ink-secondary)] cursor-pointer"
              @click="previewTheme = null"
            >
              關閉
            </button>
            <button
              type="button"
              class="btn-tactile flex-1 rounded-xl bg-[var(--terracotta)] py-2.5 text-xs font-black text-white cursor-pointer"
              @click="selectFromPreview(previewTheme.id)"
            >
              {{ modelValue === previewTheme.id ? '已選為本季目的地' : '選這張當本季地圖' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Check, Eye, X } from 'lucide-vue-next'
import { MAP_THEME_LIST, type MapThemeConfig } from '~/config/mapThemes'

withDefaults(
  defineProps<{
    modelValue: string
    label?: string
  }>(),
  {
    label: '選擇本季旅行目的地（點「預覽」可看全圖）'
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const previewTheme = ref<MapThemeConfig | null>(null)

function selectFromPreview(id: string) {
  emit('update:modelValue', id)
  previewTheme.value = null
}
</script>
