import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatMetricCompact,
  formatMetricNumber,
  resolveMetricStepSize
} from '../app/utils/formatMetric.ts'

test('formatMetricNumber adds thousands separators and trims trailing decimals', () => {
  assert.equal(formatMetricNumber(100000), '100,000')
  assert.equal(formatMetricNumber(35000.5), '35,000.5')
  assert.equal(formatMetricNumber(64.9), '64.9')
  assert.equal(formatMetricNumber(0), '0')
  assert.equal(formatMetricNumber(-0), '0')
})

test('formatMetricCompact abbreviates values >= 10,000 cleanly in zh-TW', () => {
  assert.equal(formatMetricCompact(64.9), '64.9')
  assert.equal(formatMetricCompact(300), '300')
  assert.equal(formatMetricCompact(5000), '5,000')
  assert.equal(formatMetricCompact(10000), '1萬')
  assert.equal(formatMetricCompact(35000), '3.5萬')
  assert.equal(formatMetricCompact(100000), '10萬')
  assert.equal(formatMetricCompact(125000000), '1.25億')
})

test('resolveMetricStepSize scales step size sensibly across goal magnitudes', () => {
  assert.equal(resolveMetricStepSize({ goalType: 'weight_loss', startValue: 68, targetValue: 58 }), 0.1)
  assert.equal(resolveMetricStepSize({ goalType: 'numeric_up', startValue: 0, targetValue: 300 }), 1)
  assert.equal(resolveMetricStepSize({ goalType: 'numeric_up', startValue: 0, targetValue: 1000 }), 10)
  assert.equal(resolveMetricStepSize({ goalType: 'numeric_up', startValue: 0, targetValue: 10000 }), 100)
  assert.equal(resolveMetricStepSize({ goalType: 'numeric_up', startValue: 0, targetValue: 100000 }), 1000)
  assert.equal(resolveMetricStepSize({ goalType: 'numeric_up', startValue: 0, targetValue: 1000000 }), 10000)
})
