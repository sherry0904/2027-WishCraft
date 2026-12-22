import { addDaysToDate, isValidLocalDate } from './seasonDate.ts'

export interface MovingAverageInput {
  date: string
  value: number
}

export interface MovingAveragePoint {
  date: string
  raw: number
  avg: number
}

/**
 * 計算真正的 N 個日曆天內移動平均（預設 7 天：含當日往前 6 天，即 [date - 6d, date]）。
 * 若中間漏記數日，超過時間窗的舊紀錄不會被拉進來稀釋當下趨勢。
 */
export function calculateMovingAverage(logs: MovingAverageInput[], windowDays = 7): MovingAveragePoint[] {
  const safeWindow = Math.max(1, Math.floor(windowDays))
  const sorted = [...logs]
    .filter(entry => isValidLocalDate(entry.date) && Number.isFinite(entry.value))
    .sort((a, b) => a.date.localeCompare(b.date))

  return sorted.map((entry, idx) => {
    const windowStart = addDaysToDate(entry.date, -(safeWindow - 1))
    let sum = 0
    let count = 0
    for (let i = idx; i >= 0; i--) {
      const candidate = sorted[i]
      if (candidate.date < windowStart) break
      sum += candidate.value
      count++
    }
    const avg = count > 0 ? sum / count : entry.value
    return {
      date: entry.date,
      raw: entry.value,
      avg: Math.round(avg * 100) / 100
    }
  })
}
