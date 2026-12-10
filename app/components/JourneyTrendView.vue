<template>
  <div class="space-y-4">
    <!-- 本週旅途週報 -->
    <div class="atlas-card rounded-3xl p-5">
      <div class="flex items-start justify-between gap-3 mb-3.5">
        <div>
          <h2 class="text-sm font-black text-[var(--ink-primary)]">本週旅途週報</h2>
          <p class="text-[11px] text-[var(--ink-secondary)] mt-0.5">
            每週日回顧趨勢變化，順手調整下週節奏
          </p>
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-xl bg-[var(--ink-primary)] px-3 py-1.5 text-xs font-bold text-[var(--bg-paper)] cursor-pointer"
          @click="showWeeklyModal = true"
        >
          <span>查看週報</span>
          <ChevronRight class="h-3.5 w-3.5" />
        </button>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-2.5 text-center border border-[var(--border-warm)]">
          <div class="text-[10px] font-medium text-[var(--ink-muted)]">近 7 日變化</div>
          <div class="font-display text-sm font-bold text-[var(--sage)] mt-0.5">{{ weeklySummary.myDeltaLabel }}</div>
        </div>
        <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-2.5 text-center border border-[var(--border-warm)]">
          <div class="text-[10px] font-medium text-[var(--ink-muted)]">完成支線</div>
          <div class="font-display text-sm font-bold text-[var(--ink-primary)] mt-0.5">{{ weeklySummary.completedSideQuests }} 則</div>
        </div>
        <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-2.5 text-center border border-[var(--border-warm)]">
          <div class="text-[10px] font-medium text-[var(--ink-muted)]">剩餘充電</div>
          <div class="font-display text-sm font-bold text-[var(--amber)] mt-0.5">{{ weeklySummary.rechargeLeft }} 次</div>
        </div>
      </div>
    </div>

    <!-- 週報詳細彈窗 -->
    <Teleport to="body">
      <div
        v-if="showWeeklyModal"
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        @click.self="showWeeklyModal = false"
      >
        <div class="atlas-card w-full max-w-md rounded-3xl p-6 relative space-y-4">
          <button
            type="button"
            class="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-paper-soft)] text-[var(--ink-secondary)] cursor-pointer"
            @click="showWeeklyModal = false"
          >
            <X class="h-4 w-4" />
          </button>

          <div>
            <h3 class="text-base font-black text-[var(--ink-primary)]">本週雙人旅途結算</h3>
            <p class="text-xs text-[var(--ink-muted)] mt-0.5">檢視這週累積，微調下週難度</p>
          </div>

          <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-4 space-y-2.5 text-xs border border-[var(--border-warm)]">
            <div class="flex items-center justify-between">
              <span class="text-[var(--ink-secondary)]">{{ me.name }}（我）本週趨勢</span>
              <span class="font-bold text-[var(--sage)]">{{ weeklySummary.myDeltaLabel }}（進度 {{ me.mapProgress }}%）</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-[var(--ink-secondary)]">{{ partner.name }} 目前進度</span>
              <span class="font-bold" :style="{ color: partner.color }">{{ partner.currentValue }} {{ partner.unit }}（{{ partner.mapProgress }}%）</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-[var(--ink-secondary)]">累積明信片與支線</span>
              <span class="font-bold text-[var(--ink-primary)]">{{ weeklySummary.postcardsThisWeek }} 張 · {{ weeklySummary.completedSideQuests }} 則</span>
            </div>
          </div>

          <div class="rounded-2xl bg-[var(--sage-soft)] border border-[var(--sage)]/30 p-3.5 text-xs text-[var(--ink-primary)] leading-relaxed">
            如果這週有哪個微習慣讓你覺得勉強、想逃避，建議直接把門檻降一半；能舒服做 30 天的才是最好的習慣。
          </div>

          <button
            type="button"
            class="btn-tactile w-full rounded-2xl bg-[var(--sage)] py-3 text-xs font-bold text-white cursor-pointer"
            @click="showWeeklyModal = false; activeTab = 'settings'"
          >
            前往設定頁微調目標或額度
          </button>
        </div>
      </div>
    </Teleport>

    <!-- 完整互動體重／進度曲線（多區間＋點擊看單日數值＋每日明細表） -->
    <div class="atlas-card rounded-3xl p-5">
      <div class="flex items-start justify-between gap-2 mb-3">
        <div>
          <h2 class="text-base font-black text-[var(--ink-primary)]">{{ me.goalTitle }}</h2>
          <p class="text-[11px] text-[var(--ink-secondary)] mt-0.5">
            點選曲線上任意一天可細看單日原始紀錄與 7 日移動平均線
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
            {{ me.startValue }} <span class="text-[11px]">{{ me.unit }}</span>
          </div>
        </div>
        <div class="rounded-2xl bg-[var(--sage-soft)] p-2.5 text-center border border-[var(--sage)]/30">
          <div class="text-[10px] font-bold text-[var(--sage)]">目前 7日均線</div>
          <div class="font-display text-sm font-bold text-[var(--sage)]">
            {{ latestAvg }} <span class="text-[11px]">{{ me.unit }}</span>
          </div>
        </div>
        <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-2.5 text-center border border-[var(--border-warm)]">
          <div class="text-[10px] text-[var(--ink-muted)]">終點目標</div>
          <div class="font-display text-sm font-bold text-[var(--terracotta)]">
            {{ me.targetValue }} <span class="text-[11px]">{{ me.unit }}</span>
          </div>
        </div>
      </div>

      <!-- 選中單日的精確讀數條 -->
      <div
        v-if="inspectedPoint"
        class="mb-2.5 flex items-center justify-between rounded-xl bg-[var(--bg-paper-soft)] px-3 py-2 text-xs border border-[var(--border-strong)]"
      >
        <span class="font-display font-bold text-[var(--ink-primary)]">{{ inspectedPoint.date }}</span>
        <div class="flex items-center gap-3">
          <span class="text-[var(--ink-secondary)]">
            當日紀錄：<b class="font-display text-[var(--ink-primary)]">{{ inspectedPoint.raw }} {{ me.unit }}</b>
          </span>
          <span class="text-[var(--sage)]">
            7日均線：<b class="font-display">{{ inspectedPoint.avg }} {{ me.unit }}</b>
          </span>
        </div>
      </div>

      <!-- 互動式 SVG 雙線圖（虛線：每日原始紀錄，實線：7日移動平均） -->
      <div class="rounded-2xl bg-[var(--bg-paper-soft)] p-3 border border-[var(--border-warm)]">
        <svg viewBox="0 0 360 165" class="w-full h-auto overflow-visible">
          <line x1="16" y1="24" x2="344" y2="24" stroke="var(--border-warm)" stroke-dasharray="4 4" />
          <line x1="16" y1="80" x2="344" y2="80" stroke="var(--border-warm)" stroke-dasharray="4 4" />
          <line x1="16" y1="136" x2="344" y2="136" stroke="var(--border-warm)" stroke-dasharray="4 4" />

          <!-- 每日原始折線（細虛線，看得出每天真實波動） -->
          <path
            v-if="rawPath"
            :d="rawPath"
            fill="none"
            :stroke="me.color"
            stroke-width="1.5"
            stroke-dasharray="3 3"
            opacity="0.45"
          />

          <!-- 7日移動平均平滑實線 -->
          <path
            v-if="avgPath"
            :d="avgPath"
            fill="none"
            :stroke="me.color"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <!-- 選中日期的垂直定位線 -->
          <line
            v-if="selectedChartPt"
            :x1="selectedChartPt.x"
            y1="14"
            :x2="selectedChartPt.x"
            y2="146"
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
            <rect :x="pt.x - 10" y="12" width="20" height="140" fill="transparent" />
            <circle
              :cx="pt.x"
              :cy="pt.rawY"
              :r="selectedDate === pt.date ? 4.5 : 3"
              :fill="me.color"
              :opacity="selectedDate === pt.date ? 1 : 0.45"
            />
            <circle
              :cx="pt.x"
              :cy="pt.avgY"
              :r="selectedDate === pt.date ? 5.5 : 3"
              :fill="selectedDate === pt.date ? me.color : 'var(--bg-paper)'"
              :stroke="me.color"
              stroke-width="2"
            />
            <!-- 首尾日期標示 -->
            <text
              v-if="i === 0 || i === chartPoints.length - 1"
              :x="pt.x"
              y="158"
              :text-anchor="i === 0 ? 'start' : 'end'"
              font-size="9"
              fill="var(--ink-muted)"
            >
              {{ pt.date.slice(5) }}
            </text>
          </g>
        </svg>

        <div class="mt-2 flex items-center justify-between text-[10px] text-[var(--ink-muted)] px-1">
          <div class="flex items-center gap-3">
            <span class="inline-flex items-center gap-1">
              <span class="inline-block h-0.5 w-3 border-t border-dashed" :style="{ borderColor: me.color }" />
              每日原始數值
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="inline-block h-0.5 w-3 rounded" :style="{ backgroundColor: me.color }" />
              7 日平滑均線
            </span>
          </div>
          <span>共 {{ maSeries.length }} 筆紀錄</span>
        </div>
      </div>

      <!-- 展開每日體重明細＆補記過去日期 -->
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
              class="flex items-center justify-between px-3 py-2 text-xs"
              :class="selectedDate === row.date ? 'bg-[var(--bg-paper-soft)]' : ''"
              @click="selectedDate = row.date"
            >
              <span class="font-display font-medium text-[var(--ink-secondary)]">{{ row.date }}</span>
              <div class="flex items-center gap-3">
                <span class="font-display font-bold text-[var(--ink-primary)]">{{ row.raw }} {{ me.unit }}</span>
                <span class="font-display text-[11px] text-[var(--sage)] w-16 text-right">均 {{ row.avg }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 5 階段里程碑一覽 -->
    <div class="atlas-card rounded-3xl p-5">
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
          <span
            class="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
            :class="stage.unlocked ? 'bg-[var(--sage)] text-white' : 'bg-[var(--bg-paper-soft)] text-[var(--ink-muted)]'"
          >
            {{ stage.unlocked ? '已達成' : '前往中' }}
          </span>
        </div>
      </div>
    </div>

    <!-- 管理我的日常微習慣（預設快選＋自由自訂） -->
    <div class="atlas-card rounded-3xl p-5">
      <h3 class="text-sm font-black text-[var(--ink-primary)] mb-2">管理日常微習慣</h3>
      <p class="text-[11px] text-[var(--ink-muted)] mb-3">可直接點下方預設項目加入，或自行輸入微習慣</p>

      <!-- 預設微習慣快選膠囊 -->
      <div class="flex flex-wrap gap-1.5 mb-3">
        <button
          v-for="preset in quickHabitPresets"
          :key="preset.title"
          type="button"
          class="rounded-full bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] cursor-pointer"
          @click="addPresetHabit(preset)"
        >
          + {{ preset.title }}
        </button>
      </div>

      <div class="flex flex-wrap gap-2 mb-3">
        <input
          v-model="newHabitTitle"
          type="text"
          placeholder="新增微習慣（例如：睡前拉筋 5 分鐘）"
          class="flex-1 min-w-[180px] rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-3 py-2 text-xs text-[var(--ink-primary)]"
        />
        <select
          v-model="newHabitTier"
          class="rounded-xl bg-[var(--bg-paper-soft)] border border-[var(--border-warm)] px-2.5 py-2 text-xs text-[var(--ink-primary)]"
        >
          <option value="core">保底</option>
          <option value="bonus">加分</option>
        </select>
        <button
          type="button"
          class="btn-tactile rounded-xl bg-[var(--ink-primary)] px-3.5 py-2 text-xs font-bold text-[var(--bg-paper)] cursor-pointer"
          @click="handleAddHabit"
        >
          新增
        </button>
      </div>

      <div class="space-y-1.5">
        <div
          v-for="h in me.habits"
          :key="h.id"
          class="flex items-center justify-between rounded-xl bg-[var(--bg-paper-soft)] px-3 py-2 text-xs"
        >
          <span class="font-bold text-[var(--ink-primary)]">{{ h.title }}</span>
          <button
            type="button"
            class="text-[11px] text-[var(--ink-muted)] hover:text-[var(--terracotta)] cursor-pointer"
            @click="removeHabit(h.id)"
          >
            移除
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronDown, ChevronRight, X } from 'lucide-vue-next'
import { calculateMovingAverage, useWishcraftStore } from '~/composables/useWishcraftStore'

