export function addDaysToDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  dt.setDate(dt.getDate() + days)
  const yy = dt.getFullYear()
  const mm = String(dt.getMonth() + 1).padStart(2, '0')
  const dd = String(dt.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

export function getDaysBetween(fromDateStr: string, toDateStr: string): number {
  const [y1, m1, d1] = fromDateStr.split('-').map(Number)
  const [y2, m2, d2] = toDateStr.split('-').map(Number)
  const t1 = new Date(y1, (m1 || 1) - 1, d1 || 1).getTime()
  const t2 = new Date(y2, (m2 || 1) - 1, d2 || 1).getTime()
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24))
}

export function getSmartSeasonEndDate(startDate: string, presetDays = 90): string {
  const year = startDate.slice(0, 4)
  const yearEnd = `${year}-12-31`
  const daysToYearEnd = getDaysBetween(startDate, yearEnd)
  if (presetDays === 90 && daysToYearEnd > 0 && daysToYearEnd <= 110) {
    return yearEnd
  }
  return addDaysToDate(startDate, presetDays)
}
