export function formatLocalDate(dt = new Date()): string {
  const yy = dt.getFullYear()
  const mm = String(dt.getMonth() + 1).padStart(2, '0')
  const dd = String(dt.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

export function getLocalToday(now = new Date()): string {
  return formatLocalDate(now)
}

export function addDaysToDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  dt.setDate(dt.getDate() + days)
  return formatLocalDate(dt)
}

export function getDaysBetween(fromDateStr: string, toDateStr: string): number {
  const [y1, m1, d1] = fromDateStr.split('-').map(Number)
  const [y2, m2, d2] = toDateStr.split('-').map(Number)
  const t1 = new Date(y1, (m1 || 1) - 1, d1 || 1).getTime()
  const t2 = new Date(y2, (m2 || 1) - 1, d2 || 1).getTime()
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24))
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
  const presets: SeasonDurationPreset[] = [
    { label: '30 天短衝', date: addDaysToDate(startDate, 30) },
    { label: '60 天', date: addDaysToDate(startDate, 60) },
    { label: '90 天一季', date: addDaysToDate(startDate, 90) }
  ]

  const year = startDate.slice(0, 4)
  const yearEnd = `${year}-12-31`
  const daysToYearEnd = getDaysBetween(startDate, yearEnd)
  if (daysToYearEnd > 0 && !presets.some(p => p.date === yearEnd)) {
    presets.push({ label: `到年底 (${yearEnd})`, date: yearEnd })
  }

  return presets
}
