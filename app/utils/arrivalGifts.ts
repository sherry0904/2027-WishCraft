export type ArrivalGiftKind = 'postcard' | 'coupon' | 'card' | 'sidequest' | 'wish'
export type ArrivalGiftTarget = 'album' | 'orb'
export type ArrivalAlbumTab = 'postcards' | 'campfire' | 'cards' | 'wishes'

export interface ArrivalGiftItem {
  key: string
  kind: ArrivalGiftKind
  target: ArrivalGiftTarget
  albumTab?: ArrivalAlbumTab
  postcardFilter?: 'all' | 'inbox' | 'sent' | 'coupons'
  orbTab?: 'question' | 'challenge'
  accent: 'terracotta' | 'amber' | 'sage' | 'plum'
  badge: string
  title: string
  preview: string
  targetLabel: string
}

export interface ArrivalGiftSource {
  activePlayerId: 'A' | 'B'
  partnerName: string
  today: string
  regularPostcards: Array<{
    id: string
    fromId: 'A' | 'B'
    toId: 'A' | 'B'
    message: string
    read: boolean
    couponTitle?: string
    couponStatus?: 'unused' | 'requested' | 'fulfilled' | 'verified'
  }>
  interactionCards: Array<{
    id: string
    toId: 'A' | 'B'
    type: 'truth' | 'dare'
    prompt: string
    replied: boolean
  }>
  pendingQuestions: Array<{
    id: string
    date: string
    prompt: string
    answers: { A?: string; B?: string }
  }>
  pendingChallenges: Array<{
    id: string
    date: string
    prompt: string
    acceptedBy: ('A' | 'B')[]
    submissions: { A?: { note: string }; B?: { note: string } }
  }>
  completedQuestions?: Array<{
    id: string
    date: string
    prompt: string
    answers: { A?: string; B?: string }
    answeredAt?: { A?: string; B?: string }
  }>
  completedChallenges?: Array<{
    id: string
    date: string
    prompt: string
    submissions: { A?: { note: string; doneAt?: string }; B?: { note: string; doneAt?: string } }
  }>
  wishPool: Array<{
    id: string
    authorId: 'A' | 'B'
    title: string
    fulfilled: boolean
    resonatedBy: ('A' | 'B')[]
  }>
}

function truncatePreview(text: string, max = 38): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim()
  if (!clean) return ''
  return clean.length > max ? `${clean.slice(0, max)}…` : clean
}

