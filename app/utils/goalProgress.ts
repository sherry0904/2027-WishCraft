import type { TravelerProfile } from '~/types/wishcraft'

export function calculateGoalProgress(traveler: TravelerProfile): number {
  let goalPct = 0
  if (traveler.goalType === 'milestone_only') {
    const doneStages = traveler.stages.filter(stage => stage.unlocked).length
    goalPct = (doneStages / Math.max(1, traveler.stages.length)) * 100
  } else {
    const latestValue = traveler.metricLogs.length
      ? traveler.metricLogs[traveler.metricLogs.length - 1].value
      : traveler.currentValue
    if (traveler.goalType === 'weight_loss') {
      const totalDrop = Math.max(0.1, traveler.startValue - traveler.targetValue)
      goalPct = Math.max(0, Math.min(100, ((traveler.startValue - latestValue) / totalDrop) * 100))
    } else {
      const totalGain = Math.max(0.1, traveler.targetValue - traveler.startValue)
      goalPct = Math.max(0, Math.min(100, ((latestValue - traveler.startValue) / totalGain) * 100))
    }
  }
  return Math.max(0, Math.min(100, Math.round(goalPct * 10) / 10))
}
