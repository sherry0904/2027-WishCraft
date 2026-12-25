import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  getTaipeiToday,
  pickDailyReminderMessage,
  selectUsersToRemind
} from '../server/utils/dailyReminder.ts'

test('getTaipeiToday formats UTC+8 calendar date accurately across midnight boundary', () => {
  // 2026-12-25 16:30 UTC == 2026-12-26 00:30 Asia/Taipei
  assert.equal(getTaipeiToday(new Date('2026-12-25T16:30:00Z')), '2026-12-26')
  // 2026-12-25 15:30 UTC == 2026-12-25 23:30 Asia/Taipei
  assert.equal(getTaipeiToday(new Date('2026-12-25T15:30:00Z')), '2026-12-25')
})

test('selectUsersToRemind skips users who disabled daily reminder, logged metrics, checked habits, or are outside season dates', () => {
  const targets = selectUsersToRemind({
    today: '2026-12-26',
    activeMembers: [
      { userId: 'u-remind', spaceId: 'sp-1', spaceName: 'Trip 1', dailyReminderEnabled: true, seasonStartDate: '2026-12-01', seasonEndDate: '2027-03-01' },
      { userId: 'u-opt-out', spaceId: 'sp-1', spaceName: 'Trip 1', dailyReminderEnabled: false, seasonStartDate: '2026-12-01', seasonEndDate: '2027-03-01' },
      { userId: 'u-logged', spaceId: 'sp-1', spaceName: 'Trip 1', dailyReminderEnabled: true, seasonStartDate: '2026-12-01', seasonEndDate: '2027-03-01' },
      { userId: 'u-habit', spaceId: 'sp-2', spaceName: 'Trip 2', dailyReminderEnabled: true, seasonStartDate: '2026-12-01', seasonEndDate: '2027-03-01' },
      { userId: 'u-future', spaceId: 'sp-3', spaceName: 'Future', dailyReminderEnabled: true, seasonStartDate: '2027-01-01', seasonEndDate: '2027-04-01' },
      { userId: 'u-ended', spaceId: 'sp-4', spaceName: 'Ended', dailyReminderEnabled: true, seasonStartDate: '2026-10-01', seasonEndDate: '2026-12-25' }
    ],
    loggedMetricKeys: new Set(['sp-1:u-logged']),
    checkedHabitKeys: new Set(['sp-2:u-habit'])
  })

  assert.deepEqual(
    targets.map(t => t.userId),
    ['u-remind']
  )
})

test('pickDailyReminderMessage returns stable warm message per date', () => {
  const a = pickDailyReminderMessage('2026-12-26')
  const b = pickDailyReminderMessage('2026-12-26')
  assert.deepEqual(a, b)
  assert.ok(a.title.length > 0 && a.body.length > 0)
})

test('vercel.json configures modern Vercel Schedules at 21:00 Asia/Taipei (13:00 UTC)', () => {
  const vercelCfg = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  assert.equal(vercelCfg.schedules['daily-reminder'].path, '/api/cron/daily-reminder')
  assert.equal(vercelCfg.schedules['daily-reminder'].schedule, '0 13 * * *')
  assert.equal(vercelCfg.schedules['daily-reminder'].requestMethod, 'GET')
})
