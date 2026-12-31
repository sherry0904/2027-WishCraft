<template>
  <div class="space-y-6 pb-4">
    <!-- 階段事件型：專屬進度總覽與每日進度小記時間軸 -->
    <section v-if="!goalConfig.usesNumericMetric" class="pb-5 border-b border-[var(--border-warm)] space-y-3.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h2 class="text-base font-black text-[var(--ink-primary)]">{{ me.goalTitle }}</h2>
          <p class="text-[11px] text-[var(--ink-secondary)] mt-0.5">
            階段任務型目標：寫下每日進度小記累積足跡，完成一站就點下方「標記完成」推進地圖
          </p>
        </div>
        <span class="shrink-0 rounded-full bg-[var(--sage-soft)] px-3 py-1 font-display text-xs font-black text-[var(--sage)]">
          {{ Math.round(me.mapProgress) }}%
        </span>
      </div>

      <div class="space-y-1.5 rounded-2xl bg-[var(--bg-paper-soft)] p-3.5 border border-[var(--border-warm)]">
        <div class="flex items-center justify-between text-xs font-bold">
          <span class="text-[var(--ink-secondary)]">本季里程碑進度</span>
          <span class="font-display text-[var(--ink-primary)]">{{ unlockedStageCount }} / {{ me.stages.length }} 站已完成</span>
        </div>
        <div class="h-2 w-full overflow-hidden rounded-full bg-[var(--border-warm)]">
          <div
            class="h-full rounded-full bg-[var(--sage)] transition-all duration-500"
            :style="{ width: `${Math.round(me.mapProgress)}%` }"
          />
        </div>
      </div>

      <!-- 每日進度小記：新增／補記 + 時間軸 -->
      <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-3.5 border border-[var(--border-warm)] space-y-3">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-black text-[var(--ink-primary)]">每日進度小記</span>
          <span class="text-[11px] font-display text-[var(--ink-muted)]">共 {{ milestoneNotes.length }} 則</span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <input
            v-model="milestoneNoteDate"
            type="date"
            class="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] px-2.5 py-1.5 font-display text-xs text-[var(--ink-primary)]"
          />
          <input
            v-model="milestoneNoteText"
            type="text"
            maxlength="120"
            placeholder="記錄這天推進了什麼..."
            class="flex-1 min-w-[160px] rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] px-3 py-1.5 text-xs text-[var(--ink-primary)] focus:outline-none focus:border-[var(--sage)]"
            @keyup.enter="submitMilestoneNote"
          />
          <button
            type="button"
            :disabled="!milestoneNoteText.trim()"
            class="btn-tactile shrink-0 rounded-xl bg-[var(--sage)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer disabled:opacity-40"
            @click="submitMilestoneNote"
          >
            儲存
          </button>
        </div>

        <div v-if="milestoneNotes.length === 0" class="rounded-xl bg-[var(--bg-paper)]/70 px-3 py-3 text-center text-[11px] text-[var(--ink-muted)]">
          還沒有進度小記，隨時寫下一句今天推進了什麼吧
        </div>

        <div v-else class="space-y-2">
          <div class="divide-y divide-[var(--border-warm)] rounded-xl bg-[var(--bg-paper)] border border-[var(--border-warm)] overflow-hidden">
            <button
              v-for="item in visibleMilestoneNotes"
              :key="item.date"
              type="button"
              class="w-full text-left px-3 py-2.5 flex items-start gap-2.5 hover:bg-[var(--bg-paper-soft)]/70 transition-colors cursor-pointer"
              @click="pickMilestoneNote(item)"
            >
              <span class="shrink-0 font-display text-[11px] font-bold text-[var(--sage)] pt-0.5">{{ item.date }}</span>
              <span class="text-xs text-[var(--ink-primary)] leading-relaxed break-words">{{ item.note }}</span>
            </button>
          </div>

          <div v-if="remainingMilestoneNotes > 0 || milestoneNoteLimit > 5" class="flex items-center justify-center gap-2">
            <button
              v-if="remainingMilestoneNotes > 0"
              type="button"
              class="rounded-full bg-[var(--bg-paper)] border border-[var(--border-warm)] px-3.5 py-1 text-[11px] font-bold text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] cursor-pointer"
              @click="milestoneNoteLimit += 10"
            >
              查看更多（還有 {{ remainingMilestoneNotes }} 則）
            </button>
            <button
              v-if="milestoneNoteLimit > 5"
              type="button"
              class="rounded-full px-3 py-1 text-[11px] font-bold text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
              @click="milestoneNoteLimit = 5"
            >
              收合
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- 數值型：清晰真實數值折線圖（含左側刻度與單次變化量） -->
    <section v-else class="pb-5 border-b border-[var(--border-warm)]">
      <div class="flex items-start justify-between gap-2 mb-3">
        <div>
          <h2 class="text-base font-black text-[var(--ink-primary)]">{{ me.goalTitle }}</h2>
          <p class="text-[11px] text-[var(--ink-secondary)] mt-0.5">
            點選曲線上任意一天可細看當日數值與較前次變化
          </p>
        </div>
        <!-- 時間範圍切換 -->
        <div class="inline-flex rounded-xl bg-[var(--bg-paper-soft)] p-0.5 border border-[var(--border-warm)] shrink-0">
          <button
            v-for="r in rangeOptions"
            :key="r.key"
            type="button"
            class="rounded-lg px-2 py-1 text-[10px] font-bold cursor-pointer transition-colors"
            :class="
              selectedRange === r.key
                ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                : 'text-[var(--ink-secondary)]'
            "
            @click="selectedRange = r.key"
          >
            {{ r.label }}
          </button>
        </div>
      </div>

      <!-- 關鍵數字摘要 -->
      <div class="grid grid-cols-3 gap-2 mb-3.5">
        <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-2.5 text-center border border-[var(--border-warm)]">
          <div class="text-[10px] text-[var(--ink-muted)]">起點</div>
          <div class="font-display text-sm font-bold text-[var(--ink-primary)]">
            {{ formatMetricNumber(me.startValue) }} <span class="text-[11px]">{{ me.unit }}</span>
          </div>
        </div>
        <div class="rounded-2xl bg-[var(--sage-soft)] p-2.5 text-center border border-[var(--sage)]/30">
          <div class="text-[10px] font-bold text-[var(--sage)]">
            {{ isCumulativeGoal ? '目前累積' : '目前最新' }}
          </div>
          <div class="font-display text-sm font-bold text-[var(--sage)]">
            {{ formatMetricNumber(me.currentValue) }} <span class="text-[11px]">{{ me.unit }}</span>
          </div>
        </div>
        <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-2.5 text-center border border-[var(--border-warm)]">
          <div class="text-[10px] text-[var(--ink-muted)]">終點目標</div>
          <div class="font-display text-sm font-bold text-[var(--terracotta)]">
            {{ formatMetricNumber(me.targetValue) }} <span class="text-[11px]">{{ me.unit }}</span>
          </div>
        </div>
      </div>

      <!-- 選中單日的精確讀數條 -->
      <div
        v-if="inspectedPoint"
        class="mb-2.5 flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-paper-soft)] px-3 py-2 text-xs border border-[var(--border-strong)]"
      >
        <span class="font-display font-bold text-[var(--ink-primary)]">{{ inspectedPoint.date }}</span>
        <div class="flex items-center gap-3">
          <span class="text-[var(--ink-secondary)]">
            {{ isCumulativeGoal ? '當日累積：' : '當日紀錄：' }}<b class="font-display text-[var(--ink-primary)]">{{ formatMetricNumber(inspectedPoint.raw) }} {{ me.unit }}</b>
          </span>
          <span class="text-[var(--sage)]">
            <template v-if="inspectedPoint.stepDelta !== null">
              較前次：<b class="font-display">{{ inspectedPoint.stepDelta > 0 ? `+${formatMetricNumber(inspectedPoint.stepDelta)}` : formatMetricNumber(inspectedPoint.stepDelta) }} {{ me.unit }}</b>
            </template>
            <template v-else>起始紀錄</template>
          </span>
        </div>
      </div>

      <!-- 互動式 SVG 折線圖（含左側刻度標籤，讓每日真實上下波動清楚有感） -->
      <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-3 border border-[var(--border-warm)]">
        <svg viewBox="0 0 360 172" class="w-full h-auto overflow-visible">
          <defs>
            <linearGradient id="trendAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" :stop-color="me.color" stop-opacity="0.24" />
              <stop offset="100%" :stop-color="me.color" stop-opacity="0.01" />
            </linearGradient>
          </defs>

          <!-- 三條水平參考線與左側數值刻度 -->
          <g v-for="tick in yAxisTicks" :key="tick.y">
            <line x1="42" :y1="tick.y" x2="348" :y2="tick.y" stroke="var(--border-warm)" stroke-dasharray="4 4" />
            <text
              x="36"
              :y="tick.y + 3"
              text-anchor="end"
              font-size="9"
              fill="var(--ink-muted)"
            >
              {{ tick.label }}
            </text>
          </g>

          <!-- 柔和漸層面積（讓折線高低起伏更有視覺層次） -->
          <path
            v-if="rawAreaPath"
            :d="rawAreaPath"
            fill="url(#trendAreaFill)"
          />

          <!-- 主折線：清晰呈現每日真實上下波動／累積成長 -->
          <path
            v-if="rawPath"
            :d="rawPath"
            fill="none"
            :stroke="me.color"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <!-- 選中日期的垂直定位線 -->
          <line
            v-if="selectedChartPt"
            :x1="selectedChartPt.x"
            y1="14"
            :x2="selectedChartPt.x"
            y2="144"
            :stroke="me.color"
            stroke-width="1"
            stroke-dasharray="2 2"
            opacity="0.6"
          />

          <!-- 每日可點擊節點 -->
          <g
            v-for="(pt, i) in chartPoints"
            :key="pt.date"
            class="cursor-pointer"
            @click="selectedDate = pt.date"
          >
            <!-- 擴大觸控熱區 -->
            <rect :x="pt.x - 10" y="12" width="20" height="138" fill="transparent" />
            <circle
              :cx="pt.x"
              :cy="pt.rawY"
              :r="selectedDate === pt.date ? 5.5 : 3.5"
              :fill="selectedDate === pt.date ? me.color : 'var(--bg-paper)'"
              :stroke="me.color"
              stroke-width="2.2"
            />
            <!-- 選中節點上方直接顯示數值小標 -->
            <text
              v-if="selectedDate === pt.date"
              :x="pt.x"
              :y="Math.max(12, pt.rawY - 9)"
              :text-anchor="i === 0 ? 'start' : i === chartPoints.length - 1 ? 'end' : 'middle'"
              font-size="9.5"
              font-weight="700"
              :fill="me.color"
            >
              {{ formatMetricCompact(pt.raw) }}
            </text>
            <!-- 首尾日期標示 -->
            <text
              v-if="i === 0 || i === chartPoints.length - 1"
              :x="pt.x"
              y="164"
              :text-anchor="i === 0 ? 'start' : 'end'"
              font-size="9"
              fill="var(--ink-muted)"
            >
              {{ pt.date.replaceAll('-', '/') }}
            </text>
          </g>
        </svg>

        <div class="mt-2 flex items-center justify-between text-[10px] text-[var(--ink-muted)] px-1">
          <span class="inline-flex items-center gap-1">
            <span class="inline-block h-0.5 w-3 rounded" :style="{ backgroundColor: me.color }" />
            {{ isCumulativeGoal ? '累積進度折線' : '每日真實數值折線' }}
          </span>
          <span>共 {{ chartSeries.length }} 筆紀錄</span>
        </div>
      </div>

      <!-- 展開每日明細＆補記過去日期 -->
      <div class="mt-3.5 pt-3 border-t border-[var(--border-warm)]">
        <button
          type="button"
          class="flex w-full items-center justify-between text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
          @click="showDailyTable = !showDailyTable"
        >
          <span>檢視每日詳細紀錄與補記</span>
          <ChevronDown class="h-4 w-4 transition-transform" :class="showDailyTable ? 'rotate-180' : ''" />
        </button>

        <div v-if="showDailyTable" class="mt-3 space-y-2.5">
          <!-- 補記或修改指定日期 -->
          <div class="flex flex-wrap items-center gap-2 rounded-xl bg-[var(--bg-paper-soft)] p-2.5 border border-[var(--border-warm)]">
            <input
              v-model="backfillDate"
              type="date"
              class="rounded-lg bg-[var(--bg-paper)] border border-[var(--border-warm)] px-2 py-1.5 text-xs text-[var(--ink-primary)]"
            />
            <input
              v-model.number="backfillValue"
              type="number"
              step="0.1"
              placeholder="數值"
              class="w-20 rounded-lg bg-[var(--bg-paper)] border border-[var(--border-warm)] px-2 py-1.5 text-xs text-center font-display font-bold"
            />
            <button
              type="button"
              class="btn-tactile rounded-lg bg-[var(--sage)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              @click="submitBackfill"
            >
              補記／修改
            </button>
          </div>

          <!-- 每日清單（最新在最上面） -->
          <div class="max-h-56 overflow-y-auto divide-y divide-[var(--border-warm)] rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)]">
            <div
              v-for="row in reversedDailyRows"
              :key="row.date"
              class="flex items-center justify-between px-3 py-2 text-xs cursor-pointer"
              :class="selectedDate === row.date ? 'bg-[var(--bg-paper-soft)]' : ''"
              @click="selectedDate = row.date"
            >
              <span class="font-display font-medium text-[var(--ink-secondary)]">{{ row.date }}</span>
              <div class="flex items-center gap-3">
                <span class="font-display font-bold text-[var(--ink-primary)]">{{ formatMetricNumber(row.raw) }} {{ me.unit }}</span>
                <span class="font-display text-[11px] text-[var(--sage)] w-20 text-right">
                  {{ row.stepDelta !== null ? (row.stepDelta > 0 ? `+${formatMetricNumber(row.stepDelta)}` : formatMetricNumber(row.stepDelta)) : '起始' }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 5 階段里程碑一覽 -->
    <section>
      <h3 class="text-sm font-black text-[var(--ink-primary)] mb-3">5 階段里程碑與犒賞</h3>

      <div class="space-y-2">
        <div
          v-for="stage in me.stages"
          :key="stage.index"
          class="rounded-2xl p-3.5 border flex items-center justify-between gap-3"
          :class="
            stage.unlocked
              ? 'bg-[var(--sage-soft)] border-[var(--sage)]/35'
              : 'bg-[var(--bg-paper)] border-[var(--border-warm)]'
          "
        >
          <div class="flex items-center gap-3 min-w-0">
            <span
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-display text-xs font-bold"
              :class="stage.unlocked ? 'bg-[var(--sage)] text-white' : 'bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)]'"
            >
              {{ stage.index }}
            </span>
            <div class="min-w-0">
              <div class="text-xs font-black text-[var(--ink-primary)]">
                {{ stage.title }} · {{ stage.targetLabel }}
              </div>
              <div class="text-[11px] text-[var(--ink-secondary)] truncate mt-0.5">
                犒賞：{{ stage.rewardTitle }}
              </div>
            </div>
          </div>
          <button
            v-if="!goalConfig.usesNumericMetric"
            type="button"
            class="shrink-0 rounded-full px-3 py-1 text-[10px] font-bold border cursor-pointer transition-colors"
            :class="
              stage.unlocked
                ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                : 'bg-[var(--bg-paper-soft)] text-[var(--ink-primary)] border-[var(--border-strong)] hover:border-[var(--sage)]'
            "
            @click="toggleStageManual(me.id, stage.index)"
          >
            {{ stage.unlocked ? '✓ 已達成' : '標記完成' }}
          </button>
          <span
            v-else
            class="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
            :class="stage.unlocked ? 'bg-[var(--sage)] text-white' : 'bg-[var(--bg-paper-soft)] text-[var(--ink-muted)]'"
          >
            {{ stage.unlocked ? '已達成' : '前往中' }}
          </span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import { getGoalTypeConfig } from '~/config/goalTypes'
import { useWishcraftStore } from '~/composables/useWishcraftStore'
import { calculateMovingAverage } from '~/utils/movingAverage'
import { formatMetricCompact, formatMetricNumber } from '~/utils/formatMetric'
import { getLocalToday, isValidLocalDate } from '~/utils/seasonDate'

const { space, me, logMetric, logMilestoneNote, toggleStageManual } = useWishcraftStore()
const goalConfig = computed(() => getGoalTypeConfig(me.value.goalType))
const unlockedStageCount = computed(() => me.value.stages.filter(s => s.unlocked).length)
const isCumulativeGoal = computed(() => goalConfig.value.direction === 'up')

const milestoneNoteDate = ref(getLocalToday())
const milestoneNoteText = ref('')
const milestoneNoteLimit = ref(5)
const milestoneNotes = computed(() =>
  [...me.value.metricLogs]
    .filter(l => typeof l.note === 'string' && l.note.trim().length > 0)
    .sort((a, b) => b.date.localeCompare(a.date))
)
const visibleMilestoneNotes = computed(() => milestoneNotes.value.slice(0, milestoneNoteLimit.value))
const remainingMilestoneNotes = computed(() => Math.max(0, milestoneNotes.value.length - visibleMilestoneNotes.value.length))

function pickMilestoneNote(item: { date: string; note?: string }) {
  milestoneNoteDate.value = item.date
  milestoneNoteText.value = item.note || ''
}

async function submitMilestoneNote() {
  const trimmed = milestoneNoteText.value.trim()
  if (!trimmed || !isValidLocalDate(milestoneNoteDate.value)) return
  await logMilestoneNote(trimmed, milestoneNoteDate.value)
  milestoneNoteText.value = ''
}

const showDailyTable = ref(false)
const selectedRange = ref<'season' | '30' | 'all'>('season')
const rangeOptions = [
  { key: 'season' as const, label: '本季' },
  { key: '30' as const, label: '30天' },
  { key: 'all' as const, label: '全部' }
]

const backfillDate = ref(getLocalToday())
const backfillValue = ref(me.value.currentValue)

function submitBackfill() {
  if (!isValidLocalDate(backfillDate.value) || !Number.isFinite(backfillValue.value)) return
  logMetric(Number(backfillValue.value), backfillDate.value)
}

const fullMaSeries = computed(() => calculateMovingAverage(me.value.metricLogs, 7))
const fullChartSeries = computed(() =>
  fullMaSeries.value.map((row, idx, arr) => ({
    ...row,
    stepDelta: idx === 0 ? null : Math.round((row.raw - arr[idx - 1].raw) * 100) / 100
  }))
)

const chartSeries = computed(() => {
  const all = fullChartSeries.value
  if (selectedRange.value === 'season') {
    const start = space.value.seasonStartDate || ''
    const inSeason = start ? all.filter(r => r.date >= start) : all
    return inSeason.length ? inSeason : all
  }
  if (selectedRange.value === '30') return all.slice(-30)
  return all
})

const latestAvg = computed(() => (fullMaSeries.value.length ? fullMaSeries.value[fullMaSeries.value.length - 1].avg : me.value.currentValue))

const selectedDate = ref<string>('')
watch(
  chartSeries,
  list => {
    if (list.length && !list.some(d => d.date === selectedDate.value)) {
      selectedDate.value = list[list.length - 1].date
    }
  },
  { immediate: true }
)

const inspectedPoint = computed(() => chartSeries.value.find(d => d.date === selectedDate.value) || chartSeries.value[chartSeries.value.length - 1] || null)

function formatTickValue(val: number): string {
  return formatMetricCompact(val)
}

const chartBounds = computed(() => {
  const list = chartSeries.value
  if (!list.length) return { min: 0, max: 1, span: 1 }
  const vals = list.map(d => d.raw)
  const rawMin = Math.min(...vals)
  const rawMax = Math.max(...vals)
  const rawSpan = rawMax - rawMin
  const pad = rawSpan === 0 ? Math.max(0.5, Math.abs(rawMax) * 0.1) : Math.max(0.2, rawSpan * 0.18)
  const min = isCumulativeGoal.value ? Math.max(0, rawMin - pad) : rawMin - pad
  const max = rawMax + pad
  return { min, max, span: Math.max(0.2, max - min) }
})

const yAxisTicks = computed(() => {
  const { min, max } = chartBounds.value
  const mid = (min + max) / 2
  return [
    { y: 24, label: formatTickValue(max) },
    { y: 80, label: formatTickValue(mid) },
    { y: 136, label: formatTickValue(min) }
  ]
})

const chartPoints = computed(() => {
  const list = chartSeries.value
  if (!list.length) return []
  const { min, span } = chartBounds.value

  return list.map((d, idx) => {
    const x = list.length === 1 ? 195 : 48 + (idx / (list.length - 1)) * 296
    const rawY = 136 - ((d.raw - min) / span) * 112
    const avgY = 136 - ((d.avg - min) / span) * 112
    return { ...d, x, rawY, avgY }
  })
})

const selectedChartPt = computed(() => chartPoints.value.find(p => p.date === selectedDate.value) || null)

const avgPath = computed(() => {
  if (!chartPoints.value.length) return ''
  return chartPoints.value.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.avgY.toFixed(1)}`).join(' ')
})

const rawPath = computed(() => {
  if (!chartPoints.value.length) return ''
  return chartPoints.value.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.rawY.toFixed(1)}`).join(' ')
})

const rawAreaPath = computed(() => {
  const pts = chartPoints.value
  if (pts.length < 2) return ''
  const line = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.rawY.toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1]
  const first = pts[0]
  return `${line} L ${last.x.toFixed(1)} 136 L ${first.x.toFixed(1)} 136 Z`
})

const reversedDailyRows = computed(() => [...fullChartSeries.value].reverse())
</script>
