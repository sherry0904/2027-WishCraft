/**
 * 格式化明信片左側站點地景標示（例：`起點 · 啟程營地`、`第 1 站 · 晨霧松林`）：
 * - 絕不改動互動卡使用的 `TRUTH ·` / `DARE ·` 前綴
 * - 以地圖上看得到的「起點／第 X 站」搭配主題地景名稱，讓玩家一眼對得上位置
 */
export function formatPostcardLocationLabel(params: {
  stationIndex: number
  postmarkLabel?: string
  fallbackLandmark?: string
}): string {
  const raw = (params.postmarkLabel || '').trim()
  if (raw.startsWith('TRUTH ·') || raw.startsWith('DARE ·')) {
    return raw
  }

  const prefix =
    !Number.isInteger(params.stationIndex) || params.stationIndex <= 0
      ? '起點'
      : `第 ${params.stationIndex} 站`

  const landmark = raw || (params.fallbackLandmark || '').trim()
  if (!landmark) return prefix
  if (landmark.startsWith('起點 ·') || /^第\s*\d+\s*站\s*·/.test(landmark)) {
    return landmark
  }
  return `${prefix} · ${landmark}`
}

/**
 * 解析明信片右側郵戳的跨年日期（YYYY-MM-DD → { year: '2026', monthDay: '12/29' }）
 */
export function parsePostcardStampDate(createdAt?: string): { year: string; monthDay: string } {
  const m = (createdAt || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) {
    return { year: String(new Date().getFullYear()), monthDay: '--/--' }
  }
  return { year: m[1], monthDay: `${m[2]}/${m[3]}` }
}
