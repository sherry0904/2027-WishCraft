export interface AnnualDuoTitle {
  badge: string
  title: string
  subtitle: string
}

export interface AnnualSeasonSnapshotInput {
  goalTitle: string
  goalType: 'weight_loss' | 'accumulate' | 'target_number' | 'milestone_only' | string
  startValue: number
  endValue: number
  targetValue?: number
  unit: string
  unlockedStages: number
}

export interface RematchGoalPreset {
  key: string
  goalTitle: string
  goalType: 'weight_loss' | 'accumulate' | 'target_number' | 'milestone_only'
  unit: string
  timesPlayed: number
  lastUnlockedStages: number
  badge: '進階再戰' | '續戰'
  suggestedStart: number
  suggestedTarget: number
}

export function buildGoalCanonicalKey(goalType: string, goalTitle: string, unit: string): string {
  const normTitle = (goalTitle || '').trim().toLowerCase().replace(/\s+/g, '') || '旅途目標'
  const normUnit = (unit || '').trim().toLowerCase()
  return `${goalType}::${normTitle}::${normUnit}`
}

/**
 * 從「目前本季 ＋ 過往賽季紀錄」（由新到舊）整理出不重複的「↻ 再次挑戰過往目標」快捷選項。
 * 與 summarizeAnnualPlayerSeasons 共用同一組 canonical key，保證再次挑戰時年底會精準合併統計。
 */
export function buildRematchGoalPresets(snapshotsNewestFirst: AnnualSeasonSnapshotInput[]): RematchGoalPreset[] {
  const map = new Map<string, { latest: AnnualSeasonSnapshotInput; count: number }>()
  for (const snap of snapshotsNewestFirst) {
    const title = (snap.goalTitle || '').trim()
    if (!title) continue
    const key = buildGoalCanonicalKey(snap.goalType, title, snap.unit)
    const existing = map.get(key)
    if (existing) {
      existing.count += 1
    } else {
      map.set(key, { latest: snap, count: 1 })
    }
  }

  const presets: RematchGoalPreset[] = []
  for (const [key, { latest, count }] of map.entries()) {
    const goalType = (
      ['weight_loss', 'accumulate', 'target_number', 'milestone_only'].includes(latest.goalType)
        ? latest.goalType
        : 'accumulate'
    ) as RematchGoalPreset['goalType']
    const unit = (latest.unit || '').trim()
    const rawTarget = typeof latest.targetValue === 'number' ? latest.targetValue : latest.endValue
    const span = Math.abs(rawTarget - latest.startValue)

    let suggestedStart = latest.endValue
    let suggestedTarget = rawTarget

    if (goalType === 'accumulate') {
      suggestedStart = 0
      suggestedTarget = Math.max(1, Math.round((span || rawTarget || 10) * 10) / 10)
    } else if (goalType === 'weight_loss') {
      suggestedStart = latest.endValue
      if (latest.endValue <= rawTarget) {
        const nextStep = Math.max(2, Math.round((span || 3) * 10) / 10)
        suggestedTarget = Math.max(1, Math.round((latest.endValue - nextStep) * 10) / 10)
      } else {
        suggestedTarget = rawTarget
      }
    } else if (goalType === 'target_number') {
      suggestedStart = latest.endValue
      if (latest.endValue >= rawTarget) {
        const nextStep = Math.max(1, Math.round((span || 10) * 10) / 10)
        suggestedTarget = Math.round((latest.endValue + nextStep) * 10) / 10
      } else {
        suggestedTarget = rawTarget
      }
    }

    presets.push({
      key,
      goalTitle: latest.goalTitle.trim(),
      goalType,
      unit,
      timesPlayed: count,
      lastUnlockedStages: latest.unlockedStages || 0,
      badge: (latest.unlockedStages || 0) >= 5 ? '進階再戰' : '續戰',
      suggestedStart,
      suggestedTarget
    })
  }
  return presets
}

export interface AnnualPlayerSummary {
  mode: 'numeric' | 'multi'
  headline: string
  detail: string
  detailShort: string
  highlights: string[]
  seasonsCount: number
  distinctGoalsCount: number
  unlockedStages: number
}

export interface AnnualPosterPlayer {
  name: string
  color: string
  avatarImage?: string
  headline: string
  detail: string
  highlights?: string[]
  unlockedStages?: number
}

