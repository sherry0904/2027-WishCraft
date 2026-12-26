import assert from 'node:assert/strict'
import test from 'node:test'
import {
  GOAL_TYPE_OPTIONS,
  buildEvenlySpacedStages,
  formatStageTargetLabel,
  getGoalTypeConfig
} from '../app/config/goalTypes.ts'

test('GOAL_TYPE_OPTIONS exposes neutral extensible goal type metadata', () => {
  assert.equal(GOAL_TYPE_OPTIONS.length, 3)
  assert.equal(getGoalTypeConfig('weight_loss').direction, 'down')
  assert.equal(getGoalTypeConfig('numeric_up').direction, 'up')
  assert.equal(getGoalTypeConfig('milestone_only').usesNumericMetric, false)
  assert.equal(getGoalTypeConfig('milestone_only').stageConditionKind, 'text')
})

test('formatStageTargetLabel formats numeric target values cleanly with unit', () => {
  assert.equal(
    formatStageTargetLabel({ goalType: 'weight_loss', targetValue: 66, unit: 'kg' }),
    '66 kg'
  )
  assert.equal(
    formatStageTargetLabel({ goalType: 'numeric_up', targetValue: 4.5, unit: 'km' }),
    '4.5 km'
  )
  assert.equal(
    formatStageTargetLabel({ goalType: 'milestone_only', targetValue: 1, unit: '' }),
    ''
  )
})

test('buildEvenlySpacedStages computes exact numeric targetValue and targetLabel for both down and up goals', () => {
  const baseStages = [1, 2, 3, 4, 5].map(index => ({
    index,
    title: `第 ${index} 站`,
    targetLabel: '',
    targetValue: 0,
    rewardTitle: '小犒賞',
    unlocked: false
  }))

  const downStages = buildEvenlySpacedStages({
    goalType: 'weight_loss',
    startValue: 68,
    targetValue: 58,
    unit: 'kg',
    stages: baseStages
  })
  assert.deepEqual(downStages.map(s => s.targetValue), [66, 64, 62, 60, 58])
  assert.deepEqual(downStages.map(s => s.targetLabel), ['66 kg', '64 kg', '62 kg', '60 kg', '58 kg'])

  const upStages = buildEvenlySpacedStages({
    goalType: 'numeric_up',
    startValue: 0,
    targetValue: 10,
    unit: 'km',
    stages: baseStages
  })
  assert.deepEqual(upStages.map(s => s.targetValue), [2, 4, 6, 8, 10])
  assert.deepEqual(upStages.map(s => s.targetLabel), ['2 km', '4 km', '6 km', '8 km', '10 km'])
})