export function buildArrivalGifts(src: ArrivalGiftSource): ArrivalGiftItem[] {
  const gifts: ArrivalGiftItem[] = []
  const meId = src.activePlayerId
  const partnerId: 'A' | 'B' = meId === 'A' ? 'B' : 'A'
  const partnerName = src.partnerName || '旅伴'

  // 1. 現實小券待辦（召喚兌現／待驗收）
  for (const p of src.regularPostcards) {
    if (!p.couponTitle) continue
    if (p.fromId === meId && p.couponStatus === 'requested') {
      gifts.push({
        key: `coupon:${p.id}:requested`,
        kind: 'coupon',
        target: 'album',
        albumTab: 'postcards',
        postcardFilter: 'coupons',
        accent: 'amber',
        badge: '現實小券',
        title: `${partnerName} 召喚你兌現小券！`,
        preview: truncatePreview(p.couponTitle),
        targetLabel: '旅途紀念冊 · 小券'
      })
    } else if (p.toId === meId && p.couponStatus === 'fulfilled') {
      gifts.push({
        key: `coupon:${p.id}:fulfilled`,
        kind: 'coupon',
        target: 'album',
        albumTab: 'postcards',
        postcardFilter: 'coupons',
        accent: 'sage',
        badge: '小券驗收',
        title: `${partnerName} 已兌現小券，等你蓋章`,
        preview: truncatePreview(p.couponTitle),
        targetLabel: '旅途紀念冊 · 小券'
      })
    }
  }

  // 2. 未讀明信片
  for (const p of src.regularPostcards) {
    if (p.toId === meId && !p.read) {
      gifts.push({
        key: `postcard:${p.id}`,
        kind: 'postcard',
        target: 'album',
        albumTab: 'postcards',
        postcardFilter: 'inbox',
        accent: 'terracotta',
        badge: '新明信片',
        title: `${partnerName} 寄來一張明信片`,
        preview: truncatePreview(p.message),
        targetLabel: '旅途紀念冊 · 明信片'
      })
    }
  }

  // 3. 待回覆互動卡（真心話／輕鬆大冒險）
  for (const c of src.interactionCards) {
    if (!c.replied && c.toId === meId) {
      const label = c.type === 'truth' ? '真心話卡' : '輕鬆大冒險'
      gifts.push({
        key: `card:${c.id}`,
        kind: 'card',
        target: 'album',
        albumTab: 'cards',
        accent: c.type === 'truth' ? 'terracotta' : 'sage',
        badge: label,
        title: `${partnerName} 送來一張${label}`,
        preview: truncatePreview(`「${c.prompt}」`),
        targetLabel: '旅途紀念冊 · 互動卡'
      })
    }
  }

  // 4. 對方已完成／收藏的支線問答與挑戰
  for (const q of src.pendingQuestions) {
    if (!q.answers[meId] && q.answers[partnerId]) {
      const isToday = q.date === src.today
      gifts.push({
        key: `question:${q.id}`,
        kind: 'sidequest',
        target: isToday ? 'orb' : 'album',
        albumTab: isToday ? undefined : 'campfire',
        orbTab: isToday ? 'question' : undefined,
        accent: 'amber',
        badge: '營火問答',
        title: `${partnerName} 已作答，等你解鎖！`,
        preview: truncatePreview(`「${q.prompt}」`),
        targetLabel: isToday ? '今日營火支線' : '旅途紀念冊 · 支線冊'
      })
    }
  }

  for (const c of src.pendingChallenges) {
    const partnerDone = Boolean(c.submissions[partnerId])
    const partnerAccepted = c.acceptedBy.includes(partnerId)
    if (!c.submissions[meId] && (partnerDone || partnerAccepted)) {
      const isToday = c.date === src.today
      gifts.push({
        key: `challenge:${c.id}:${partnerDone ? 'done' : 'accepted'}`,
        kind: 'sidequest',
        target: isToday ? 'orb' : 'album',
        albumTab: isToday ? undefined : 'campfire',
        orbTab: isToday ? 'challenge' : undefined,
        accent: 'sage',
        badge: '今日小挑戰',
        title: partnerDone
          ? `${partnerName} 已完成小挑戰，等你接力！`
          : `${partnerName} 收藏了一題小挑戰`,
        preview: truncatePreview(`「${c.prompt}」`),
        targetLabel: isToday ? '今日營火支線' : '旅途紀念冊 · 支線冊'
      })
    }
  }

  // 4b. 對方今天剛接力完成的支線問答與挑戰（通知先完成的一方雙方已解鎖）
  for (const q of src.completedQuestions || []) {
    if (q.answers[meId] && q.answers[partnerId] && q.answeredAt?.[partnerId] === src.today) {
      const isToday = q.date === src.today
      gifts.push({
        key: `question-unlocked:${q.id}`,
        kind: 'sidequest',
        target: isToday ? 'orb' : 'album',
        albumTab: isToday ? undefined : 'campfire',
        orbTab: isToday ? 'question' : undefined,
        accent: 'amber',
        badge: '問答解鎖',
        title: `${partnerName} 回覆了問答，快看雙方答案！`,
        preview: truncatePreview(`「${q.prompt}」`),
        targetLabel: isToday ? '今日營火支線' : '旅途紀念冊 · 支線冊'
      })
    }
  }

  for (const c of src.completedChallenges || []) {
    if (
      c.submissions[meId] &&
      c.submissions[partnerId] &&
      c.submissions[partnerId]?.doneAt === src.today
    ) {
      const isToday = c.date === src.today
      gifts.push({
        key: `challenge-unlocked:${c.id}`,
        kind: 'sidequest',
        target: isToday ? 'orb' : 'album',
        albumTab: isToday ? undefined : 'campfire',
        orbTab: isToday ? 'challenge' : undefined,
        accent: 'sage',
        badge: '挑戰解鎖',
        title: `${partnerName} 完成了小挑戰，快看雙方紀錄！`,
        preview: truncatePreview(`「${c.prompt}」`),
        targetLabel: isToday ? '今日營火支線' : '旅途紀念冊 · 支線冊'
      })
    }
  }

  // 5. 許願池新心願待回應
  for (const w of src.wishPool) {
    if (!w.fulfilled && w.authorId !== meId && !w.resonatedBy.includes(meId)) {
      gifts.push({
        key: `wish:${w.id}`,
        kind: 'wish',
        target: 'album',
        albumTab: 'wishes',
        accent: 'plum',
        badge: '許願池',
        title: `${partnerName} 投入了一個新心願`,
        preview: truncatePreview(w.title),
        targetLabel: '旅途紀念冊 · 許願池'
      })
    }
  }

  return gifts
}

export function isPersistentArrivalGiftKey(key: string): boolean {
  return key.startsWith('question-unlocked:') || key.startsWith('challenge-unlocked:')
}

export function getArrivalPersistentSeenStorageKey(spaceId: string, userKey: string): string {
  return `wishcraft:arrival-unlocked-seen:${spaceId || 'local'}:${userKey}`
}

export function markPersistentArrivalGiftSeen(spaceId: string, userKey: string, key: string): void {
  if (typeof window === 'undefined' || !key) return
  try {
    const storageKey = getArrivalPersistentSeenStorageKey(spaceId, userKey)
    const raw = window.localStorage.getItem(storageKey)
    const arr = raw ? JSON.parse(raw) : []
    const set = new Set<string>(Array.isArray(arr) ? arr : [])
    set.add(key)
    window.localStorage.setItem(storageKey, JSON.stringify(Array.from(set).slice(-80)))
  } catch {
    // ignore storage errors
  }
}

export function selectArrivalGiftBatch(
  allGifts: ArrivalGiftItem[],
  seenKeys: Set<string>,
  maxVisible = 3
): { visible: ArrivalGiftItem[]; overflowCount: number; allKeys: string[] } {
  const unseen = allGifts.filter(g => !seenKeys.has(g.key))
  return {
    visible: unseen.slice(0, maxVisible),
    overflowCount: Math.max(0, unseen.length - maxVisible),
    allKeys: unseen.map(g => g.key)
  }
}
