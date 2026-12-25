import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildMonthOptions,
  extractYearMonth,
  mergeCompletedSideQuests,
  sortInteractionCards
} from '../app/utils/albumList.ts'

test('extractYearMonth parses YYYY-MM prefixes and ignores invalid values', () => {
  assert.equal(extractYearMonth('2026-12-26'), '2026-12')
  assert.equal(extractYearMonth('2027-01-03T12:00:00Z'), '2027-01')
  assert.equal(extractYearMonth(''), null)
  assert.equal(extractYearMonth(undefined), null)
})

test('buildMonthOptions groups dynamically newest-first with counts and no month cap', () => {
  const options = buildMonthOptions([
    '2026-12-20',
    '2027-01-05',
    '2026-12-26',
    '2028-03-10',
    'invalid'
  ])
  assert.deepEqual(options, [
    { key: '2028-03', label: '2028年03月', count: 1 },
    { key: '2027-01', label: '2027年01月', count: 1 },
    { key: '2026-12', label: '2026年12月', count: 2 }
  ])
})

test('mergeCompletedSideQuests interleaves questions and challenges newest-first by latest activity date', () => {
  const merged = mergeCompletedSideQuests(
    [
      { id: 'q1', date: '2026-12-20', answeredAt: { A: '2026-12-20', B: '2026-12-21' } },
      { id: 'q2', date: '2026-12-25', answeredAt: { A: '2026-12-25', B: '2026-12-25' } }
    ],
    [
      { id: 'c1', date: '2026-12-22', submissions: { A: { doneAt: '2026-12-23' }, B: { doneAt: '2026-12-24' } } }
    ]
  )
  assert.deepEqual(
    merged.map(m => m.id),
    ['q-q2', 'c-c1', 'q-q1']
  )
})

test('sortInteractionCards prioritizes cards waiting for activePlayerId, then pending partner, then replied', () => {
  const sorted = sortInteractionCards(
    [
      { id: 'replied-new', replied: true, toId: 'A' },
      { id: 'waiting-partner', replied: false, toId: 'B' },
      { id: 'waiting-me', replied: false, toId: 'A' },
      { id: 'replied-old', replied: true, toId: 'B' }
    ],
    'A'
  )
  assert.deepEqual(
    sorted.map(c => c.id),
    ['waiting-me', 'waiting-partner', 'replied-new', 'replied-old']
  )
})
