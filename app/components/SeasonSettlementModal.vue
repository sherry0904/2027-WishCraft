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
        v-if="shouldShowSeasonSettlement"
        class="fixed inset-0 z-50 flex items-center justify-center bg-[#121621]/68 backdrop-blur-md p-5"
        @click.self="dismissSeasonReminder"
      >
        <div class="w-full max-w-sm rounded-[28px] bg-[var(--bg-paper)] border border-[var(--border-strong)] shadow-[0_24px_64px_rgba(0,0,0,0.45)] p-6 space-y-4">
          <div class="flex items-center justify-between">
            <span class="rounded-full bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3 py-1 font-display text-[10px] font-bold tracking-widest text-[var(--ink-secondary)]">
              SEASON 0{{ space.seasonNumber }} · 旅途結算章
            </span>
            <span class="font-display text-[11px] text-[var(--ink-muted)]">
              {{ space.seasonStartDate }} — {{ space.seasonEndDate }}
            </span>
          </div>

          <div class="space-y-1">
            <h3 class="text-lg font-black text-[var(--ink-primary)]">{{ space.name }}</h3>
            <p class="text-xs text-[var(--ink-secondary)] leading-relaxed">
              這一季走到了終點日。不論目前停在哪一站，這段時間真實累積的里程都值得好好慶祝。
            </p>
          </div>

          <div class="space-y-2">
            <div class="rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] p-3 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="text-xs font-black text-[var(--ink-primary)] truncate">{{ me.name }} · {{ me.goalTitle }}</div>
                <div class="text-[11px] text-[var(--ink-secondary)]">
                  {{ me.goalType === 'milestone_only' ? `解鎖 ${me.stages.filter(s => s.unlocked).length}/5 站` : `${me.startValue} → ${me.currentValue} ${me.unit}` }}
                </div>
              </div>
              <span class="font-display text-sm font-black shrink-0" :style="{ color: me.color }">
                {{ Math.round(me.mapProgress) }}%
              </span>
            </div>

            <div
              v-if="!isWaitingForPartner"
              class="rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] p-3 flex items-center justify-between gap-2"
            >
              <div class="min-w-0">
                <div class="text-xs font-black text-[var(--ink-primary)] truncate">{{ partner.name }} · {{ partner.goalTitle }}</div>
                <div class="text-[11px] text-[var(--ink-secondary)]">
                  {{ partner.goalType === 'milestone_only' ? `解鎖 ${partner.stages.filter(s => s.unlocked).length}/5 站` : `${partner.startValue} → ${partner.currentValue} ${partner.unit}` }}
                </div>
              </div>
              <span class="font-display text-sm font-black shrink-0" :style="{ color: partner.color }">
                {{ Math.round(partner.mapProgress) }}%
              </span>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2 text-center">
            <div class="rounded-2xl bg-[var(--bg-paper-soft)] py-2">
              <div class="font-display text-sm font-black text-[var(--ink-primary)]">{{ currentSeasonStats.postcards }}</div>
              <div class="text-[10px] text-[var(--ink-muted)]">張明信片</div>
            </div>
            <div class="rounded-2xl bg-[var(--bg-paper-soft)] py-2">
              <div class="font-display text-sm font-black text-[var(--ink-primary)]">{{ currentSeasonStats.sideQuests }}</div>
              <div class="text-[10px] text-[var(--ink-muted)]">則支線回憶</div>
            </div>
            <div class="rounded-2xl bg-[var(--bg-paper-soft)] py-2">
              <div class="font-display text-sm font-black text-[var(--ink-primary)]">{{ currentSeasonStats.interactionCards }}</div>
              <div class="text-[10px] text-[var(--ink-muted)]">張互動卡</div>
            </div>
          </div>

          <div class="space-y-2 pt-1">
            <button
              type="button"
              class="btn-tactile w-full rounded-2xl bg-[var(--sage)] py-3 text-xs font-black text-white cursor-pointer"
              @click="openPassportToSettle"
            >
              蓋上旅途印章，啟程下一季
            </button>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="rounded-2xl bg-[var(--bg-paper-soft)] border border-[var(--border-strong)] py-2.5 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
                @click="extendCurrentSeason(14)"
              >
                差一點！延長 14 天
              </button>
              <button
                type="button"
                class="rounded-2xl bg-transparent border border-[var(--border-warm)] py-2.5 text-xs font-bold text-[var(--ink-muted)] cursor-pointer"
                @click="dismissSeasonReminder"
              >
                晚點再一起結算
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { useSupabaseSync } from '~/composables/useSupabaseSync'

const emit = defineEmits<{ (e: 'openPassport'): void }>()

const {
  space,
  me,
  partner,
  shouldShowSeasonSettlement,
  currentSeasonStats,
  extendCurrentSeason,
  dismissSeasonReminder
} = useWishcraftStore()

const { authUser, partnerUserId } = useSupabaseSync()
const isWaitingForPartner = computed(() => Boolean(authUser.value && !partnerUserId.value))

function openPassportToSettle() {
  dismissSeasonReminder()
  emit('openPassport')
}
</script>
