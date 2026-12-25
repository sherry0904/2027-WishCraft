import type { GoalType } from '~/types/wishcraft'

export type MetricInputMode = 'delta' | 'total'

export function roundMetricValue(value: number): number {
  return Math.round(value * 100) / 100
}

export function getDefaultMetricInputMode(goalType: GoalType): MetricInputMode {
  return goalType === 'numeric_up' ? 'delta' : 'total'
}

export function buildMetricInputModeStorageKey(params: {
  spaceId?: string | null
  userId?: string | null
  travelerId: string
  goalType: GoalType
}): string {
  const spacePart = params.spaceId || 'local'
  const actorPart = params.userId || params.travelerId || 'A'
  return `wishcraft:metric-input-mode:${spacePart}:${actorPart}:${params.goalType}`
}

export function resolveMetricInputMode(
  goalType: GoalType,
  storedValue?: string | null
): MetricInputMode {
  if (storedValue === 'delta' || storedValue === 'total') {
    return storedValue
  }
  return getDefaultMetricInputMode(goalType)
}

export function computeMetricSubmission(params: {
  goalType: GoalType
  mode: MetricInputMode
  currentValue: number
  inputValue: number
}): { valid: boolean; nextValue: number; delta: number } {
  const current = Number.isFinite(params.currentValue) ? params.currentValue : 0
  const raw = Number(params.inputValue)

  if (!Number.isFinite(raw)) {
    return { valid: false, nextValue: roundMetricValue(current), delta: 0 }
  }

  if (params.mode === 'total') {
    if (raw < 0) {
      return { valid: false, nextValue: roundMetricValue(current), delta: 0 }
    }
    const nextValue = roundMetricValue(raw)
    return {
      valid: true,
      nextValue,
      delta: roundMetricValue(nextValue - current)
    }
  }

  // delta mode: require a strictly positive increment/decrement amount
  if (raw <= 0) {
    return { valid: false, nextValue: roundMetricValue(current), delta: 0 }
  }

  if (params.goalType === 'weight_loss') {
    const nextValue = roundMetricValue(Math.max(0, current - raw))
    return {
      valid: true,
      nextValue,
      delta: roundMetricValue(nextValue - current)
    }
  }

  const nextValue = roundMetricValue(current + raw)
  return {
    valid: true,
    nextValue,
    delta: roundMetricValue(raw)
  }
}
