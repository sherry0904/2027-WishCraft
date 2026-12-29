import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatPostcardLocationLabel,
  parsePostcardStampDate
} from '../app/utils/postcardPostmark.ts'

test('formatPostcardLocationLabel pairs station number with theme landmark cleanly', () => {
  assert.equal(
    formatPostcardLocationLabel({ stationIndex: 0, postmarkLabel: '啟程營地' }),
    '起點 · 啟程營地'
  )
  assert.equal(
    formatPostcardLocationLabel({ stationIndex: 1, postmarkLabel: '晨霧松林' }),
    '第 1 站 · 晨霧松林'
  )
  assert.equal(
    formatPostcardLocationLabel({ stationIndex: 5, postmarkLabel: '雪頂終點' }),
    '第 5 站 · 雪頂終點'
  )
  assert.equal(
    formatPostcardLocationLabel({ stationIndex: 2, postmarkLabel: '', fallbackLandmark: '溪畔木屋' }),
    '第 2 站 · 溪畔木屋'
  )
})

test('formatPostcardLocationLabel preserves interaction-card prefixes untouched', () => {
  assert.equal(
    formatPostcardLocationLabel({ stationIndex: 0, postmarkLabel: 'TRUTH · 真心話指定卡' }),
    'TRUTH · 真心話指定卡'
  )
  assert.equal(
    formatPostcardLocationLabel({ stationIndex: 0, postmarkLabel: 'DARE · 輕鬆大冒險卡' }),
    'DARE · 輕鬆大冒險卡'
  )
})

test('parsePostcardStampDate extracts year and MM/DD for cross-year postmarks', () => {
  assert.deepEqual(parsePostcardStampDate('2026-12-29'), { year: '2026', monthDay: '12/29' })
  assert.deepEqual(parsePostcardStampDate('2027-01-05T10:00:00Z'), { year: '2027', monthDay: '01/05' })
  assert.equal(parsePostcardStampDate('').monthDay, '--/--')
})
