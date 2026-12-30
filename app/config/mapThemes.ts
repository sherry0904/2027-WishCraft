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
  /** 該地圖主題專屬的站點地景名稱（地圖彈窗、慶賀卡與明信片郵戳統一來源） */
  name: string
  /** 該站點簡短副標 */
  subtitle: string
  /** 站點代表圖示（慶賀卡與提醒使用） */
  emoji: string
  left: number
  top: number
  accent: string
  /** 站點配色（明信片副標與徽章強調色） */
  borderAccent: string
  effect?: StationEffectType
  /** 特效相對站點圓圈的微調位置（單位 px），不同風景可依地標微調 */
  effectOffset?: { x: number; y: number }
}

export interface MapThemeConfig {
  id: string
  name: string
  /** 簡短標籤（用於選地圖預覽卡） */
  badge: string
  description: string
  image: string
  /** 0% 到 100% 沿路均勻取樣的座標點 */
  waypoints: MapCoordinate[]
  /** 起點與 5 個階段站點的座標與通用特效設定 */
  stationPins: MapStationPinConfig[]
}

/**
 * 9:16 3D 軟黏土等角模型風 S 型道路共用的 31 個精準道路中心點
 * （已經逐張疊圖驗證，小旅人雙腳 100% 穩踩道路中央且山頂預留頂部 HUD 安全空間）
 */
const SHARED_ISOMETRIC_WAYPOINTS: MapCoordinate[] = [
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
]

/**
 * 集中式冒險地圖主題註冊表（資料驅動）：
 * 每一季於開季前可預覽並擇一鎖定，走路動畫、雙人彩蛋、6 個專屬地景郵戳與 5 種通用站點特效皆自動套用。
 */
