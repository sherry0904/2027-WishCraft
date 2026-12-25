export interface MonthOption {
  key: string // YYYY-MM
  label: string // e.g. 2026年12月
  count: number
}

export function extractYearMonth(dateStr?: string | null): string | null {
  if (!dateStr) return null
  const match = /^(\d{4})-(\d{2})/.exec(dateStr.trim())
  return match ? `${match[1]}-${match[2]}` : null
}

export function formatYearMonthLabel(ym: string): string {
  const [year, month] = ym.split('-')
  return `${year}年${month}月`
}

/**
 * 動態整理有紀錄的月份清單（由新到舊、無月份數量上限）
 */
export function buildMonthOptions(dates: Array<string | undefined | null>): MonthOption[] {
  const counts = new Map<string, number>()
  for (const d of dates) {
    const ym = extractYearMonth(d)
    if (!ym) continue
    counts.set(ym, (counts.get(ym) || 0) + 1)
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, count]) => ({
      key,
      label: formatYearMonthLabel(key),
      count
    }))
}

export interface CompletedSideQuestEntry<Q, C> {
  kind: 'question' | 'challenge'
  id: string
  sortDate: string
  question?: Q
  challenge?: C
}

/**
 * 將已完成的問答與挑戰合併，依日期由新到舊交錯排序
 */
export function mergeCompletedSideQuests<
  Q extends { id: string; date: string; answeredAt?: { A?: string; B?: string } },
  C extends { id: string; date: string; submissions: { A?: { doneAt?: string }; B?: { doneAt?: string } } }
>(questions: Q[], challenges: C[]): CompletedSideQuestEntry<Q, C>[] {
  const items: CompletedSideQuestEntry<Q, C>[] = []

  for (const q of questions) {
    const dates = [q.date, q.answeredAt?.A, q.answeredAt?.B].filter((v): v is string => Boolean(v))
    const sortDate = dates.sort().pop() || q.date
    items.push({ kind: 'question', id: `q-${q.id}`, sortDate, question: q })
  }

  for (const c of challenges) {
    const dates = [c.date, c.submissions.A?.doneAt, c.submissions.B?.doneAt].filter((v): v is string => Boolean(v))
    const sortDate = dates.sort().pop() || c.date
    items.push({ kind: 'challenge', id: `c-${c.id}`, sortDate, challenge: c })
  }

  return items.sort((a, b) => b.sortDate.localeCompare(a.sortDate))
}

/**
 * 互動卡排序：待我回覆最優先，其次待對方回覆，其餘保留原本新到舊順序
 */
export function sortInteractionCards<
  T extends { replied: boolean; toId: 'A' | 'B' }
>(cards: T[], activePlayerId: 'A' | 'B'): T[] {
  const rank = (c: T) => {
    if (!c.replied && c.toId === activePlayerId) return 0
    if (!c.replied) return 1
    return 2
  }
  return [...cards].sort((a, b) => rank(a) - rank(b))
}
