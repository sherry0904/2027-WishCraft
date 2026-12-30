import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getAnnualRecapSurpriseYear,
  pickAnnualDuoTitle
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
