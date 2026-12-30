import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAP_THEMES,
  MAP_THEME_LIST,
  getMapTheme,
  getThemeStation,
  interpolateThemePoint
} from '../app/config/mapThemes.ts'

test('MAP_THEMES exposes valid extensible themes with 6 co-located station landmarks and generic effects', () => {
  assert.ok(MAP_THEME_LIST.length >= 1)
  for (const theme of MAP_THEME_LIST) {
    assert.ok(theme.waypoints.length >= 5)
    assert.equal(theme.stationPins.length, 6)
    for (const pin of theme.stationPins) {
      assert.ok(pin.name && pin.subtitle && pin.borderAccent, `Station ${pin.index} in ${theme.id} should own its landmark metadata`)
    }
    const stagePins = theme.stationPins.filter(p => p.index >= 1)
    assert.equal(stagePins.length, 5)
    for (const pin of stagePins) {
      assert.ok(pin.effect, `Stage ${pin.index} in ${theme.id} should define a generic effect`)
    }
  }
})

test('getMapTheme and getThemeStation resolve theme landmarks with safe fallbacks', () => {
  assert.equal(getMapTheme('fresh').id, 'fresh')
  assert.equal(getMapTheme('storybook').id, 'fresh')
  assert.equal(getMapTheme('classic').id, 'fresh')
  assert.equal(getMapTheme('future-island').id, 'fresh')
  assert.equal(getThemeStation('fresh', 0).name, '啟程營地')
  assert.equal(getThemeStation('fresh', 1).name, '晨霧松林')
  assert.equal(getThemeStation('fresh', 5).name, '雪頂終點')
  assert.equal(getThemeStation('fresh', 99).name, '啟程營地')
})

test('interpolateThemePoint clamps progress to [0, 100] and respects safe top margin at summit', () => {
  const theme = MAP_THEMES.fresh
  const start = interpolateThemePoint(theme, -10)
  const end = interpolateThemePoint(theme, 120)
  assert.equal(start.left, theme.waypoints[0].left)
  assert.equal(start.top, theme.waypoints[0].top)
  assert.ok(end.top >= 19, 'Summit avatar should stay below top season bar')
})