/**
 * 跨季目標歸納邏輯（核心原則：必須「目標名稱 + 單位 + 目標類型」皆一致才合併）：
 * - 避免「跑步 km」與「騎腳踏車 km」因單位相同而被錯誤加總
 * - 5 季中若有 2 季同為「閱讀 本」，會自動合併成「閱讀 +22 本（2季）」，其餘 3 季各自獨立呈現
 */
export function summarizeAnnualPlayerSeasons(snapshots: AnnualSeasonSnapshotInput[]): AnnualPlayerSummary {
  const totalUnlockedStages = snapshots.reduce((acc, s) => acc + (s.unlockedStages || 0), 0)
  if (snapshots.length === 0) {
    return {
      mode: 'multi',
      headline: '尚無該年度賽季紀錄',
      detail: '—',
      detailShort: '—',
      highlights: [],
      seasonsCount: 0,
      distinctGoalsCount: 0,
      unlockedStages: 0
    }
  }

  interface GroupedGoal {
    key: string
    title: string
    goalType: string
    unit: string
    items: AnnualSeasonSnapshotInput[]
  }

  const groupMap = new Map<string, GroupedGoal>()
  for (const snap of snapshots) {
    const cleanTitle = (snap.goalTitle || '').trim() || '旅途目標'
    const cleanUnit = (snap.unit || '').trim()
    const key = buildGoalCanonicalKey(snap.goalType, cleanTitle, cleanUnit)
    const existing = groupMap.get(key)
    if (existing) {
      existing.items.push(snap)
    } else {
      groupMap.set(key, {
        key,
        title: cleanTitle,
        goalType: snap.goalType,
        unit: cleanUnit,
        items: [snap]
      })
    }
  }

  const groups = [...groupMap.values()]

  const formatDelta = (group: GroupedGoal): { delta: number; sign: string; isCumulative: boolean } => {
    const isCumulative = group.goalType === 'accumulate'
    const firstStart = group.items[0].startValue
    const latestEnd = group.items[group.items.length - 1].endValue
    const delta = isCumulative
      ? Math.round(group.items.reduce((acc, s) => acc + (s.endValue - s.startValue), 0) * 10) / 10
      : Math.round((latestEnd - firstStart) * 10) / 10
    const sign = delta > 0 ? '+' : ''
    return { delta, sign, isCumulative }
  }

  const formatNumber = (val: number) => val.toLocaleString('en-US', { maximumFractionDigits: 1 })

  // 情境 A：全年所有賽季都是「完全同一個數值目標」（同名＋同單位＋同類型）
  if (groups.length === 1 && groups[0].goalType !== 'milestone_only' && groups[0].unit) {
    const g = groups[0]
    const { delta, sign, isCumulative } = formatDelta(g)
    const firstStart = g.items[0].startValue
    const latestEnd = g.items[g.items.length - 1].endValue
    const detailShort =
      isCumulative && g.items.length > 1
        ? `${g.title} · 橫跨 ${g.items.length} 季累積`
        : `${g.title} · ${formatNumber(firstStart)} → ${formatNumber(latestEnd)} ${g.unit}`
    return {
      mode: 'numeric',
      headline: `${sign}${formatNumber(delta)} ${g.unit}`,
      detail: `${detailShort}（共解鎖 ${totalUnlockedStages} 站）`,
      detailShort,
      highlights: [detailShort],
      seasonsCount: snapshots.length,
      distinctGoalsCount: 1,
      unlockedStages: totalUnlockedStages
    }
  }

  // 情境 B：跨季換了不同目標（或包含純階段里程碑），依「目標名＋單位＋類型」分組呈現
  const orderedGroups = groups.slice().sort((a, b) => b.items.length - a.items.length)
  const highlights = orderedGroups.map(g => {
    const seasonTag = g.items.length > 1 ? `（${g.items.length}季）` : ''
    if (g.goalType === 'milestone_only' || !g.unit) {
      return `${g.title}${seasonTag}`
    }
    const { delta, sign } = formatDelta(g)
    return `${g.title} ${sign}${formatNumber(delta)} ${g.unit}${seasonTag}`
  })

  const headline =
    groups.length === 1
      ? `走過 ${snapshots.length} 季里程碑`
      : `走過 ${snapshots.length} 季 · ${groups.length} 項目標`

  const detailShort = highlights.join(' · ')
  return {
    mode: 'multi',
    headline,
    detail: `${detailShort}（共解鎖 ${totalUnlockedStages} 站）`,
    detailShort,
    highlights,
    seasonsCount: snapshots.length,
    distinctGoalsCount: groups.length,
    unlockedStages: totalUnlockedStages
  }
}

