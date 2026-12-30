export interface MapCharacterConfig {
  id: string
  label: string
  hint: string
  /** 透明底 3D 軟黏土全身小人圖（步態影格 1；null 代表改用個人頭像圓牌） */
  spriteImage: string | null
  /** 選填：第二張換腳步態影格（未來補圖後自動啟用雙影格換腳） */
  walkSpriteImage?: string | null
}

/**
 * 集中式地圖小旅人外觀庫（資料驅動）：
 * 個人頭像（大頭貼）與地圖上走路的小人分開選擇；
 * 未來新增更多髮型、服裝、裝備造型或雙影格步態圖時，只需在此維護設定即可全站同步。
 */
export const MAP_CHARACTER_OPTIONS: MapCharacterConfig[] = [
  {
    id: 'traveler-beanie',
    label: '毛帽登山客',
    hint: '針織毛帽・圍巾・登山包',
    spriteImage: '/images/traveler-1.png',
    walkSpriteImage: '/images/traveler-1b.png'
  },
  {
    id: 'traveler-beret',
    label: '貝雷帽旅人',
    hint: '奶油貝雷帽・毛衣・斜背包',
    spriteImage: '/images/traveler-2.png',
    walkSpriteImage: '/images/traveler-2b.png'
  },
  {
    id: 'traveler-camera',
    label: '相機探險家',
    hint: '高馬尾・風衣・復古相機',
    spriteImage: '/images/traveler-3.png',
    walkSpriteImage: '/images/traveler-3b.png'
  },
  {
    id: 'traveler-camper',
    label: '漁夫帽露營客',
    hint: '漁夫帽・圓眼鏡・工裝背心',
    spriteImage: '/images/traveler-4.png',
    walkSpriteImage: '/images/traveler-4b.png'
  },
  {
    id: 'traveler-hoodie',
    label: '連帽慢跑客',
    hint: '霧藍連帽衣・斜背包・慢跑鞋',
    spriteImage: '/images/traveler-5.png',
    walkSpriteImage: '/images/traveler-5b.png'
  },
  {
    id: 'traveler-denim',
    label: '牛仔外套旅人',
    hint: '丹寧外套・帆布包・焦糖長褲',
    spriteImage: '/images/traveler-6.png',
    walkSpriteImage: '/images/traveler-6b.png'
  },
  {
    id: 'avatar-token',
    label: '大頭照圓牌',
    hint: '使用個人頭像棋子',
    spriteImage: null,
    walkSpriteImage: null
  }
]

export function getMapCharacter(id: string | undefined): MapCharacterConfig {
  if (id) {
    const found = MAP_CHARACTER_OPTIONS.find(c => c.id === id)
    if (found) return found
  }
  return MAP_CHARACTER_OPTIONS[0]
}
