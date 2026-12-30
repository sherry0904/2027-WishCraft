import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildRematchGoalPresets,
  getAnnualRecapSurpriseYear,
  pickAnnualDuoTitle,
  summarizeAnnualPlayerSeasons
} from '../app/utils/annualRecapPoster.ts'

test('getAnnualRecapSurpriseYear activates Dec 20-31 for current year and Jan 1-7 for previous year', () => {
  assert.equal(getAnnualRecapSurpriseYear('2026-12-19', ['2026']), null)
  assert.equal(getAnnualRecapSurpriseYear('2026-12-20', ['2026']), '2026')
  assert.equal(getAnnualRecapSurpriseYear('2026-12-30', ['2026']), '2026')
  assert.equal(getAnnualRecapSurpriseYear('2026-12-31', ['2026']), '2026')
  assert.equal(getAnnualRecapSurpriseYear('2027-01-01', ['2027', '2026']), '2026')
  assert.equal(getAnnualRecapSurpriseYear('2027-01-07', ['2027', '2026']), '2026')
  assert.equal(getAnnualRecapSurpriseYear('2027-01-08', ['2027', '2026']), null)
  assert.equal(getAnnualRecapSurpriseYear('2027-06-15', ['2027', '2026']), null)
  // Returns null if target year has no records
  assert.equal(getAnnualRecapSurpriseYear('2027-01-03', ['2027']), null)
})

test('pickAnnualDuoTitle awards distinct warm titles based on yearly activity', () => {
  assert.equal(
    pickAnnualDuoTitle({
      totalSeasons: 2,
      totalPostcards: 5,
      totalSideQuests: 2,
      totalInteractionCards: 1,
      totalFulfilledWishes: 3,
      totalUnlockedStages: 4
    }).title,
    '圓夢收藏家'
  )

  assert.equal(
    pickAnnualDuoTitle({
      totalSeasons: 1,
      totalPostcards: 16,
      totalSideQuests: 2,
      totalInteractionCards: 1,
      totalFulfilledWishes: 0,
      totalUnlockedStages: 3
    }).title,
    '明信片情書大師'
  )

  assert.equal(
    pickAnnualDuoTitle({
      totalSeasons: 1,
      totalPostcards: 3,
      totalSideQuests: 8,
      totalInteractionCards: 5,
      totalFulfilledWishes: 1,
      totalUnlockedStages: 2
    }).title,
    '默契支線探險隊'
  )

  assert.equal(
    pickAnnualDuoTitle({
      totalSeasons: 3,
      totalPostcards: 4,
      totalSideQuests: 2,
      totalInteractionCards: 1,
      totalFulfilledWishes: 1,
      totalUnlockedStages: 9
    }).title,
    '並肩長跑拍檔'
  )

  assert.equal(
    pickAnnualDuoTitle({
      totalSeasons: 1,
      totalPostcards: 1,
      totalSideQuests: 0,
      totalInteractionCards: 0,
      totalFulfilledWishes: 0,
      totalUnlockedStages: 1
    }).title,
    '溫柔啟程旅伴'
  )
})


test('summarizeAnnualPlayerSeasons never merges different goals that share the same unit', () => {
  const res = summarizeAnnualPlayerSeasons([
    { goalTitle: '晨間慢跑', goalType: 'accumulate', startValue: 0, endValue: 80, unit: 'km', unlockedStages: 4 },
    { goalTitle: '河濱騎車', goalType: 'accumulate', startValue: 0, endValue: 120, unit: 'km', unlockedStages: 4 }
  ])
  assert.equal(res.mode, 'multi')
  assert.equal(res.headline, '走過 2 季 · 2 項目標')
  assert.equal(res.unlockedStages, 8)
  assert.deepEqual(res.highlights, ['晨間慢跑 +80 km', '河濱騎車 +120 km'])
})

test('summarizeAnnualPlayerSeasons merges only matching goalTitle + unit + goalType in a 5-season year', () => {
  const res = summarizeAnnualPlayerSeasons([
    { goalTitle: '深度閱讀', goalType: 'accumulate', startValue: 0, endValue: 10, unit: '本', unlockedStages: 5 },
    { goalTitle: '晨間慢跑', goalType: 'accumulate', startValue: 0, endValue: 80, unit: 'km', unlockedStages: 4 },
    { goalTitle: '深度閱讀', goalType: 'accumulate', startValue: 0, endValue: 12, unit: '本', unlockedStages: 5 },
    { goalTitle: '河濱騎車', goalType: 'accumulate', startValue: 0, endValue: 120, unit: 'km', unlockedStages: 4 },
    { goalTitle: '健康減重', goalType: 'weight_loss', startValue: 72, endValue: 68, unit: 'kg', unlockedStages: 4 }
  ])
  assert.equal(res.mode, 'multi')
  assert.equal(res.headline, '走過 5 季 · 4 項目標')
  assert.equal(res.distinctGoalsCount, 4)
  assert.equal(res.unlockedStages, 22)
  assert.deepEqual(res.highlights, [
    '深度閱讀 +22 本（2季）',
    '晨間慢跑 +80 km',
    '河濱騎車 +120 km',
    '健康減重 -4 kg'
  ])
})

test('summarizeAnnualPlayerSeasons sums same accumulate goal and tracks continuous state for weight_loss', () => {
  const acc = summarizeAnnualPlayerSeasons([
    { goalTitle: '閱讀', goalType: 'accumulate', startValue: 0, endValue: 10, unit: '本', unlockedStages: 5 },
    { goalTitle: '閱讀', goalType: 'accumulate', startValue: 0, endValue: 15, unit: '本', unlockedStages: 5 }
  ])
  assert.equal(acc.mode, 'numeric')
  assert.equal(acc.headline, '+25 本')
  assert.equal(acc.detailShort, '閱讀 · 橫跨 2 季累積')

  const wl = summarizeAnnualPlayerSeasons([
    { goalTitle: '健康減重', goalType: 'weight_loss', startValue: 65, endValue: 62, unit: 'kg', unlockedStages: 4 },
    { goalTitle: '健康減重', goalType: 'weight_loss', startValue: 62, endValue: 58.5, unit: 'kg', unlockedStages: 4 }
  ])
  assert.equal(wl.mode, 'numeric')
  assert.equal(wl.headline, '-6.5 kg')
  assert.equal(wl.detailShort, '健康減重 · 65 → 58.5 kg')
})


test('buildRematchGoalPresets deduplicates past goals and computes smart next-season targets', () => {
  const presets = buildRematchGoalPresets([
    { goalTitle: '深度閱讀', goalType: 'accumulate', startValue: 0, endValue: 20, targetValue: 20, unit: '本', unlockedStages: 5 },
    { goalTitle: '健康減重', goalType: 'weight_loss', startValue: 72, endValue: 69, targetValue: 66, unit: 'kg', unlockedStages: 3 },
    { goalTitle: '深度閱讀', goalType: 'accumulate', startValue: 0, endValue: 10, targetValue: 10, unit: '本', unlockedStages: 5 }
  ])
  assert.equal(presets.length, 2)
  assert.equal(presets[0].goalTitle, '深度閱讀')
  assert.equal(presets[0].timesPlayed, 2)
  assert.equal(presets[0].badge, '進階再戰')
  assert.equal(presets[0].suggestedStart, 0)
  assert.equal(presets[0].suggestedTarget, 20)

  assert.equal(presets[1].goalTitle, '健康減重')
  assert.equal(presets[1].badge, '續戰')
  assert.equal(presets[1].suggestedStart, 69)
  assert.equal(presets[1].suggestedTarget, 66)
})