export interface AnnualPosterInput {
  year: string
  spaceName: string
  mapImage: string
  mapThemeName: string
  mapImages?: string[]
  mapThemeNames?: string[]
  totalSeasons: number
  seasonNames: string[]
  isWaitingForPartner: boolean
  playerA: AnnualPosterPlayer
  playerB?: AnnualPosterPlayer
  totalPostcards: number
  totalSideQuests: number
  totalInteractionCards: number
  totalFulfilledWishes: number
  totalUnlockedStages: number
  fulfilledWishTitles: string[]
  sharedWishFallback?: string
}

/**
 * 判斷今天是否落在「歲末年度回顧驚喜視窗」：
 * - 每年 12/20 ～ 12/31：送出當年度回顧
 * - 隔年 1/1 ～ 1/7：送出剛結束之前一年度回顧
 * 若該年份存在於 availableYears，回傳年份字串，否則回傳 null。
 */
export function getAnnualRecapSurpriseYear(todayIso: string, availableYears: string[]): string | null {
  const m = (todayIso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])

  let targetYear: string | null = null
  if (month === 12 && day >= 20) {
    targetYear = String(year)
  } else if (month === 1 && day <= 7) {
    targetYear = String(year - 1)
  }

  if (!targetYear) return null
  return availableYears.includes(targetYear) ? targetYear : null
}

/**
 * 依年度真實足跡自動頒發雙人趣味稱號（類似 Spotify Wrapped 性格卡）
 */
export function pickAnnualDuoTitle(stats: {
  totalSeasons: number
  totalPostcards: number
  totalSideQuests: number
  totalInteractionCards: number
  totalFulfilledWishes: number
  totalUnlockedStages: number
}): AnnualDuoTitle {
  if (stats.totalFulfilledWishes >= 3) {
    return {
      badge: 'WISH COLLECTORS',
      title: '圓夢收藏家',
      subtitle: '把說過的心願，一個一個變成真實的回憶'
    }
  }
  if (stats.totalPostcards >= 15) {
    return {
      badge: 'POSTCARD STORYTELLERS',
      title: '明信片情書大師',
      subtitle: '每一站都沒忘記寄出一句溫柔的打氣'
    }
  }
  if (stats.totalSideQuests + stats.totalInteractionCards >= 12) {
    return {
      badge: 'COZY ADVENTURERS',
      title: '默契支線探險隊',
      subtitle: '不只推進目標，更把日常玩成兩人的秘密基地'
    }
  }
  if (stats.totalUnlockedStages >= 8 || stats.totalSeasons >= 3) {
    return {
      badge: 'STEADY TRAILMATES',
      title: '並肩長跑拍檔',
      subtitle: '不疾不徐，用一整年的穩定步伐走出自己的風景'
    }
  }
  return {
    badge: 'FRESH TRAILBLAZERS',
    title: '溫柔啟程旅伴',
    subtitle: '跨出第一步，就是這趟旅程最棒的開始'
  }
}

function loadImageSafe(src?: string): Promise<HTMLImageElement | null> {
  if (!src || !import.meta.client) return Promise.resolve(null)
  return new Promise(resolve => {
    const img = new Image()
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous'
    }
    const timer = setTimeout(() => resolve(null), 5000)
    img.onload = () => {
      clearTimeout(timer)
      resolve(img)
    }
    img.onerror = () => {
      clearTimeout(timer)
      resolve(null)
    }
    img.src = src
  })
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let trimmed = text
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1)
  }
  return `${trimmed}…`
}

