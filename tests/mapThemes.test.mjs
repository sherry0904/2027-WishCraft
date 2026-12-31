import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import {
  MAP_THEMES,
  MAP_THEME_LIST,
  getMapTheme,
  getThemeStation,
  interpolateThemePoint,
  resolveSideBySideLateralShift
} from '../app/config/mapThemes.ts'

test('MAP_THEMES exposes 6 seasonal 3D themes with existing assets, 6 co-located landmarks, and generic effects', () => {
  assert.equal(MAP_THEME_LIST.length, 6)
  for (const id of ['fresh', 'island', 'sakura', 'starlight', 'autumn', 'desert']) {
    assert.ok(MAP_THEMES[id], `Missing expected seasonal theme: ${id}`)
  }
  // Verify the 3 newly redrawn themes have completely independent road geometries from fresh
  for (const id of ['island', 'sakura', 'starlight']) {
    assert.notDeepEqual(MAP_THEMES[id].waypoints, MAP_THEMES.fresh.waypoints, `${id} should use its own independent waypoints`)
  }
  for (const theme of MAP_THEME_LIST) {
    assert.ok(theme.badge && theme.name && theme.description)
    assert.equal(existsSync(new URL(`../public${theme.image}`, import.meta.url)), true, `Missing map image: ${theme.image}`)
    assert.ok(theme.waypoints.length >= 25)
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

test('getMapTheme and getThemeStation resolve active seasonal themes with safe fallbacks', () => {
  assert.equal(getMapTheme('fresh').id, 'fresh')
  assert.equal(getMapTheme('island').id, 'island')
  assert.equal(getMapTheme('sakura').id, 'sakura')
  assert.equal(getMapTheme('starlight').id, 'starlight')
  assert.equal(getMapTheme('autumn').id, 'autumn')
  assert.equal(getMapTheme('desert').id, 'desert')
  assert.equal(getMapTheme('storybook').id, 'fresh')
  assert.equal(getMapTheme('classic').id, 'fresh')
  assert.equal(getMapTheme('future-unknown').id, 'fresh')
  assert.equal(getThemeStation('fresh', 0).name, '啟程營地')
  assert.equal(getThemeStation('island', 5).name, '海角紅白燈塔')
  assert.equal(getThemeStation('sakura', 5).name, '春櫻三重木塔')
  assert.equal(getThemeStation('starlight', 5).name, '極光新月觀星亭')
  assert.equal(getThemeStation('autumn', 5).name, '秋山展望塔')
  assert.equal(getThemeStation('desert', 5).name, '暮光天文台')
  assert.equal(getThemeStation('fresh', 99).name, '啟程營地')
})

test('space map_theme SQL migration adds idempotent spaces.map_theme column', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261230_space_map_theme.sql', import.meta.url), 'utf8')
  assert.match(sql, /alter table public\.spaces/i)
  assert.match(sql, /add column if not exists map_theme text not null default 'fresh'/i)
})

test('interpolateThemePoint clamps progress to [0, 100], respects safe top margin, and applies side-by-side offsets', () => {
  const theme = MAP_THEMES.fresh
  const start = interpolateThemePoint(theme, -10)
  const end = interpolateThemePoint(theme, 120)
  assert.equal(start.left, theme.waypoints[0].left)
  assert.equal(start.top, theme.waypoints[0].top)
  assert.ok(end.top >= 19, 'Summit avatar should stay below top season bar')

  const leftSide = interpolateThemePoint(theme, 0, -7.5, 0)
  const rightSide = interpolateThemePoint(theme, 0, 7.5, 0)
  assert.ok(rightSide.left - leftSide.left >= 14, 'Two players at 0% should stand cleanly side by side without overlapping')
})

test('resolveSideBySideLateralShift always places higher-progress player on the forward side of the trail', () => {
  // On island (0% -> 10% heads RIGHT), 3% player must be on the RIGHT (+7.5) ahead of 0% player (-7.5)
  const islandOffsets = resolveSideBySideLateralShift(MAP_THEMES.island, 'A', 3, 0, false)
  assert.equal(islandOffsets.meLateral, 7.5)
  assert.equal(islandOffsets.partnerLateral, -7.5)

  // On fresh (0% -> 10% heads LEFT), 3% player must be on the LEFT (-7.5) ahead of 0% player (+7.5)
  const freshOffsets = resolveSideBySideLateralShift(MAP_THEMES.fresh, 'A', 3, 0, false)
  assert.equal(freshOffsets.meLateral, -7.5)
  assert.equal(freshOffsets.partnerLateral, 7.5)

  // Exact tie (0% vs 0%) keeps deterministic A-left / B-right across both devices
  const tieA = resolveSideBySideLateralShift(MAP_THEMES.fresh, 'A', 0, 0, false)
  const tieB = resolveSideBySideLateralShift(MAP_THEMES.fresh, 'B', 0, 0, false)
  assert.equal(tieA.meLateral, -7.5)
  assert.equal(tieB.meLateral, 7.5)
})
