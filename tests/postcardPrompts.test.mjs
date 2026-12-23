import test from 'node:test'
import assert from 'node:assert/strict'
import { POSTCARD_PROMPTS_365, pickRandomPostcardPrompts } from '../app/data/postcardPrompts.ts'

test('POSTCARD_PROMPTS_365 provides at least 365 unique warm prompts without legacy wording', () => {
  assert.ok(POSTCARD_PROMPTS_365.length >= 365)
  assert.equal(new Set(POSTCARD_PROMPTS_365).size, POSTCARD_PROMPTS_365.length)
  assert.equal(POSTCARD_PROMPTS_365.some(p => p.includes('不委屈自己')), false)
})

test('pickRandomPostcardPrompts returns requested number of distinct non-empty prompts', () => {
  const picked = pickRandomPostcardPrompts(3, 'A-test')
  assert.equal(picked.length, 3)
  assert.equal(new Set(picked).size, 3)
  for (const item of picked) {
    assert.ok(item.trim().length > 0)
  }
})