function drawCircularAvatar(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  cx: number,
  cy: number,
  radius: number,
  borderColor: string,
  fallbackLetter: string
) {
  // 外層奶油色保護環（讓頭像疊在風景圖邊緣時層次俐落、不混色）
  ctx.beginPath()
  ctx.arc(cx, cy, radius + 7, 0, Math.PI * 2)
  ctx.fillStyle = '#f8f2e4'
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.closePath()
  ctx.fillStyle = '#efe7d6'
  ctx.fill()
  ctx.clip()

  if (img && img.naturalWidth > 0) {
    const scale = Math.max((radius * 2) / img.naturalWidth, (radius * 2) / img.naturalHeight)
    const dw = img.naturalWidth * scale
    const dh = img.naturalHeight * scale
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh)
  } else {
    ctx.fillStyle = borderColor
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2)
    ctx.fillStyle = '#fcf9f2'
    ctx.font = `700 ${Math.round(radius * 0.9)}px "Nunito", "Zen Maru Gothic", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(fallbackLetter, cx, cy + 2)
  }
  ctx.restore()

  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.lineWidth = 5
  ctx.strokeStyle = borderColor
  ctx.stroke()
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  weight: number,
  maxPx: number,
  minPx: number,
  fontStack: string
) {
  let size = maxPx
  ctx.font = `${weight} ${size}px ${fontStack}`
  while (size > minPx && ctx.measureText(text).width > maxWidth) {
    size -= 0.5
    ctx.font = `${weight} ${size}px ${fontStack}`
  }
  ctx.fillText(text, x, y)
}

/**
 * 純前端 HTML5 Canvas 繪製 1080×1920（9:16）繪本風年度旅途紀念海報
 */
export async function renderAnnualRecapPosterDataUrl(input: AnnualPosterInput): Promise<string> {
  const W = 1080
  const H = 1920
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('瀏覽器不支援海報繪製')

  const fontStack = '"Nunito", "Zen Maru Gothic", "Noto Sans TC", -apple-system, sans-serif'
  const duoTitle = pickAnnualDuoTitle({
    totalSeasons: input.totalSeasons,
    totalPostcards: input.totalPostcards,
    totalSideQuests: input.totalSideQuests,
    totalInteractionCards: input.totalInteractionCards,
    totalFulfilledWishes: input.totalFulfilledWishes,
    totalUnlockedStages: input.totalUnlockedStages
  })

  const mapSrcList = (input.mapImages && input.mapImages.length > 0 ? input.mapImages : [input.mapImage]).slice(0, 3)
  const [loadedMaps, avatarA, avatarB] = await Promise.all([
    Promise.all(mapSrcList.map(src => loadImageSafe(src))),
    loadImageSafe(input.playerA.avatarImage),
    input.isWaitingForPartner ? Promise.resolve(null) : loadImageSafe(input.playerB?.avatarImage)
  ])
  const validMaps = loadedMaps.filter((m): m is HTMLImageElement => Boolean(m && m.naturalWidth > 0))

  // 1. 暖奶油手作紙感漸層底色 + 細膩點狀紙紋
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H)
  bgGrad.addColorStop(0, '#fcf8ee')
  bgGrad.addColorStop(0.55, '#f6efe0')
  bgGrad.addColorStop(1, '#ede2cc')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = 'rgba(120, 96, 68, 0.045)'
  for (let y = 24; y < H; y += 36) {
    for (let x = 24; x < W; x += 36) {
      ctx.beginPath()
      ctx.arc(x + ((y / 36) % 2) * 18, y, 2, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // 2. 雙層繪本明信片外框
  drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 44)
  ctx.strokeStyle = 'rgba(93, 76, 56, 0.22)'
  ctx.lineWidth = 3
  ctx.stroke()

  drawRoundedRect(ctx, 58, 58, W - 116, H - 116, 36)
  ctx.strokeStyle = 'rgba(93, 76, 56, 0.12)'
  ctx.setLineDash([10, 8])
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.setLineDash([])

  // 3. 頂部年份徽章與主標
  const pillW = 350
  drawRoundedRect(ctx, (W - pillW) / 2, 102, pillW, 52, 26)
  ctx.fillStyle = '#2d2a26'
  ctx.fill()
  ctx.fillStyle = '#fcf9f2'
  ctx.font = `800 21px ${fontStack}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`${input.year}  ANNUAL RECAP`, W / 2, 129)

  ctx.fillStyle = '#2d2a26'
  ctx.font = `900 54px ${fontStack}`
  ctx.fillText(`這一年，並肩走了 ${input.totalSeasons} 季`, W / 2, 210)

  const themeNames = input.mapThemeNames && input.mapThemeNames.length > 0 ? input.mapThemeNames : [input.mapThemeName]
  const headerSub =
    input.totalSeasons > 1 && themeNames.length > 1
      ? `足跡遍及 ${themeNames.slice(0, 3).join(' · ')}`
      : `${input.spaceName} · ${themeNames[0]}`
  ctx.fillStyle = '#686055'
  ctx.font = `700 25px ${fontStack}`
  ctx.fillText(truncateText(ctx, headerSub, W - 200), W / 2, 268)

  // 4. 3D 旅途風景插畫卡片（多季不同地圖時自動拼貼成風景長卷，完全不被文字遮擋）
  const heroX = 96
  const heroY = 316
  const heroW = W - 192
  const heroH = 380
  ctx.save()
  drawRoundedRect(ctx, heroX, heroY, heroW, heroH, 34)
  ctx.clip()

  if (validMaps.length >= 2) {
    const panelCount = validMaps.length
    const dividerW = 6
    const panelW = (heroW - dividerW * (panelCount - 1)) / panelCount
    validMaps.forEach((img, idx) => {
      const px = heroX + idx * (panelW + dividerW)
      ctx.save()
      ctx.beginPath()
      ctx.rect(px, heroY, panelW, heroH)
      ctx.clip()
      const scale = Math.max(panelW / img.naturalWidth, heroH / img.naturalHeight)
      const dw = img.naturalWidth * scale
      const dh = img.naturalHeight * scale
      ctx.drawImage(img, px + (panelW - dw) / 2, heroY - dh * 0.14, dw, dh)
      ctx.restore()
      if (idx > 0) {
        ctx.fillStyle = '#f8f2e4'
        ctx.fillRect(px - dividerW, heroY, dividerW, heroH)
      }
    })
  } else if (validMaps.length === 1) {
    const img = validMaps[0]
    const scale = Math.max(heroW / img.naturalWidth, heroH / img.naturalHeight)
    const dw = img.naturalWidth * scale
    const dh = img.naturalHeight * scale
    ctx.drawImage(img, heroX + (heroW - dw) / 2, heroY - dh * 0.14, dw, dh)
  } else {
    ctx.fillStyle = '#d9cbb3'
    ctx.fillRect(heroX, heroY, heroW, heroH)
  }

  // 底部極輕微暖影過渡，襯托頭像徽章
  const heroShade = ctx.createLinearGradient(0, heroY + heroH * 0.72, 0, heroY + heroH)
  heroShade.addColorStop(0, 'rgba(24, 27, 36, 0)')
  heroShade.addColorStop(1, 'rgba(24, 27, 36, 0.24)')
  ctx.fillStyle = heroShade
  ctx.fillRect(heroX, heroY, heroW, heroH)
  ctx.restore()

  drawRoundedRect(ctx, heroX, heroY, heroW, heroH, 34)
  ctx.strokeStyle = 'rgba(93, 76, 56, 0.26)'
  ctx.lineWidth = 4
  ctx.stroke()

  // 雙人頭像疊合在風景卡底緣正中央（與下方稱號保持充裕間距，完全不重疊）
  const avatarY = heroY + heroH
  if (input.isWaitingForPartner || !input.playerB) {
    drawCircularAvatar(ctx, avatarA, W / 2, avatarY, 50, input.playerA.color || '#d96b43', input.playerA.name.slice(0, 1))
  } else {
    drawCircularAvatar(ctx, avatarA, W / 2 - 44, avatarY, 50, input.playerA.color || '#d96b43', input.playerA.name.slice(0, 1))
    drawCircularAvatar(ctx, avatarB, W / 2 + 44, avatarY, 50, input.playerB.color || '#4a8db7', input.playerB.name.slice(0, 1))
  }

  // 年度雙人稱號區塊（清晰置於頭像下方奶油紙面上）
  ctx.textAlign = 'center'
  ctx.fillStyle = '#b97724'
  ctx.font = `800 21px ${fontStack}`
  ctx.fillText(`✦  ${duoTitle.badge}  ✦`, W / 2, avatarY + 86)

  ctx.fillStyle = '#2d2a26'
  ctx.font = `900 46px ${fontStack}`
  ctx.fillText(duoTitle.title, W / 2, avatarY + 138)

  ctx.fillStyle = '#686055'
  ctx.font = `700 24px ${fontStack}`
  ctx.fillText(truncateText(ctx, duoTitle.subtitle, heroW), W / 2, avatarY + 186)

  // 5. 雙人全年累積亮點卡（支援單目標大數字，或多目標分組條列＋底部獨立「共解鎖 X 站」膠囊）
  const cardTop = 918
  const cardH = 268
  const gap = 24
  const players = input.isWaitingForPartner || !input.playerB ? [input.playerA] : [input.playerA, input.playerB]
  const cardW = players.length === 1 ? heroW : (heroW - gap) / 2

  players.forEach((p, idx) => {
    const cx = heroX + idx * (cardW + gap)
    drawRoundedRect(ctx, cx, cardTop, cardW, cardH, 28)
    ctx.fillStyle = '#fcf9f2'
    ctx.fill()
    ctx.strokeStyle = 'rgba(93, 76, 56, 0.22)'
    ctx.lineWidth = 3
    ctx.stroke()

    // 頂部代表色細條
    drawRoundedRect(ctx, cx + 26, cardTop + 22, 52, 7, 4)
    ctx.fillStyle = p.color || '#d96b43'
    ctx.fill()

    ctx.textAlign = 'left'
    ctx.fillStyle = p.color || '#d96b43'
    ctx.font = `800 22px ${fontStack}`
    ctx.fillText(truncateText(ctx, `${p.name} · 全年累積`, cardW - 52), cx + 26, cardTop + 56)

    const multiLines = p.highlights && p.highlights.length > 1 ? p.highlights : null
    ctx.fillStyle = '#2d2a26'
    ctx.font = `900 ${multiLines ? 30 : 38}px ${fontStack}`
    ctx.fillText(truncateText(ctx, p.headline, cardW - 52), cx + 26, cardTop + 102)

    if (multiLines) {
      const visibleLines = multiLines.slice(0, 3)
      ctx.fillStyle = '#5c5347'
      ctx.font = `700 19px ${fontStack}`
      visibleLines.forEach((line, lineIdx) => {
        const suffix = lineIdx === 2 && multiLines.length > 3 ? `…（共${multiLines.length}項）` : ''
        const text = `• ${line}${suffix}`
        ctx.fillText(truncateText(ctx, text, cardW - 52), cx + 26, cardTop + 138 + lineIdx * 26)
      })
    } else {
      ctx.fillStyle = '#686055'
      ctx.font = `700 21px ${fontStack}`
      ctx.fillText(truncateText(ctx, p.detail, cardW - 52), cx + 26, cardTop + 154)
    }

    // 底部獨立解鎖站數徽章
    if (typeof p.unlockedStages === 'number') {
      const stageLabel = `共解鎖 ${p.unlockedStages} 站`
      ctx.font = `800 18px ${fontStack}`
      const badgeW = Math.min(cardW - 52, ctx.measureText(stageLabel).width + 28)
      drawRoundedRect(ctx, cx + 26, cardTop + cardH - 48, badgeW, 32, 16)
      ctx.fillStyle = '#f2ead9'
      ctx.fill()
      ctx.fillStyle = '#5d5347'
      ctx.fillText(stageLabel, cx + 40, cardTop + cardH - 31)
    }
  })

  // 6. 四宮格情感互動統計
  const statTop = 1210
  const statH = 152
  const statGap = 18
  const statW = (heroW - statGap * 3) / 4
  const statItems = [
    { label: '明信片', value: String(input.totalPostcards), color: '#d96b43' },
    { label: '支線回憶', value: String(input.totalSideQuests), color: '#4a8db7' },
    { label: '互動卡', value: String(input.totalInteractionCards), color: '#e59a24' },
    { label: '心願實現', value: String(input.totalFulfilledWishes), color: '#4f8a6e' }
  ]

  statItems.forEach((item, idx) => {
    const sx = heroX + idx * (statW + statGap)
    drawRoundedRect(ctx, sx, statTop, statW, statH, 26)
    ctx.fillStyle = '#fcf9f2'
    ctx.fill()
    ctx.strokeStyle = 'rgba(93, 76, 56, 0.2)'
    ctx.lineWidth = 2.5
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.fillStyle = item.color
    ctx.font = `900 46px ${fontStack}`
    ctx.fillText(item.value, sx + statW / 2, statTop + 66)

    ctx.fillStyle = '#686055'
    ctx.font = `700 22px ${fontStack}`
    ctx.fillText(item.label, sx + statW / 2, statTop + 118)
  })

  // 7. 旅途篇章 ＋ 圓夢慶功心願卡（上下分層，底部留足呼吸感不貼邊）
  const wishTop = 1384
  const wishH = 272
  drawRoundedRect(ctx, heroX, wishTop, heroW, wishH, 30)
  ctx.fillStyle = '#fcf9f2'
  ctx.fill()
  ctx.strokeStyle = 'rgba(93, 76, 56, 0.22)'
  ctx.lineWidth = 3
  ctx.stroke()

  // 上半部：本年度走過的篇章膠囊
  ctx.textAlign = 'left'
  ctx.fillStyle = '#8b6f4e'
  ctx.font = `800 22px ${fontStack}`
  ctx.fillText('✦  本年度旅途篇章', heroX + 34, wishTop + 42)

  const chapters = input.seasonNames.length > 0 ? input.seasonNames : [input.spaceName]
  const visibleChapters = chapters.slice(0, 3)
  let chipX = heroX + 34
  const chipY = wishTop + 62
  const maxChipRight = heroX + heroW - 34
  ctx.font = `700 20px ${fontStack}`
  visibleChapters.forEach((name, idx) => {
    const rawLabel = `S${idx + 1} · ${name}`
    const maxW = Math.min(270, maxChipRight - chipX - 16)
    if (maxW < 90) return
    const fitted = truncateText(ctx, rawLabel, maxW - 28)
    const cw = ctx.measureText(fitted).width + 28
    drawRoundedRect(ctx, chipX, chipY, cw, 38, 19)
    ctx.fillStyle = '#f2ead9'
    ctx.fill()
    ctx.fillStyle = '#474037'
    ctx.fillText(fitted, chipX + 14, chipY + 20)
    chipX += cw + 10
  })
  if (chapters.length > 3 && chipX + 76 <= maxChipRight) {
    const moreLabel = `+${chapters.length - 3} 季`
    const mw = ctx.measureText(moreLabel).width + 24
    drawRoundedRect(ctx, chipX, chipY, mw, 38, 19)
    ctx.fillStyle = '#e7dcc5'
    ctx.fill()
    ctx.fillStyle = '#5d5347'
    ctx.fillText(moreLabel, chipX + 12, chipY + 20)
  }

  // 分隔線
  ctx.beginPath()
  ctx.moveTo(heroX + 34, wishTop + 118)
  ctx.lineTo(heroX + heroW - 34, wishTop + 118)
  ctx.strokeStyle = 'rgba(93, 76, 56, 0.14)'
  ctx.lineWidth = 2
  ctx.stroke()

  // 下半部：慶功心願清單（底部保留 36px 留白，不貼底線）
  ctx.fillStyle = '#4f8a6e'
  ctx.font = `800 22px ${fontStack}`
  ctx.fillText(
    input.fulfilledWishTitles.length > 0 ? '✓  這一年一起實現的心願' : '✦  正在一起奔赴的慶功心願',
    heroX + 34,
    wishTop + 150
  )

  const displayWishes =
    input.fulfilledWishTitles.length > 0
      ? input.fulfilledWishTitles.slice(0, 2)
      : [input.sharedWishFallback || '一起走完這趟雙人冒險，好好慶祝一場']

  displayWishes.forEach((wishText, idx) => {
    const wy = wishTop + 194 + idx * 42
    ctx.fillStyle = '#2d2a26'
    ctx.font = `700 25px ${fontStack}`
    const prefix = input.fulfilledWishTitles.length > 0 ? '●  ' : '○  '
    ctx.fillText(truncateText(ctx, `${prefix}${wishText}`, heroW - 68), heroX + 34, wy)
  })

  // 8. 底部郵戳印章落款（加大圓徑＋自動縮放字級，保證 WISHCRAFT 完整落在虛線圈內）
  const stampY = 1744
  ctx.beginPath()
  ctx.arc(W / 2, stampY, 60, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(217, 107, 67, 0.55)'
  ctx.lineWidth = 4
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(W / 2, stampY, 50, 0, Math.PI * 2)
  ctx.setLineDash([6, 5])
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.setLineDash([])

  ctx.textAlign = 'center'
  ctx.fillStyle = '#d96b43'
  drawFittedText(ctx, 'WISHCRAFT', W / 2, stampY - 12, 82, 900, 14.5, 11, fontStack)
  ctx.font = `800 22px ${fontStack}`
  ctx.fillText(input.year, W / 2, stampY + 16)

  ctx.fillStyle = '#9a9082'
  ctx.font = `700 20px ${fontStack}`
  ctx.fillText('各自努力，在同一張地圖上並肩前行', W / 2, 1832)

  return canvas.toDataURL('image/png')
}