const { activeTab, me, partner, weeklySummary, logMetric, addHabit, removeHabit } = useWishcraftStore()

const showWeeklyModal = ref(false)
const showDailyTable = ref(false)
const selectedRange = ref<'14' | '30' | 'all'>('14')
const rangeOptions = [
  { key: '14' as const, label: '14天' },
  { key: '30' as const, label: '30天' },
  { key: 'all' as const, label: '全部' }
]

const todayIso = new Date().toISOString().slice(0, 10)
const backfillDate = ref(todayIso)
const backfillValue = ref(me.value.currentValue)

const newHabitTitle = ref('')
const newHabitTier = ref<'core' | 'bonus'>('core')

const quickHabitPresets: { title: string; tier: 'core' | 'bonus' }[] = [
  { title: '喝水 1800ml', tier: 'core' },
  { title: '吃滿滿蔬菜', tier: 'core' },
  { title: '飯後散步 10 分鐘', tier: 'core' },
  { title: '12 點前睡覺', tier: 'core' },
  { title: '睡前伸展 5 分鐘', tier: 'core' },
  { title: '運動 25 分鐘', tier: 'bonus' },
  { title: '閱讀 20 分鐘', tier: 'bonus' }
]

function addPresetHabit(preset: { title: string; tier: 'core' | 'bonus' }) {
  if (me.value.habits.some(h => h.title === preset.title)) return
  addHabit({
    title: preset.title,
    subtitle: preset.tier === 'core' ? '保底微習慣' : '狀態好加分',
    icon: '',
    tier: preset.tier
  })
}

