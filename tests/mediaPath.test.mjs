import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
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
