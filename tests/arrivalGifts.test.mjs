import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildArrivalGifts,
  isPersistentArrivalGiftKey,
  selectArrivalGiftBatch
} from '../app/utils/arrivalGifts.ts'

test('buildArrivalGifts detects unread postcards, coupons, cards, side quests, and wishes with accurate targets', () => {
  const gifts = buildArrivalGifts({
    activePlayerId: 'A',
    partnerName: '小至',
    today: '2026-12-26',
    regularPostcards: [
      { id: 'p1', fromId: 'B', toId: 'A', message: '今天一起加油！', read: false },
      { id: 'p2', fromId: 'A', toId: 'B', message: '舊明信片', read: true, couponTitle: '按摩 20 分鐘', couponStatus: 'requested' }
    ],
    interactionCards: [
      { id: 'c1', toId: 'A', type: 'truth', prompt: '最近最開心的事？', replied: false }
    ],
    pendingQuestions: [
      { id: 'q1', date: '2026-12-26', prompt: '今天想吃什麼？', answers: { B: '拉麵' } },
      { id: 'q2', date: '2026-12-24', prompt: '昨天過得好嗎？', answers: { B: '很棒' } }
    ],
    pendingChallenges: [
      { id: 'ch1', date: '2026-12-26', prompt: '拍一張天空', acceptedBy: ['B'], submissions: { B: { note: '超藍' } } }
    ],
    wishPool: [
      { id: 'w1', authorId: 'B', title: '去海邊看夕陽', fulfilled: false, resonatedBy: ['B'] },
      { id: 'w2', authorId: 'B', title: '已實現的願望', fulfilled: true, resonatedBy: ['B'] }
    ]
  })

  assert.equal(gifts.length, 7)
  assert.equal(gifts.find(g => g.key === 'coupon:p2:requested')?.postcardFilter, 'coupons')
  assert.equal(gifts.find(g => g.key === 'postcard:p1')?.albumTab, 'postcards')
  assert.equal(gifts.find(g => g.key === 'card:c1')?.albumTab, 'cards')
  assert.equal(gifts.find(g => g.key === 'question:q1')?.target, 'orb')
  assert.equal(gifts.find(g => g.key === 'question:q2')?.target, 'album')
  assert.equal(gifts.find(g => g.key === 'challenge:ch1:done')?.target, 'orb')
  assert.equal(gifts.find(g => g.key === 'wish:w1')?.albumTab, 'wishes')
})

test('selectArrivalGiftBatch caps sequential relay at 3 and reports overflow count while skipping seen keys', () => {
  const all = [
    { key: 'k1', kind: 'postcard', target: 'album', accent: 'terracotta', badge: 'a', title: '1', preview: '', targetLabel: '紀念冊' },
    { key: 'k2', kind: 'card', target: 'album', accent: 'sage', badge: 'b', title: '2', preview: '', targetLabel: '紀念冊' },
    { key: 'k3', kind: 'sidequest', target: 'orb', accent: 'amber', badge: 'c', title: '3', preview: '', targetLabel: '支線' },
    { key: 'k4', kind: 'wish', target: 'album', accent: 'plum', badge: 'd', title: '4', preview: '', targetLabel: '紀念冊' },
    { key: 'k5', kind: 'coupon', target: 'album', accent: 'amber', badge: 'e', title: '5', preview: '', targetLabel: '紀念冊' }
  ]

  const batch = selectArrivalGiftBatch(all, new Set(['k1']), 3)
  assert.deepEqual(batch.visible.map(g => g.key), ['k2', 'k3', 'k4'])
  assert.equal(batch.overflowCount, 1)
  assert.deepEqual(batch.allKeys, ['k2', 'k3', 'k4', 'k5'])
})

test('buildArrivalGifts emits unlocked side-quest notifications only when partner completed them today', () => {
  const gifts = buildArrivalGifts({
    activePlayerId: 'A',
    partnerName: '小至',
    today: '2027-01-02',
    regularPostcards: [],
    interactionCards: [],
    pendingQuestions: [],
    pendingChallenges: [],
    completedQuestions: [
      {
        id: 'q-today',
        date: '2027-01-02',
        prompt: '今天最想吃什麼？',
        answers: { A: '火鍋', B: '壽司' },
        answeredAt: { A: '2027-01-02', B: '2027-01-02' }
      },
      {
        id: 'q-past-unlocked-today',
        date: '2027-01-01',
        prompt: '跨日接力問答',
        answers: { A: '好', B: '太棒了' },
        answeredAt: { A: '2027-01-01', B: '2027-01-02' }
      },
      {
        id: 'q-old',
        date: '2026-12-30',
        prompt: '前幾天已完成的問答',
        answers: { A: '舊A', B: '舊B' },
        answeredAt: { A: '2026-12-30', B: '2026-12-30' }
      }
    ],
    completedChallenges: [
      {
        id: 'ch-today',
        date: '2027-01-02',
        prompt: '拍一張今天的晚餐',
        submissions: {
          A: { note: '煮了沙拉', doneAt: '2027-01-02' },
          B: { note: '吃拉麵', doneAt: '2027-01-02' }
        }
      },
      {
        id: 'ch-old',
        date: '2026-12-29',
        prompt: '舊挑戰',
        submissions: {
          A: { note: 'done', doneAt: '2026-12-29' },
          B: { note: 'done', doneAt: '2026-12-29' }
        }
      }
    ],
    wishPool: []
  })

  assert.deepEqual(
    gifts.map(g => g.key),
    ['question-unlocked:q-today', 'question-unlocked:q-past-unlocked-today', 'challenge-unlocked:ch-today']
  )
  assert.equal(gifts[0].target, 'orb')
  assert.equal(gifts[0].orbTab, 'question')
  assert.equal(gifts[1].target, 'album')
  assert.equal(gifts[1].albumTab, 'campfire')
  assert.equal(gifts[2].target, 'orb')
  assert.equal(gifts[2].orbTab, 'challenge')
  assert.equal(isPersistentArrivalGiftKey('question-unlocked:q-today'), true)
  assert.equal(isPersistentArrivalGiftKey('challenge-unlocked:ch-today'), true)
  assert.equal(isPersistentArrivalGiftKey('question:q1'), false)
})