function handleAddHabit() {
  if (!newHabitTitle.value.trim()) return
  addHabit({
    title: newHabitTitle.value,
    subtitle: newHabitTier.value === 'core' ? '保底微習慣' : '狀態好加分',
    icon: '',
    tier: newHabitTier.value
  })
  newHabitTitle.value = ''
}

function submitBackfill() {
  if (!backfillDate.value || !Number.isFinite(backfillValue.value)) return
  logMetric(Number(backfillValue.value), backfillDate.value)
}

const fullMaSeries = computed(() => calculateMovingAverage(me.value.metricLogs, 7))
const maSeries = computed(() => {
  const all = fullMaSeries.value
  if (selectedRange.value === '14') return all.slice(-14)
  if (selectedRange.value === '30') return all.slice(-30)
  return all
})

const latestAvg = computed(() => (fullMaSeries.value.length ? fullMaSeries.value[fullMaSeries.value.length - 1].avg : me.value.currentValue))

const selectedDate = ref<string>('')
watch(
  maSeries,
  list => {
    if (list.length && !list.some(d => d.date === selectedDate.value)) {
      selectedDate.value = list[list.length - 1].date
    }
  },
  { immediate: true }
)

const inspectedPoint = computed(() => maSeries.value.find(d => d.date === selectedDate.value) || maSeries.value[maSeries.value.length - 1] || null)

const chartPoints = computed(() => {
  const list = maSeries.value
  if (!list.length) return []
  const allVals = list.flatMap(d => [d.raw, d.avg])
  const min = Math.min(...allVals) - 0.5
  const max = Math.max(...allVals) + 0.5
  const span = Math.max(0.5, max - min)

  return list.map((d, idx) => {
    const x = list.length === 1 ? 180 : 20 + (idx / (list.length - 1)) * 320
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

const reversedDailyRows = computed(() => [...fullMaSeries.value].reverse())
</script>
