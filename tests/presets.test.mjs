import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_HABIT_PRESETS,
  hasDuplicateHabitTitle,
  normalizeHabitTitle
} from '../app/config/presets.ts'

test('DEFAULT_HABIT_PRESETS uses a single clean title per habit with no duplicates', () => {
  assert.ok(DEFAULT_HABIT_PRESETS.length >= 8)
  const seen = new Set()
  for (const preset of DEFAULT_HABIT_PRESETS) {
    assert.ok(preset.title.trim().length > 0)
    assert.equal('shortTitle' in preset, false, 'HabitPreset should not split into title and shortTitle')
    assert.equal('subtitle' in preset, false, 'HabitPreset should stay single-line without subtitle')
    const key = normalizeHabitTitle(preset.title)
    assert.equal(seen.has(key), false, `Duplicate preset habit title: ${preset.title}`)
    seen.add(key)
  }
})

test('hasDuplicateHabitTitle catches exact, whitespace, and case-insensitive duplicates', () => {
  const existing = ['喝水 1800ml', '晚上 12 點前放下手機']
  assert.equal(hasDuplicateHabitTitle(existing, '喝水 1800ml'), true)
  assert.equal(hasDuplicateHabitTitle(existing, '  喝水   1800ML  '), true)
  assert.equal(hasDuplicateHabitTitle(existing, '今天沒喝含糖飲料'), false)
  assert.equal(hasDuplicateHabitTitle(existing, '   '), false)
})
