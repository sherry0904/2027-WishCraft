export interface AnnualDuoTitle {
  badge: string
  title: string
  subtitle: string
}

export interface AnnualPosterPlayer {
  name: string
  color: string
  avatarImage?: string
  headline: string
  detail: string
}

export interface AnnualPosterInput {
  year: string
  spaceName: string
  mapImage: string
  mapThemeName: string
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
  ctx.lineWidth = 6
  ctx.strokeStyle = borderColor
  ctx.stroke()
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

  const [mapImg, avatarA, avatarB] = await Promise.all([
    loadImageSafe(input.mapImage),
    loadImageSafe(input.playerA.avatarImage),
    input.isWaitingForPartner ? Promise.resolve(null) : loadImageSafe(input.playerB?.avatarImage)
  ])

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
  const pillW = 360
  drawRoundedRect(ctx, (W - pillW) / 2, 108, pillW, 54, 27)
  ctx.fillStyle = '#2d2a26'
  ctx.fill()
  ctx.fillStyle = '#fcf9f2'
  ctx.font = `800 22px ${fontStack}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`${input.year}  ANNUAL RECAP`, W / 2, 136)

  ctx.fillStyle = '#2d2a26'
  ctx.font = `900 54px ${fontStack}`
  ctx.fillText(`這一年，並肩走了 ${input.totalSeasons} 季`, W / 2, 224)

  ctx.fillStyle = '#686055'
  ctx.font = `700 26px ${fontStack}`
  ctx.fillText(truncateText(ctx, `${input.spaceName} · ${input.mapThemeName}`, W - 200), W / 2, 282)

  // 4. 3D 旅途風景插畫卡片（圓角裁切＋雙人頭像疊合在底部中央）
  const heroX = 96
  const heroY = 338
  const heroW = W - 192
  const heroH = 420
  ctx.save()
  drawRoundedRect(ctx, heroX, heroY, heroW, heroH, 34)
  ctx.clip()
  if (mapImg && mapImg.naturalWidth > 0) {
    const scale = Math.max(heroW / mapImg.naturalWidth, heroH / mapImg.naturalHeight)
    const dw = mapImg.naturalWidth * scale
    const dh = mapImg.naturalHeight * scale
    ctx.drawImage(mapImg, heroX + (heroW - dw) / 2, heroY - dh * 0.14, dw, dh)
  } else {
    ctx.fillStyle = '#d9cbb3'
    ctx.fillRect(heroX, heroY, heroW, heroH)
  }
  const heroShade = ctx.createLinearGradient(0, heroY + heroH * 0.45, 0, heroY + heroH)
  heroShade.addColorStop(0, 'rgba(24, 27, 36, 0)')
  heroShade.addColorStop(1, 'rgba(24, 27, 36, 0.76)')
  ctx.fillStyle = heroShade
  ctx.fillRect(heroX, heroY, heroW, heroH)
  ctx.restore()

  drawRoundedRect(ctx, heroX, heroY, heroW, heroH, 34)
  ctx.strokeStyle = 'rgba(93, 76, 56, 0.28)'
  ctx.lineWidth = 4
  ctx.stroke()

  // 年度雙人稱號徽章（浮在風景卡底部）
  ctx.fillStyle = '#ffe28a'
  ctx.font = `800 22px ${fontStack}`
  ctx.textAlign = 'center'
  ctx.fillText(`✦  ${duoTitle.badge}  ✦`, W / 2, heroY + heroH - 102)

  ctx.fillStyle = '#ffffff'
  ctx.font = `900 44px ${fontStack}`
  ctx.fillText(duoTitle.title, W / 2, heroY + heroH - 52)

  // 雙人頭像疊合在風景卡底緣正中央
  const avatarY = heroY + heroH + 6
  if (input.isWaitingForPartner || !input.playerB) {
    drawCircularAvatar(ctx, avatarA, W / 2, avatarY, 54, input.playerA.color || '#d96b43', input.playerA.name.slice(0, 1))
  } else {
    drawCircularAvatar(ctx, avatarA, W / 2 - 44, avatarY, 54, input.playerA.color || '#d96b43', input.playerA.name.slice(0, 1))
    drawCircularAvatar(ctx, avatarB, W / 2 + 44, avatarY, 54, input.playerB.color || '#4a8db7', input.playerB.name.slice(0, 1))
  }

  ctx.fillStyle = '#686055'
  ctx.font = `700 24px ${fontStack}`
  ctx.textAlign = 'center'
  ctx.fillText(duoTitle.subtitle, W / 2, avatarY + 96)

  // 5. 雙人全年累積亮點卡
  const cardTop = 900
  const cardH = 228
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
    drawRoundedRect(ctx, cx + 26, cardTop + 26, 56, 8, 4)
    ctx.fillStyle = p.color || '#d96b43'
    ctx.fill()

    ctx.textAlign = 'left'
    ctx.fillStyle = p.color || '#d96b43'
    ctx.font = `800 24px ${fontStack}`
    ctx.fillText(truncateText(ctx, `${p.name} · 全年累積`, cardW - 56), cx + 26, cardTop + 68)

    ctx.fillStyle = '#2d2a26'
    ctx.font = `900 40px ${fontStack}`
    ctx.fillText(truncateText(ctx, p.headline, cardW - 56), cx + 26, cardTop + 128)

    ctx.fillStyle = '#686055'
    ctx.font = `700 22px ${fontStack}`
    ctx.fillText(truncateText(ctx, p.detail, cardW - 56), cx + 26, cardTop + 182)
  })

  // 6. 四宮格情感互動統計
  const statTop = 1164
  const statH = 166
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
    ctx.font = `900 50px ${fontStack}`
    ctx.fillText(item.value, sx + statW / 2, statTop + 74)

    ctx.fillStyle = '#686055'
    ctx.font = `700 23px ${fontStack}`
    ctx.fillText(item.label, sx + statW / 2, statTop + 128)
  })

  // 7. 圓夢慶功心願清單
  const wishTop = 1368
  const wishH = 290
  drawRoundedRect(ctx, heroX, wishTop, heroW, wishH, 30)
  ctx.fillStyle = '#fcf9f2'
  ctx.fill()
  ctx.strokeStyle = 'rgba(93, 76, 56, 0.22)'
  ctx.lineWidth = 3
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.fillStyle = '#4f8a6e'
  ctx.font = `800 25px ${fontStack}`
  ctx.fillText(
    input.fulfilledWishTitles.length > 0 ? '✓  這一年一起實現的心願' : '✦  正在一起奔赴的慶功心願',
    heroX + 34,
    wishTop + 56
  )

  const displayWishes =
    input.fulfilledWishTitles.length > 0
      ? input.fulfilledWishTitles.slice(0, 3)
      : [input.sharedWishFallback || '一起走完這趟雙人冒險，好好慶祝一場']

  displayWishes.forEach((wishText, idx) => {
    const wy = wishTop + 114 + idx * 60
    ctx.fillStyle = '#2d2a26'
    ctx.font = `700 27px ${fontStack}`
    const prefix = input.fulfilledWishTitles.length > 0 ? '●  ' : '○  '
    ctx.fillText(truncateText(ctx, `${prefix}${wishText}`, heroW - 68), heroX + 34, wy)
  })

  // 8. 底部郵戳印章落款
  const stampY = 1756
  ctx.beginPath()
  ctx.arc(W / 2, stampY, 54, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(217, 107, 67, 0.55)'
  ctx.lineWidth = 4
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(W / 2, stampY, 44, 0, Math.PI * 2)
  ctx.setLineDash([6, 5])
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.setLineDash([])

  ctx.textAlign = 'center'
  ctx.fillStyle = '#d96b43'
  ctx.font = `900 20px ${fontStack}`
  ctx.fillText('WISHCRAFT', W / 2, stampY - 10)
  ctx.font = `800 22px ${fontStack}`
  ctx.fillText(input.year, W / 2, stampY + 18)

  ctx.fillStyle = '#9a9082'
  ctx.font = `700 20px ${fontStack}`
  ctx.fillText('各自努力，在同一張地圖上並肩前行', W / 2, 1838)

  return canvas.toDataURL('image/png')
}
