import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addDaysToDate,
  buildSeasonDurationPresets,
  formatLocalDate,
  getDaysBetween,
  getSmartSeasonEndDate,
  isValidLocalDate,
  validateSeasonDateRange
} from '../app/utils/seasonDate.ts'

test('formatLocalDate formats local year-month-day without UTC shifting', () => {
  const dt = new Date(2026, 11, 22, 0, 30, 0) // local 2026-12-22 00:30
  assert.equal(formatLocalDate(dt), '2026-12-22')
})

test('getSmartSeasonEndDate adds exact 90 days even near year end', () => {
  assert.equal(getSmartSeasonEndDate('2026-12-22', 90), '2027-03-22')
  assert.equal(getSmartSeasonEndDate('2027-01-15', 90), '2027-04-15')
})

test('buildSeasonDurationPresets keeps 90-day and year-end distinct with no duplicate dates', () => {
  const presets = buildSeasonDurationPresets('2026-12-22')
  const dates = presets.map(p => p.date)
  assert.equal(new Set(dates).size, dates.length)
  assert.equal(presets.find(p => p.label === '90 天一季')?.date, '2027-03-22')
  assert.equal(presets.find(p => p.label.startsWith('到年底'))?.date, '2026-12-31')
})

test('buildSeasonDurationPresets omits year-end button on Dec 31 or when it matches 30/60/90 preset', () => {
  const onDec31 = buildSeasonDurationPresets('2026-12-31')
  assert.equal(onDec31.some(p => p.label.startsWith('到年底')), false)

  const onDec1 = buildSeasonDurationPresets('2026-12-01') // +30 days === 2026-12-31
  assert.equal(onDec1.filter(p => p.date === '2026-12-31').length, 1)
})

test('addDaysToDate and getDaysBetween are consistent across leap year boundary', () => {
  assert.equal(addDaysToDate('2028-02-28', 2), '2028-03-01')
  assert.equal(getDaysBetween('2028-02-28', '2028-03-01'), 2)
})

test('buildSeasonDurationPresets adapts to a custom future start date', () => {
  const presets = buildSeasonDurationPresets('2027-01-01')
  assert.equal(presets.find(p => p.label === '30 天短衝')?.date, '2027-01-31')
  assert.equal(presets.find(p => p.label === '90 天一季')?.date, '2027-04-01')
  assert.equal(presets.find(p => p.label.startsWith('到年底'))?.date, '2027-12-31')
})

test('isValidLocalDate rejects nonexistent calendar dates and out-of-range years', () => {
  assert.equal(isValidLocalDate('2027-02-28'), true)
  assert.equal(isValidLocalDate('2028-02-29'), true)
  assert.equal(isValidLocalDate('2027-02-29'), false)
  assert.equal(isValidLocalDate('2027-02-30'), false)
  assert.equal(isValidLocalDate('1999-12-31'), false)
  assert.equal(isValidLocalDate('not-a-date'), false)
})

test('validateSeasonDateRange guards reversed ranges, invalid dates, and overly long spans', () => {
  assert.equal(validateSeasonDateRange('2027-03-01', '2027-03-01').valid, false)
  assert.equal(validateSeasonDateRange('2027-03-10', '2027-03-01').valid, false)
  assert.equal(validateSeasonDateRange('2027-01-01', '2030-01-01').valid, false)
  const ok = validateSeasonDateRange('2027-01-01', '2027-04-01')
  assert.equal(ok.valid, true)
  assert.equal(ok.days, 90)
})
