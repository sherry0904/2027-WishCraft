import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateMovingAverage } from '../app/utils/movingAverage.ts'

test('calculateMovingAverage averages entries within an exact 7-calendar-day window', () => {
  const result = calculateMovingAverage([
    { date: '2027-01-01', value: 70 },
    { date: '2027-01-04', value: 68 },
    { date: '2027-01-07', value: 66 }, // window: 01-01 ~ 01-07 (includes all 3 -> 68)
    { date: '2027-01-08', value: 64 }  // window: 01-02 ~ 01-08 (excludes 01-01 -> avg of 68,66,64 = 66)
  ], 7)

  assert.deepEqual(result, [
    { date: '2027-01-01', raw: 70, avg: 70 },
    { date: '2027-01-04', raw: 68, avg: 69 },
    { date: '2027-01-07', raw: 66, avg: 68 },
    { date: '2027-01-08', raw: 64, avg: 66 }
  ])
})

test('calculateMovingAverage excludes stale records older than 7 calendar days after a logging gap', () => {
  const result = calculateMovingAverage([
    { date: '2027-01-01', value: 70 },
    { date: '2027-01-15', value: 65 } // 14-day gap: 01-01 is outside [01-09, 01-15]
  ], 7)

  assert.deepEqual(result, [
    { date: '2027-01-01', raw: 70, avg: 70 },
    { date: '2027-01-15', raw: 65, avg: 65 }
  ])
})

test('calculateMovingAverage sorts out-of-order logs and ignores invalid dates', () => {
  const result = calculateMovingAverage([
    { date: '2027-02-03', value: 12 },
    { date: 'invalid-date', value: 99 },
    { date: '2027-02-01', value: 10 }
  ], 7)

  assert.deepEqual(result, [
    { date: '2027-02-01', raw: 10, avg: 10 },
    { date: '2027-02-03', raw: 12, avg: 11 }
  ])
})
