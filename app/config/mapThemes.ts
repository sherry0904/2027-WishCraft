export type StationEffectType =
  | 'petals'
  | 'steam'
  | 'sparkles'
  | 'stars'
  | 'flag_firework'

export interface MapCoordinate {
  left: number
  top: number
}

export interface MapStationPinConfig {
  index: number
  name: string
  subtitle: string
  emoji: string
  left: number
  top: number
  accent: string
  borderAccent: string
  effect?: StationEffectType
  /** 特效相對站點圓圈的微調位置（單位 px），不同風景可依地標微調 */
  effectOffset?: { x: number; y: number }
}

export interface MapThemeConfig {
  id: string
  name: string
  description: string
  image: string
  /** 0% 到 100% 沿路均勻取樣的座標點 */
  waypoints: MapCoordinate[]
  /** 起點與 5 個階段站點的地景名稱、配色、座標與通用特效設定（單一真相） */
  stationPins: MapStationPinConfig[]
}

/**
 * 集中式冒險地圖主題註冊表（資料驅動）：
 * 未來新增同風格不同風景（如海島燈塔、櫻花鐵道、沙漠星空）時，
 * 只需在此新增一筆設定，地景名稱、配色、走路動畫、雙人彩蛋、明信片郵戳與站點特效皆自動套用。
 */
export const MAP_THEMES: Record<string, MapThemeConfig> = {
  fresh: {
    id: 'fresh',
    name: '森林雪山秘境',
    description: '療癒微縮 3D 模型風：營地 → 晨霧松林 → 溪畔木屋 → 秘境溫泉 → 星空觀景台 → 雪頂終點',
    image: '/images/journey-map-fresh.jpg',
    waypoints: [
      { left: 69.4, top: 84 },
      { left: 68.3, top: 80 },
      { left: 63.8, top: 78 },
      { left: 55.4, top: 76 },
      { left: 46.2, top: 74 },
      { left: 41.1, top: 72 },
      { left: 39.9, top: 70 },
      { left: 41.1, top: 68 },
      { left: 45.8, top: 66 },
      { left: 53.9, top: 64 },
      { left: 62.2, top: 62 },
      { left: 66.9, top: 60 },
      { left: 68.3, top: 58 },
      { left: 67.8, top: 56 },
      { left: 63.4, top: 54 },
      { left: 56.1, top: 52 },
      { left: 46.9, top: 50 },
      { left: 41.1, top: 48 },
      { left: 37.2, top: 46 },
      { left: 37.8, top: 44 },
      { left: 41.4, top: 42 },
      { left: 47.4, top: 40 },
      { left: 54.3, top: 38 },
      { left: 58.1, top: 36 },
      { left: 58.2, top: 34 },
      { left: 55.4, top: 32 },
      { left: 49.3, top: 30 },
      { left: 43.1, top: 28 },
      { left: 40.3, top: 26 },
      { left: 47.5, top: 23.5 },
      { left: 54.0, top: 21.5 }
    ],
    stationPins: [
      {
        index: 0,
        name: '啟程營地',
        subtitle: '出發！溫柔對待自己的第一天',
        emoji: '⛺',
        left: 54,
        top: 84,
        accent: '#4f8a6e',
        borderAccent: '#4f8a6e'
      },
      {
        index: 1,
        name: '晨霧松林',
        subtitle: '第 1 階段 · 建立舒服的節奏',
        emoji: '🌲',
        left: 77,
        top: 65.5,
        accent: '#5b9a72',
        borderAccent: '#5b9a72',
        effect: 'petals',
        effectOffset: { x: 0, y: -14 }
      },
      {
        index: 2,
        name: '溪畔木屋',
        subtitle: '第 2 階段 · 身體開始覺得輕盈',
        emoji: '🏡',
        left: 21,
        top: 53,
        accent: '#4a8db7',
        borderAccent: '#4a8db7',
        effect: 'steam',
        effectOffset: { x: -4, y: -22 }
      },
      {
        index: 3,
        name: '秘境溫泉',
        subtitle: '第 3 階段 · 突破停滯、穩穩前進',
        emoji: '♨️',
        left: 79,
        top: 41,
        accent: '#d96b43',
        borderAccent: '#d96b43',
        effect: 'sparkles',
        effectOffset: { x: 4, y: -14 }
      },
      {
        index: 4,
        name: '星空觀景台',
        subtitle: '第 4 階段 · 習慣已經變成日常',
        emoji: '🔥',
        left: 25,
        top: 30,
        accent: '#e59a24',
        borderAccent: '#e59a24',
        effect: 'stars',
        effectOffset: { x: 2, y: -20 }
      },
      {
        index: 5,
        name: '雪頂終點',
        subtitle: '終點站 · 一起實現年度大心願',
        emoji: '🏔️',
        left: 63,
        top: 24.5,
        accent: '#8d6cab',
        borderAccent: '#8d6cab',
        effect: 'flag_firework',
        effectOffset: { x: 0, y: -24 }
      }
    ]
  },
  classic: {
    id: 'classic',
    name: '經典手繪山林',
    description: '溫暖手繪筆觸的雙人登山路線',
    image: '/images/journey-map.jpg',
    waypoints: [
      { left: 48, top: 76 },
      { left: 63, top: 73 },
      { left: 64, top: 68 },
      { left: 45, top: 60 },
      { left: 37, top: 53 },
      { left: 57, top: 47 },
      { left: 67, top: 41 },
      { left: 45, top: 36 },
      { left: 37, top: 31 },
      { left: 52, top: 25 },
      { left: 57, top: 21 }
    ],
    stationPins: [
      {
        index: 0,
        name: '啟程營地',
        subtitle: '出發！溫柔對待自己的第一天',
        emoji: '⛺',
        left: 54,
        top: 84,
        accent: '#4f8a6e',
        borderAccent: '#4f8a6e'
      },
      {
        index: 1,
        name: '晨霧松林',
        subtitle: '第 1 階段 · 建立舒服的節奏',
        emoji: '🌲',
        left: 72,
        top: 68,
        accent: '#5b9a72',
        borderAccent: '#5b9a72',
        effect: 'petals',
        effectOffset: { x: 0, y: -14 }
      },
      {
        index: 2,
        name: '溪畔木屋',
        subtitle: '第 2 階段 · 身體開始覺得輕盈',
        emoji: '🏡',
        left: 22,
        top: 53,
        accent: '#4a8db7',
        borderAccent: '#4a8db7',
        effect: 'steam',
        effectOffset: { x: 0, y: -22 }
      },
      {
        index: 3,
        name: '秘境溫泉',
        subtitle: '第 3 階段 · 突破停滯、穩穩前進',
        emoji: '♨️',
        left: 79,
        top: 41,
        accent: '#d96b43',
        borderAccent: '#d96b43',
        effect: 'sparkles',
        effectOffset: { x: 0, y: -14 }
      },
      {
        index: 4,
        name: '星空觀景台',
        subtitle: '第 4 階段 · 習慣已經變成日常',
        emoji: '🔥',
        left: 23,
        top: 31,
        accent: '#e59a24',
        borderAccent: '#e59a24',
        effect: 'stars',
        effectOffset: { x: 0, y: -20 }
      },
      {
        index: 5,
        name: '雪頂終點',
        subtitle: '終點站 · 一起實現年度大心願',
        emoji: '🏔️',
        left: 58,
        top: 25,
        accent: '#8d6cab',
        borderAccent: '#8d6cab',
        effect: 'flag_firework',
        effectOffset: { x: 0, y: -24 }
      }
    ]
  }
}

