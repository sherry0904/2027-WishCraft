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

export interface MapNightGlow {
  left: number
  top: number
  color: string
  radius: number
}

export interface MapThemeConfig {
  id: string
  name: string
  /** 簡短標籤（用於選地圖預覽卡） */
  badge: string
  description: string
  image: string
  /** 夜間模式地標暖光光暈（隨各主題地標位置獨立設定） */
  nightGlows?: MapNightGlow[]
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
    nightGlows: [
      { left: 23, top: 28, color: 'rgba(255, 174, 66, 0.4)', radius: 28 },
      { left: 79, top: 39, color: 'rgba(255, 200, 110, 0.24)', radius: 24 }
    ],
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
    name: '蔚藍海島燈塔',
    badge: '陽光・海岸',
    description: '沙灘營地 → 貝殼果汁屋 → 椰影吊床 → 海景咖啡廳 → 落日觀景台 → 紅白燈塔',
    image: '/images/journey-map-island.jpg',
    nightGlows: [
      { left: 63, top: 18, color: 'rgba(255, 224, 130, 0.45)', radius: 26 },
      { left: 77, top: 47, color: 'rgba(255, 198, 120, 0.28)', radius: 22 }
    ],
    waypoints: [
      { left: 32, top: 81 },
      { left: 40, top: 81 },
      { left: 47, top: 81 },
      { left: 52, top: 79 },
      { left: 57, top: 77 },
      { left: 62, top: 75 },
      { left: 67, top: 74 },
      { left: 63, top: 72 },
      { left: 57, top: 70 },
      { left: 55, top: 67 },
      { left: 52, top: 64 },
      { left: 51, top: 61 },
      { left: 46, top: 58 },
      { left: 43, top: 57 },
      { left: 49, top: 55 },
      { left: 54, top: 53 },
      { left: 59, top: 51 },
      { left: 63, top: 49 },
      { left: 60, top: 46 },
      { left: 54, top: 44 },
      { left: 46, top: 43 },
      { left: 38, top: 43 },
      { left: 30, top: 42 },
      { left: 25, top: 40 },
      { left: 21, top: 38.5 },
      { left: 34, top: 36 },
      { left: 38, top: 34.5 },
      { left: 44, top: 33 },
      { left: 51, top: 31 },
      { left: 57, top: 29 },
      { left: 61, top: 27 }
    ],
    stationPins: [
      {
        index: 0,
        name: '陽光沙灘營地',
        subtitle: '出發！迎著海風跨出第一步',
        emoji: '⛱️',
        left: 25,
        top: 84,
        accent: '#2c8fb5',
        borderAccent: '#2c8fb5'
      },
      {
        index: 1,
        name: '貝殼果汁木棧屋',
        subtitle: '第 1 階段 · 建立輕快舒服的節奏',
        emoji: '🥥',
        left: 74,
        top: 70,
        accent: '#e08b3e',
        borderAccent: '#e08b3e',
        effect: 'sparkles',
        effectOffset: { x: 0, y: -14 }
      },
      {
        index: 2,
        name: '椰影吊床潮池',
        subtitle: '第 2 階段 · 狀態開始覺得自在輕盈',
        emoji: '🌴',
        left: 24,
        top: 57,
        accent: '#3ca38b',
        borderAccent: '#3ca38b',
        effect: 'petals',
        effectOffset: { x: 0, y: -16 }
      },
      {
        index: 3,
        name: '藍白海景咖啡廳',
        subtitle: '第 3 階段 · 突破停滯、穩穩前行',
        emoji: '☕',
        left: 77,
        top: 47,
        accent: '#3a7eb8',
        borderAccent: '#3a7eb8',
        effect: 'steam',
        effectOffset: { x: -2, y: -18 }
      },
      {
        index: 4,
        name: '懸崖落日觀景台',
        subtitle: '第 4 階段 · 習慣已經融入日常',
        emoji: '🔭',
        left: 24,
        top: 34,
        accent: '#d96b43',
        borderAccent: '#d96b43',
        effect: 'stars',
        effectOffset: { x: 0, y: -18 }
      },
      {
        index: 5,
        name: '海角紅白燈塔',
        subtitle: '終點站 · 抵達海角終點，兌現慶功心願！',
        emoji: '🗼',
        left: 63,
        top: 25,
        accent: '#d9534f',
        borderAccent: '#d9534f',
        effect: 'flag_firework',
        effectOffset: { x: 0, y: -18 }
      }
    ]
  },
  sakura: {
    id: 'sakura',
    name: '春櫻溫泉小鎮',
    badge: '春櫻・和風',
    description: '櫻花木門 → 抹茶茶屋 → 錦鯉庭園 → 露天溫泉宿 → 鳥居觀櫻台 → 春櫻木塔',
    image: '/images/journey-map-sakura.jpg',
    nightGlows: [
      { left: 78, top: 46, color: 'rgba(255, 196, 128, 0.38)', radius: 26 },
      { left: 21, top: 39, color: 'rgba(255, 180, 140, 0.3)', radius: 22 }
    ],
    waypoints: [
      { left: 36, top: 87 },
      { left: 35, top: 83 },
      { left: 41, top: 81 },
      { left: 50, top: 79 },
      { left: 57, top: 77 },
      { left: 59, top: 73 },
      { left: 55, top: 70 },
      { left: 48, top: 67 },
      { left: 41, top: 66 },
      { left: 34, top: 65 },
      { left: 33, top: 62 },
      { left: 38, top: 60 },
      { left: 45, top: 59 },
      { left: 51, top: 57 },
      { left: 55, top: 54 },
      { left: 59, top: 51 },
      { left: 63, top: 49 },
      { left: 57, top: 47.5 },
      { left: 50, top: 46 },
      { left: 43, top: 44.5 },
      { left: 37, top: 43 },
      { left: 34, top: 39.5 },
      { left: 35, top: 36 },
      { left: 39, top: 34 },
      { left: 43, top: 31 },
      { left: 48, top: 29 },
      { left: 54, top: 28 }
    ],
    stationPins: [
      {
        index: 0,
        name: '櫻花木門入口',
        subtitle: '出發！在落櫻裡開啟新篇章',
        emoji: '🌸',
        left: 32,
        top: 85,
        accent: '#d96b85',
        borderAccent: '#d96b85'
      },
      {
        index: 1,
        name: '抹茶糰子茶屋',
        subtitle: '第 1 階段 · 慢慢養出好節奏',
        emoji: '🍡',
        left: 76,
        top: 72,
        accent: '#5d9368',
        borderAccent: '#5d9368',
        effect: 'steam',
        effectOffset: { x: 0, y: -16 }
      },
      {
        index: 2,
        name: '錦鯉竹林庭園',
        subtitle: '第 2 階段 · 心境越走越沉穩',
        emoji: '🎏',
        left: 22,
        top: 58,
        accent: '#d97b93',
        borderAccent: '#d97b93',
        effect: 'petals',
        effectOffset: { x: 0, y: -16 }
      },
      {
        index: 3,
        name: '露天櫻花溫泉宿',
        subtitle: '第 3 階段 · 突破停滯、療癒續航',
        emoji: '♨️',
        left: 78,
        top: 46,
        accent: '#d96b43',
        borderAccent: '#d96b43',
        effect: 'steam',
        effectOffset: { x: 2, y: -18 }
      },
      {
        index: 4,
        name: '千本鳥居觀櫻台',
        subtitle: '第 4 階段 · 好習慣已成日常風景',
        emoji: '⛩️',
        left: 21,
        top: 39,
        accent: '#c94c38',
        borderAccent: '#c94c38',
        effect: 'petals',
        effectOffset: { x: 0, y: -16 }
      },
      {
        index: 5,
        name: '春櫻三重木塔',
        subtitle: '終點站 · 登頂花見終點，兌現慶功心願！',
        emoji: '🏯',
        left: 56,
        top: 26,
        accent: '#d96b85',
        borderAccent: '#d96b85',
        effect: 'flag_firework',
        effectOffset: { x: 0, y: -18 }
      }
    ]
  },
  starlight: {
    id: 'starlight',
    name: '星夜極光營地',
    badge: '星夜・極光',
    description: '星燈拱門 → 螢火蟲碼頭 → 玻璃溫室 → 營火抱枕圈 → 天文觀星塔 → 極光新月亭',
    image: '/images/journey-map-starlight.jpg',
    nightGlows: [
      { left: 22, top: 43, color: 'rgba(255, 168, 66, 0.42)', radius: 26 },
      { left: 42, top: 23, color: 'rgba(130, 230, 210, 0.3)', radius: 28 }
    ],
    waypoints: [
      { left: 68, top: 86 },
      { left: 65, top: 82 },
      { left: 57, top: 80 },
      { left: 47, top: 79 },
      { left: 36, top: 78 },
      { left: 26, top: 76 },
      { left: 17, top: 73 },
      { left: 10, top: 69 },
      { left: 8, top: 65 },
      { left: 13, top: 62 },
      { left: 23, top: 60 },
      { left: 34, top: 58 },
      { left: 44, top: 56 },
      { left: 53, top: 57 },
      { left: 61, top: 59 },
      { left: 67, top: 59 },
      { left: 71, top: 55 },
      { left: 68, top: 50 },
      { left: 62, top: 49 },
      { left: 54, top: 51 },
      { left: 45, top: 53 },
      { left: 38, top: 51 },
      { left: 34, top: 48 },
      { left: 29, top: 45 },
      { left: 38, top: 46 },
      { left: 50, top: 45 },
      { left: 58, top: 45 },
      { left: 66, top: 43 },
      { left: 69, top: 39 },
      { left: 75, top: 36 },
      { left: 68, top: 35 },
      { left: 58, top: 33 },
      { left: 47, top: 32 },
      { left: 41, top: 30 },
      { left: 42, top: 27 }
    ],
    stationPins: [
      {
        index: 0,
        name: '星燈營火拱門',
        subtitle: '出發！提著小燈走進星夜旅途',
        emoji: '⛺',
        left: 68,
        top: 86,
        accent: '#5c78b8',
        borderAccent: '#5c78b8'
      },
      {
        index: 1,
        name: '螢火蟲鏡湖碼頭',
        subtitle: '第 1 階段 · 在靜謐夜色裡穩住節奏',
        emoji: '✨',
        left: 28,
        top: 72,
        accent: '#3ea89c',
        borderAccent: '#3ea89c',
        effect: 'sparkles',
        effectOffset: { x: 0, y: -14 }
      },
      {
        index: 2,
        name: '星光玻璃溫室',
        subtitle: '第 2 階段 · 慢慢看見努力發芽',
        emoji: '🌿',
        left: 81,
        top: 53,
        accent: '#e0a23b',
        borderAccent: '#e0a23b',
        effect: 'sparkles',
        effectOffset: { x: -2, y: -16 }
      },
      {
        index: 3,
        name: '暖心營火抱枕圈',
        subtitle: '第 3 階段 · 互相取暖、突破停滯',
        emoji: '🔥',
        left: 22,
        top: 43,
        accent: '#e07a3d',
        borderAccent: '#e07a3d',
        effect: 'steam',
        effectOffset: { x: 0, y: -18 }
      },
      {
        index: 4,
        name: '銅鏡天文觀星塔',
        subtitle: '第 4 階段 · 距離星頂只差最後一哩',
        emoji: '🔭',
        left: 82,
        top: 32,
        accent: '#7a6cc2',
        borderAccent: '#7a6cc2',
        effect: 'stars',
        effectOffset: { x: 0, y: -18 }
      },
      {
        index: 5,
        name: '極光新月觀星亭',
        subtitle: '終點站 · 在極光下完成旅途，兌現心願！',
        emoji: '🌙',
        left: 42,
        top: 24,
        accent: '#49b5a6',
        borderAccent: '#49b5a6',
        effect: 'flag_firework',
        effectOffset: { x: 0, y: -18 }
      }
    ]
  },
  autumn: {
    id: 'autumn',
    name: '秋日楓紅山城',
    badge: '紅葉・茶亭',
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
    name: '暮光熱氣球綠洲',
    badge: '夕陽・熱氣球',
    description: '綠洲帳篷 → 仙人掌石拱 → 沙丘土屋 → 熱氣球驛站 → 紅岩營火台 → 暮光天文台',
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
        name: '暮光天文台',
        subtitle: '終點站 · 在月牙與晚霞下慶祝',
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
 * 支援兩人同格並肩時的橫向／縱向偏移（並保護不超出左右安全邊距）
 */
export function interpolateThemePoint(
  theme: MapThemeConfig,
  progress: number,
  lateralShift = 0,
  verticalShift = 0
): MapCoordinate {
  const pts = theme.waypoints
  if (!pts.length) return { left: 50, top: 50 }
  const clamped = Math.max(0, Math.min(100, progress))
  const exactIndex = (clamped / 100) * (pts.length - 1)
  const low = Math.floor(exactIndex)
  const high = Math.min(pts.length - 1, Math.ceil(exactIndex))
  const ratio = exactIndex - low
  const p1 = pts[low]
  const p2 = pts[high]
  const rawLeft = p1.left + (p2.left - p1.left) * ratio + lateralShift
  const rawTop = p1.top + (p2.top - p1.top) * ratio + verticalShift
  return {
    left: Math.max(10, Math.min(90, rawLeft)),
    top: Math.max(16, Math.min(92, rawTop))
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

/**
 * 計算雙人同格／接近時的橫向並肩偏移量（絕不上下錯位導致領先者反而看起來落後）：
 * - 兩人距離 >= 4%：各自穩踩道路正中央（0）
 * - 兩人距離 < 4% 且分出前後（例 3% vs 0%）：領先者一律站在道路前進方向的那一側，落後者在另一側
 * - 完全平手（例 0% vs 0%）：固定 A 左、B 右並肩站開（雙機看到的左右位置一致）
 */
export function resolveSideBySideLateralShift(
  theme: MapThemeConfig,
  meId: 'A' | 'B',
  meProgress: number,
  partnerProgress: number,
  isWaitingForPartner = false
): { meLateral: number; partnerLateral: number } {
  if (isWaitingForPartner) return { meLateral: 0, partnerLateral: 0 }
  const diff = meProgress - partnerProgress
  if (Math.abs(diff) >= 4) return { meLateral: 0, partnerLateral: 0 }

  const spread = 7.5
  if (Math.abs(diff) < 0.05) {
    return meId === 'A'
      ? { meLateral: -spread, partnerLateral: spread }
      : { meLateral: spread, partnerLateral: -spread }
  }

  const midProgress = (meProgress + partnerProgress) / 2
  const headingLeft = isTrailHeadingLeft(theme, midProgress)
  const leaderLateral = headingLeft ? -spread : spread
  const trailerLateral = -leaderLateral
  return diff > 0
    ? { meLateral: leaderLateral, partnerLateral: trailerLateral }
    : { meLateral: trailerLateral, partnerLateral: leaderLateral }
}