export const MAP_THEMES: Record<string, MapThemeConfig> = {
  fresh: {
    id: 'fresh',
    name: '森林雪山秘境',
    badge: '山林・雪頂',
    description: '營地 → 松林 → 溪畔木屋 → 秘境溫泉 → 星空觀景台 → 雪頂終點',
    image: '/images/journey-map-fresh.jpg',
    waypoints: SHARED_ISOMETRIC_WAYPOINTS,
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
        subtitle: '第 2 階段 · 狀態開始覺得輕盈',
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
        subtitle: '終點站 · 一起實現本季慶功心願',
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
  island: {
    id: 'island',
    name: '海島燈塔步道',
    badge: '陽光・海岸',
    description: '沙灘營地 → 椰林步道 → 碧海木屋 → 珊瑚淺灣 → 懸崖咖啡台 → 海角燈塔',
    image: '/images/journey-map-island.jpg',
    waypoints: SHARED_ISOMETRIC_WAYPOINTS,
    stationPins: [
      {
        index: 0,
        name: '沙灘營地',
        subtitle: '吹著海風出發的第一天',
        emoji: '🏖️',
        left: 54,
        top: 84,
        accent: '#4f8a6e',
        borderAccent: '#4f8a6e'
      },
      {
        index: 1,
        name: '椰林步道',
        subtitle: '第 1 階段 · 踩出輕鬆的夏日步調',
        emoji: '🌴',
        left: 77,
        top: 65.5,
        accent: '#4f8a6e',
        borderAccent: '#4f8a6e',
        effect: 'petals',
        effectOffset: { x: 0, y: -14 }
      },
      {
        index: 2,
        name: '碧海木屋',
        subtitle: '第 2 階段 · 越走越清爽自在',
        emoji: '🏡',
        left: 21,
        top: 53,
        accent: '#3b8db8',
        borderAccent: '#3b8db8',
        effect: 'steam',
        effectOffset: { x: -4, y: -22 }
      },
      {
        index: 3,
        name: '珊瑚淺灣',
        subtitle: '第 3 階段 · 閃閃發光的里程碑',
        emoji: '🐚',
        left: 79,
        top: 41,
        accent: '#3b8db8',
        borderAccent: '#3b8db8',
        effect: 'sparkles',
        effectOffset: { x: 4, y: -14 }
      },
      {
        index: 4,
        name: '懸崖咖啡台',
        subtitle: '第 4 階段 · 喝口冰飲眺望海平線',
        emoji: '⛱️',
        left: 25,
        top: 30,
        accent: '#e59a24',
        borderAccent: '#e59a24',
        effect: 'stars',
        effectOffset: { x: 2, y: -20 }
      },
      {
        index: 5,
        name: '海角燈塔',
        subtitle: '終點站 · 點亮這趟海島冒險',
        emoji: '🗼',
        left: 63,
        top: 24.5,
        accent: '#d96b43',
        borderAccent: '#d96b43',
        effect: 'flag_firework',
        effectOffset: { x: 0, y: -24 }
      }
    ]
  },
  autumn: {
    id: 'autumn',
    name: '秋日楓葉鐵道',
    badge: '紅葉・鐵道',
    description: '楓葉小站 → 紅楓林道 → 紅橋木屋 → 銀杏茶亭 → 楓嶺鳥居 → 秋山展望塔',
    image: '/images/journey-map-autumn.jpg',
    waypoints: SHARED_ISOMETRIC_WAYPOINTS,
    stationPins: [
      {
        index: 0,
        name: '楓葉小站',
        subtitle: '搭上秋日列車，慢慢啟程',
        emoji: '🚉',
        left: 54,
        top: 84,
        accent: '#c7643b',
        borderAccent: '#c7643b'
      },
      {
        index: 1,
        name: '紅楓林道',
        subtitle: '第 1 階段 · 踩著落葉建立節奏',
        emoji: '🍁',
        left: 77,
        top: 65.5,
        accent: '#d96b43',
        borderAccent: '#d96b43',
        effect: 'petals',
        effectOffset: { x: 0, y: -14 }
      },
      {
        index: 2,
        name: '紅橋木屋',
        subtitle: '第 2 階段 · 越過小溪、腳步更穩',
        emoji: '🌉',
        left: 21,
        top: 53,
        accent: '#4a8db7',
        borderAccent: '#4a8db7',
        effect: 'steam',
        effectOffset: { x: -4, y: -22 }
      },
      {
        index: 3,
        name: '銀杏茶亭',
        subtitle: '第 3 階段 · 歇口氣喝杯熱茶再走',
        emoji: '🍵',
        left: 79,
        top: 41,
        accent: '#d49022',
        borderAccent: '#d49022',
        effect: 'sparkles',
        effectOffset: { x: 4, y: -14 }
      },
      {
        index: 4,
        name: '楓嶺鳥居',
        subtitle: '第 4 階段 · 離山頂風景只差一步',
        emoji: '⛩️',
        left: 25,
        top: 30,
        accent: '#c9533a',
        borderAccent: '#c9533a',
        effect: 'stars',
        effectOffset: { x: 2, y: -20 }
      },
      {
        index: 5,
        name: '秋山展望塔',
        subtitle: '終點站 · 飽覽整片秋日紅葉',
        emoji: '🏯',
        left: 63,
        top: 24.5,
        accent: '#8d6cab',
        borderAccent: '#8d6cab',
        effect: 'flag_firework',
        effectOffset: { x: 0, y: -24 }
      }
    ]
  },
  desert: {
    id: 'desert',
    name: '星空沙漠營地',
    badge: '暮光・綠洲',
    description: '綠洲帳篷 → 仙人掌石拱 → 沙丘土屋 → 熱氣球驛站 → 紅岩營火台 → 星空天文台',
    image: '/images/journey-map-desert.jpg',
    waypoints: SHARED_ISOMETRIC_WAYPOINTS,
    stationPins: [
      {
        index: 0,
        name: '綠洲帳篷',
        subtitle: '在月光與泉水旁出發',
        emoji: '⛺',
        left: 54,
        top: 84,
        accent: '#d96b43',
        borderAccent: '#d96b43'
      },
      {
        index: 1,
        name: '仙人掌石拱',
        subtitle: '第 1 階段 · 穿過石拱門踏出第一步',
        emoji: '🌵',
        left: 77,
        top: 65.5,
        accent: '#5b9a72',
        borderAccent: '#5b9a72',
        effect: 'petals',
        effectOffset: { x: 0, y: -14 }
      },
      {
        index: 2,
        name: '沙丘土屋',
        subtitle: '第 2 階段 · 綠洲小溪旁的溫暖補給',
        emoji: '🏜️',
        left: 21,
        top: 53,
        accent: '#4a8db7',
        borderAccent: '#4a8db7',
        effect: 'steam',
        effectOffset: { x: -4, y: -22 }
      },
      {
        index: 3,
        name: '熱氣球驛站',
        subtitle: '第 3 階段 · 準備乘風而上',
        emoji: '🎈',
        left: 79,
        top: 41,
        accent: '#e07a5f',
        borderAccent: '#e07a5f',
        effect: 'sparkles',
        effectOffset: { x: 4, y: -14 }
      },
      {
        index: 4,
        name: '紅岩營火台',
        subtitle: '第 4 階段 · 圍著營火仰望星河',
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
        name: '星空天文台',
        subtitle: '終點站 · 一起見證滿天星斗',
        emoji: '🔭',
        left: 63,
        top: 24.5,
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
 * 沿主題道路點陣列做等距線性插值（輸入 0~100%，輸出精準道路中心百分比座標）
 */
export function interpolateThemePoint(theme: MapThemeConfig, progress: number): MapCoordinate {
  const pts = theme.waypoints
  if (!pts.length) return { left: 50, top: 50 }
  const clamped = Math.max(0, Math.min(100, progress))
  const exactIndex = (clamped / 100) * (pts.length - 1)
  const low = Math.floor(exactIndex)
  const high = Math.min(pts.length - 1, Math.ceil(exactIndex))
  const ratio = exactIndex - low
  const p1 = pts[low]
  const p2 = pts[high]
  return {
    left: p1.left + (p2.left - p1.left) * ratio,
    top: p1.top + (p2.top - p1.top) * ratio
  }
}

/**
 * 判斷小旅人在目前道路切線上是否正朝左前方行進（用於自動水平翻轉面向）
 */
export function isTrailHeadingLeft(theme: MapThemeConfig, progress: number, goingBackward = false): boolean {
  const p0 = interpolateThemePoint(theme, Math.max(0, progress - 2))
  const p1 = interpolateThemePoint(theme, Math.min(100, progress + 2))
  const dx = goingBackward ? p0.left - p1.left : p1.left - p0.left
  return dx < -0.35
}