export const MAP_THEME_LIST: MapThemeConfig[] = Object.values(MAP_THEMES)

export function getMapTheme(themeId: string | undefined): MapThemeConfig {
  if (themeId && MAP_THEMES[themeId]) return MAP_THEMES[themeId]
  return MAP_THEMES.fresh
}

export function getThemeStation(themeId: string | undefined, stationIndex: number): MapStationPinConfig {
  const theme = getMapTheme(themeId)
  return theme.stationPins.find(s => s.index === stationIndex) || theme.stationPins[0]
}

/**
 * 依進度百分比（0..100）在指定主題路徑上插值計算座標
 */
export function interpolateThemePoint(
  theme: MapThemeConfig,
  progress: number,
  lateralShift = 0,
  verticalShift = 0
): MapCoordinate {
  const waypoints = theme.waypoints
  const clamped = Math.max(0, Math.min(100, progress))
  const scaled = (clamped / 100) * (waypoints.length - 1)
  const idx = Math.min(waypoints.length - 2, Math.floor(scaled))
  const t = scaled - idx
  const p0 = waypoints[idx]
  const p1 = waypoints[idx + 1]
  return {
    left: Math.max(14, Math.min(86, p0.left + (p1.left - p0.left) * t + lateralShift)),
    top: Math.max(19, Math.min(84, p0.top + (p1.top - p0.top) * t + verticalShift))
  }
}

/**
 * 計算路徑在該進度位置的前進方向（true 表示道路往左彎，角色應面向左）
 */
export function isTrailHeadingLeft(theme: MapThemeConfig, progress: number): boolean {
  const pPrev = interpolateThemePoint(theme, Math.max(0, progress - 1.5))
  const pNext = interpolateThemePoint(theme, Math.min(100, progress + 1.5))
  return pNext.left < pPrev.left - 0.15
}
