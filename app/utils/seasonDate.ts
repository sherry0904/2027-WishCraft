const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const MIN_SEASON_YEAR = 2000
const MAX_SEASON_YEAR = 2100
export const MAX_SEASON_SPAN_DAYS = 730

export function formatLocalDate(dt = new Date()): string {
  const yy = dt.getFullYear()
  const mm = String(dt.getMonth() + 1).padStart(2, '0')
  const dd = String(dt.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

export function getLocalToday(now = new Date()): string {
  return formatLocalDate(now)
}

export function isValidLocalDate(dateStr: string): boolean {
  if (typeof dateStr !== 'string' || !ISO_DATE_RE.test(dateStr)) return false
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false
  if (y < MIN_SEASON_YEAR || y > MAX_SEASON_YEAR) return false
  const dt = new Date(y, m - 1, d)
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
}

export function addDaysToDate(dateStr: string, days: number): string {
  const safeDate = isValidLocalDate(dateStr) ? dateStr : getLocalToday()
  const [y, m, d] = safeDate.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() + days)
  return formatLocalDate(dt)
}

export function getDaysBetween(fromDateStr: string, toDateStr: string): number {
  if (!isValidLocalDate(fromDateStr) || !isValidLocalDate(toDateStr)) return 0
  const [y1, m1, d1] = fromDateStr.split('-').map(Number)
  const [y2, m2, d2] = toDateStr.split('-').map(Number)
  const t1 = new Date(y1, m1 - 1, d1).getTime()
  const t2 = new Date(y2, m2 - 1, d2).getTime()
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24))
}

export interface SeasonDateValidation {
  valid: boolean
  days: number
  error: string
}

export function validateSeasonDateRange(startDate: string, endDate: string): SeasonDateValidation {
  if (!isValidLocalDate(startDate)) {
    return { valid: false, days: 0, error: '請選擇有效的開始日期' }
  }
  if (!isValidLocalDate(endDate)) {
    return { valid: false, days: 0, error: '請選擇有效的結束日期' }
  }
  const days = getDaysBetween(startDate, endDate)
  if (days <= 0) {
    return { valid: false, days, error: '結束日期需晚於開始日期' }
  }
  if (days > MAX_SEASON_SPAN_DAYS) {
    return { valid: false, days, error: `單季區間最多 ${MAX_SEASON_SPAN_DAYS} 天，較長目標建議拆成多季進行` }
  }
  return { valid: true, days, error: '' }
}

/**
 * 預設賽季結束日：固定依指定天數計算（不再強制綁定 12/31，讓跨年與 90 天完全獨立）。
 */
export function getSmartSeasonEndDate(startDate: string, presetDays = 90): string {
  return addDaysToDate(startDate, presetDays)
}

export interface SeasonDurationPreset {
  label: string
  date: string
}

/**
 * 產生不重複的賽季天數快選（30 天 / 60 天 / 90 天 + 獨立的年底 12/31 選項；仍可搭配自訂日期）。
 */
export function buildSeasonDurationPresets(startDate: string): SeasonDurationPreset[] {
  const safeStart = isValidLocalDate(startDate) ? startDate : getLocalToday()
  const presets: SeasonDurationPreset[] = [
    { label: '30 天短衝', date: addDaysToDate(safeStart, 30) },
    { label: '60 天', date: addDaysToDate(safeStart, 60) },
    { label: '90 天一季', date: addDaysToDate(safeStart, 90) }
  ]

  const year = safeStart.slice(0, 4)
  const yearEnd = `${year}-12-31`
  const daysToYearEnd = getDaysBetween(safeStart, yearEnd)
  if (daysToYearEnd > 0 && !presets.some(p => p.date === yearEnd)) {
    presets.push({ label: `到年底 (${yearEnd})`, date: yearEnd })
  }

  return presets
}
