import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildMetricInputModeStorageKey,
  computeMetricSubmission,
  getDefaultMetricInputMode,
  resolveMetricInputMode
} from '../app/utils/metricInputMode.ts'

test('defaults numeric_up to delta and weight_loss to total', () => {
  assert.equal(getDefaultMetricInputMode('numeric_up'), 'delta')
  assert.equal(getDefaultMetricInputMode('weight_loss'), 'total')
  assert.equal(getDefaultMetricInputMode('milestone_only'), 'total')
})

test('resolveMetricInputMode honors saved user preference and falls back on invalid values', () => {
  assert.equal(resolveMetricInputMode('numeric_up', 'total'), 'total')
  assert.equal(resolveMetricInputMode('weight_loss', 'delta'), 'delta')
  assert.equal(resolveMetricInputMode('numeric_up', null), 'delta')
  assert.equal(resolveMetricInputMode('weight_loss', 'unexpected'), 'total')
})

test('buildMetricInputModeStorageKey scopes preference by space, actor, and goalType', () => {
  assert.equal(
    buildMetricInputModeStorageKey({
      spaceId: 'sp-1',
      userId: 'u-1',
      travelerId: 'A',
      goalType: 'numeric_up'
    }),
    'wishcraft:metric-input-mode:sp-1:u-1:numeric_up'
  )
  assert.equal(
    buildMetricInputModeStorageKey({
      spaceId: null,
      userId: null,
      travelerId: 'B',
      goalType: 'weight_loss'
    }),
    'wishcraft:metric-input-mode:local:B:weight_loss'
  )
})

test('computeMetricSubmission adds positive deltas for numeric_up without float drift', () => {
  const result = computeMetricSubmission({
    goalType: 'numeric_up',
    mode: 'delta',
    currentValue: 4.5,
    inputValue: 0.7
  })
  assert.deepEqual(result, { valid: true, nextValue: 5.2, delta: 0.7 })

  const zero = computeMetricSubmission({
    goalType: 'numeric_up',
    mode: 'delta',
    currentValue: 4.5,
    inputValue: 0
  })
  assert.equal(zero.valid, false)
})

test('computeMetricSubmission subtracts positive deltas for weight_loss and clamps at 0', () => {
  const step = computeMetricSubmission({
    goalType: 'weight_loss',
    mode: 'delta',
    currentValue: 58.6,
    inputValue: 0.4
  })
  assert.deepEqual(step, { valid: true, nextValue: 58.2, delta: -0.4 })

  const clamped = computeMetricSubmission({
    goalType: 'weight_loss',
    mode: 'delta',
    currentValue: 2,
    inputValue: 5
  })
  assert.deepEqual(clamped, { valid: true, nextValue: 0, delta: -2 })
})

test('computeMetricSubmission allows 0 in total mode and rejects negative values', () => {
  const reachZero = computeMetricSubmission({
    goalType: 'weight_loss',
    mode: 'total',
    currentValue: 3,
    inputValue: 0
  })
  assert.deepEqual(reachZero, { valid: true, nextValue: 0, delta: -3 })

  const negative = computeMetricSubmission({
    goalType: 'numeric_up',
    mode: 'total',
    currentValue: 3,
    inputValue: -1
  })
  assert.equal(negative.valid, false)
})
