import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const migrationSql = readFileSync(
  resolve('supabase/migrations/20261221_trip_lifecycle.sql'),
  'utf8'
)
const rollbackSql = readFileSync(
  resolve('supabase/migrations/20261221_trip_lifecycle_rollback.sql'),
  'utf8'
)
const rlsTestSql = readFileSync(
  resolve('tests/sql/trip_lifecycle_rls_and_rpc.sql'),
  'utf8'
)

test('migration enforces one active journey per user and two fixed seats at DB level', () => {
  assert.match(migrationSql, /create unique index if not exists idx_space_members_space_seat/i)
  assert.match(migrationSql, /create unique index if not exists idx_space_members_one_active_per_user[\s\S]*where status = 'active'/i)
  assert.match(migrationSql, /check \(seat_number in \(1, 2\)\)/i)
  assert.match(migrationSql, /check \(status in \('active', 'left'\)\)/i)
  assert.match(migrationSql, /check \(status in \('active', 'archived'\)\)/i)
})

test('migration aborts cleanly on preflight anomalies instead of deleting data', () => {
  assert.match(migrationSql, /raise exception '遷移中止：偵測到 % 位使用者同時有多筆進行中旅程紀錄/i)
  assert.match(migrationSql, /raise exception '遷移中止：偵測到 % 個空間成員超過 2 人/i)
  assert.doesNotMatch(migrationSql, /delete\s+from\s+public\.space_members/i)
  assert.doesNotMatch(migrationSql, /delete\s+from\s+public\.spaces/i)
})

test('migration defines all four atomic SECURITY DEFINER RPCs with row locks and search_path', () => {
  for (const fn of [
    'create_space_for_user',
    'join_space_by_code',
    'leave_current_space',
    'archive_current_space'
  ]) {
    assert.match(migrationSql, new RegExp(`create or replace function public\\.${fn}`, 'i'))
    assert.match(migrationSql, new RegExp(`grant execute on function public\\.${fn}`, 'i'))
  }
  assert.match(migrationSql, /set search_path = public, pg_temp/i)
  assert.match(migrationSql, /for update;/i)
})

test('migration blocks direct client tampering of lifecycle columns and restricts RLS to active members of active spaces', () => {
  assert.match(migrationSql, /trg_guard_space_member_lifecycle_columns/i)
  assert.match(migrationSql, /trg_guard_space_lifecycle_columns/i)
  assert.match(migrationSql, /m\.status = 'active'[\s\S]*s\.status = 'active'/i)
  assert.match(migrationSql, /drop policy if exists "spaces_insert_auth" on public\.spaces;/i)
  assert.match(migrationSql, /drop policy if exists "space_members_modify_self" on public\.space_members;/i)
})

test('rollback script reverts new RPCs, triggers, indexes, and restores legacy policies without dropping data columns', () => {
  assert.match(rollbackSql, /drop function if exists public\.create_space_for_user/i)
  assert.match(rollbackSql, /drop function if exists public\.leave_current_space/i)
  assert.match(rollbackSql, /drop function if exists public\.archive_current_space/i)
  assert.match(rollbackSql, /drop trigger if exists trg_guard_space_member_lifecycle_columns/i)
  assert.match(rollbackSql, /drop index if exists public\.idx_space_members_one_active_per_user/i)
  assert.doesNotMatch(rollbackSql, /drop column/i)
})

test('isolated SQL test script rolls back cleanly and covers negative RLS & lifecycle cases', () => {
  assert.match(rlsTestSql, /^begin;/im)
  assert.match(rlsTestSql, /rollback;\s*$/i)
  assert.match(rlsTestSql, /set local role authenticated/i)
  assert.match(rlsTestSql, /departed B can still read space 1/i)
  assert.match(rlsTestSql, /A should never see B new space 2/i)
  assert.match(rlsTestSql, /archived space 1 should reject rejoin/i)
})
