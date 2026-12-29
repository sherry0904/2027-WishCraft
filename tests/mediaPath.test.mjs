import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  createSignedUrlCache,
  extractPrivateMediaPath,
  toStorageRef,
  toStoredMediaValue
} from '../app/utils/mediaPath.ts'

test('extractPrivateMediaPath handles storage refs, legacy public URLs, and signed URLs', () => {
  assert.equal(
    extractPrivateMediaPath('storage://wishcraft-media/avatars/u-1/avatar.webp'),
    'avatars/u-1/avatar.webp'
  )
  assert.equal(
    extractPrivateMediaPath('https://demo.supabase.co/storage/v1/object/public/wishcraft-media/challenges/sp-1/2026-12-26-u-1.webp?t=12345'),
    'challenges/sp-1/2026-12-26-u-1.webp'
  )
  assert.equal(
    extractPrivateMediaPath('https://demo.supabase.co/storage/v1/object/sign/wishcraft-media/cards/sp-1/c-1.webp?token=abc.def.ghi'),
    'cards/sp-1/c-1.webp'
  )
})

test('extractPrivateMediaPath ignores local static assets, data URLs, and unrelated URLs', () => {
  assert.equal(extractPrivateMediaPath('/images/avatar-a.jpg'), null)
  assert.equal(extractPrivateMediaPath('data:image/webp;base64,AAAA'), null)
  assert.equal(extractPrivateMediaPath('https://example.com/photo.jpg'), null)
  assert.equal(extractPrivateMediaPath(''), null)
})

test('toStoredMediaValue normalizes signed and legacy public URLs to non-expiring storage refs', () => {
  const signed = 'https://demo.supabase.co/storage/v1/object/sign/wishcraft-media/avatars/u-1/avatar.webp?token=xyz'
  assert.equal(toStoredMediaValue(signed), toStorageRef('avatars/u-1/avatar.webp'))
  assert.equal(toStoredMediaValue('/images/avatar-b.jpg'), '/images/avatar-b.jpg')
})

test('private media SQL migration sets bucket private and enforces active-member RLS', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261226_private_media_bucket.sql', import.meta.url), 'utf8')
  assert.match(sql, /set public = false/i)
  assert.match(sql, /drop policy if exists "wishcraft_media_public_read"/i)
  assert.match(sql, /create or replace function public\.can_read_wishcraft_media/i)
  assert.match(sql, /create or replace function public\.can_write_wishcraft_media/i)
  assert.match(sql, /for select[\s\S]*can_read_wishcraft_media/i)
  assert.match(sql, /for insert[\s\S]*can_write_wishcraft_media/i)
  assert.match(sql, /for update[\s\S]*can_write_wishcraft_media/i)
  assert.match(sql, /for delete[\s\S]*can_write_wishcraft_media/i)
})

test('createSignedUrlCache reuses signed URLs within TTL, refreshes near expiry, and supports invalidation', () => {
  const cache = createSignedUrlCache({ ttlMs: 60_000, refreshBufferMs: 10_000 })
  const t0 = 1_000_000

  cache.set('/avatars/u-1/avatar.webp', 'https://demo.supabase.co/sign/a?token=1', t0)
  // Within valid window (40s elapsed, 20s remaining > 10s buffer) -> reuses exact URL
  assert.equal(cache.get('avatars/u-1/avatar.webp', t0 + 40_000), 'https://demo.supabase.co/sign/a?token=1')

  // Inside refresh buffer (51s elapsed, 9s remaining <= 10s buffer) -> expires and forces re-sign
  assert.equal(cache.get('avatars/u-1/avatar.webp', t0 + 51_000), null)

  // Invalidate on re-upload -> immediately clears cached URL
  cache.set('avatars/u-1/avatar.webp', 'https://demo.supabase.co/sign/a?token=2', t0 + 52_000)
  assert.equal(cache.get('avatars/u-1/avatar.webp', t0 + 53_000), 'https://demo.supabase.co/sign/a?token=2')
  cache.invalidate('avatars/u-1/avatar.webp')
  assert.equal(cache.get('avatars/u-1/avatar.webp', t0 + 53_000), null)

  // Clear on sign out -> clears all entries
  cache.set('avatars/u-1/avatar.webp', 'https://demo.supabase.co/sign/a?token=3', t0 + 60_000)
  cache.clear()
  assert.equal(cache.get('avatars/u-1/avatar.webp', t0 + 61_000), null)
})
