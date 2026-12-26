import type { GoalType } from '~/types/wishcraft'

const fullNumberFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2
})

const compactWanFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2
})

/**
 * 完整數值格式化（加上千分位、去除多餘小數點尾零）
 * 適用：趨勢摘要卡、每日紀錄表、打卡預覽、抽屜副標
 */
export function formatMetricNumber(val: number): string {
  if (!Number.isFinite(val)) return '0'
  const rounded = Math.round(val * 100) / 100
  return fullNumberFormatter.format(Object.is(rounded, -0) ? 0 : rounded)
}

/**
 * 窄空間精簡數值格式化（滿 10,000 自動轉為「萬」、滿 1 億轉為「億」）
 * 適用：頂部 HUD 膠囊、地圖站點小牌、折線圖左側 Y 軸刻度
 */
export function formatMetricCompact(val: number): string {
  if (!Number.isFinite(val)) return '0'
  const abs = Math.abs(val)
  const sign = val < 0 ? '-' : ''
  if (abs >= 100_000_000) {
    const yi = Math.round((abs / 100_000_000) * 100) / 100
    return `${sign}${compactWanFormatter.format(yi)}億`
  }
  if (abs >= 10_000) {
    const wan = Math.round((abs / 10_000) * 100) / 100
    return `${sign}${compactWanFormatter.format(wan)}萬`
  }
  return formatMetricNumber(val)
}

/**
 * 依目標起終點差距自動決定「今日打卡」+/- 按鈕的步進量
 */
export function resolveMetricStepSize(params: {
  goalType: GoalType
  startValue: number
  targetValue: number
}): number {
  const start = Number(params.startValue)
  const target = Number(params.targetValue)
  const span = Number.isFinite(start) && Number.isFinite(target) ? Math.abs(target - start) : 0

  if (span >= 500_000) return 10_000
  if (span >= 50_000) return 1_000
  if (span >= 5_000) return 100
  if (span >= 500) return 10
  if (span >= 50) return 1
  if (params.goalType === 'weight_loss' || (span > 0 && span < 20)) return 0.1
  return 1
}
