import test from 'node:test'
import assert from 'node:assert/strict'
import { POSTCARD_PROMPTS_365, pickDailyPostcardPrompts } from '../app/data/postcardPrompts.ts'
import { DARE_CARDS, TRUTH_CARDS } from '../app/data/truthOrDareCards.ts'

test('POSTCARD_PROMPTS_365 provides at least 365 unique warm prompts without legacy wording', () => {
  assert.ok(POSTCARD_PROMPTS_365.length >= 365)
  assert.equal(new Set(POSTCARD_PROMPTS_365).size, POSTCARD_PROMPTS_365.length)
  assert.equal(POSTCARD_PROMPTS_365.some(p => p.includes('不委屈自己')), false)
})

test('pickDailyPostcardPrompts is stable within the same day and differs across players or days', () => {
  const day1AFirst = pickDailyPostcardPrompts('2026-12-23', 'A', 3)
  const day1ASecond = pickDailyPostcardPrompts('2026-12-23', 'A', 3)
  const day1B = pickDailyPostcardPrompts('2026-12-23', 'B', 3)
  const day2A = pickDailyPostcardPrompts('2026-12-24', 'A', 3)

  assert.equal(day1AFirst.length, 3)
  assert.equal(new Set(day1AFirst).size, 3)
  assert.deepEqual(day1AFirst, day1ASecond)
  assert.notDeepEqual(day1AFirst, day1B)
  assert.notDeepEqual(day1AFirst, day2A)
})

test('TRUTH_CARDS and DARE_CARDS each provide 365 unique cards with unique ids and prompts', () => {
  assert.equal(TRUTH_CARDS.length, 365)
  assert.equal(DARE_CARDS.length, 365)
  const all = [...TRUTH_CARDS, ...DARE_CARDS]
  assert.equal(new Set(all.map(c => c.id)).size, 730)
  assert.equal(new Set(all.map(c => c.prompt)).size, 730)
})
