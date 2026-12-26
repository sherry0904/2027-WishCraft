import type { GoalType, StageMilestone } from '~/types/wishcraft'
import { formatMetricCompact } from '../utils/formatMetric.ts'

export type GoalDirection = 'down' | 'up' | 'manual'
export type StageConditionKind = 'number' | 'text'

export interface GoalTypeConfig {
  id: GoalType
  label: string
  shortHint: string
  direction: GoalDirection
  usesNumericMetric: boolean
  stageConditionKind: StageConditionKind
  defaultInputMode: 'delta' | 'total'
  checkInHint: string
}

/**
 * 集中式目標類型註冊表（資料驅動）：
 * 未來新增或調整目標類型時，只需在此維護設定，設定頁按鈕、打卡卡與趨勢頁皆會自動套用。
 */
export const GOAL_TYPE_OPTIONS: GoalTypeConfig[] = [
  {
    id: 'weight_loss',
    label: '數值遞減',
    shortHint: '體重、還款、清待辦',
    direction: 'down',
    usesNumericMetric: true,
    stageConditionKind: 'number',
    defaultInputMode: 'total',
    checkInHint: '記錄數值推進地圖，微習慣累積積分換互動卡'
  },
  {
    id: 'numeric_up',
    label: '數值累積',
    shortHint: '里程、存款、閱讀量',
    direction: 'up',
    usesNumericMetric: true,
    stageConditionKind: 'number',
    defaultInputMode: 'delta',
    checkInHint: '記錄累積進度推進地圖，微習慣累積積分換互動卡'
  },
  {
    id: 'milestone_only',
    label: '階段任務',
    shortHint: '考證照、作品、技能',
    direction: 'manual',
    usesNumericMetric: false,
    stageConditionKind: 'text',
    defaultInputMode: 'total',
    checkInHint: '寫下今日進度或完成階段任務推進地圖，微習慣累積積分換互動卡'
  }
]

export function getGoalTypeConfig(goalType: GoalType): GoalTypeConfig {
  return GOAL_TYPE_OPTIONS.find(opt => opt.id === goalType) || GOAL_TYPE_OPTIONS[0]
}

export function roundStageNumber(val: number): number {
  return Math.round(val * 100) / 100
}

/**
 * 依目標類型與到達目標值產生一致的站點標籤
 */
export function formatStageTargetLabel(params: {
  goalType: GoalType
  targetValue: number
  unit: string
}): string {
  const cfg = getGoalTypeConfig(params.goalType)
  if (!cfg.usesNumericMetric) return ''
  const cleanUnit = (params.unit || '').trim()
  const formatted = formatMetricCompact(roundStageNumber(params.targetValue))
  return cleanUnit ? `${formatted} ${cleanUnit}` : formatted
}

/**
 * 依起終點均分計算 5 個階段的目標數值與標籤
 */
export function buildEvenlySpacedStages(params: {
  goalType: GoalType
  startValue: number
  targetValue: number
  unit: string
  stages: StageMilestone[]
}): StageMilestone[] {
  const cfg = getGoalTypeConfig(params.goalType)
  if (!cfg.usesNumericMetric) {
    return params.stages.map(st => ({ ...st }))
  }
  const count = Math.max(1, params.stages.length)
  const diff = (params.targetValue - params.startValue) / count
  return params.stages.map((st, idx) => {
    const stepVal = roundStageNumber(params.startValue + diff * (idx + 1))
    return {
      ...st,
      targetValue: stepVal,
      targetLabel: formatStageTargetLabel({
        goalType: params.goalType,
        targetValue: stepVal,
        unit: params.unit
      })
    }
  })
}
