import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveAppScreen } from '../app/utils/appScreen.ts'

const base = {
  isClientReady: true,
  isConfigured: true,
  authLoading: false,
  isAuthenticated: false,
  bypassAuthForDemo: false,
  isPasswordRecovery: false,
  hasCompletedOnboarding: false
}

test('returns loading during SSR / before client mount', () => {
  assert.equal(resolveAppScreen({ ...base, isClientReady: false }), 'loading')
  assert.equal(resolveAppScreen({ ...base, isClientReady: false, isConfigured: false }), 'loading')
})

test('returns loading while Supabase auth session is still checking', () => {
  assert.equal(resolveAppScreen({ ...base, authLoading: true }), 'loading')
  assert.equal(
    resolveAppScreen({ ...base, authLoading: true, isAuthenticated: true, hasCompletedOnboarding: true }),
    'loading'
  )
})

test('returns auth for password recovery even when already authenticated', () => {
  assert.equal(
    resolveAppScreen({
      ...base,
      isAuthenticated: true,
      hasCompletedOnboarding: true,
      isPasswordRecovery: true
    }),
    'auth'
  )
})

test('returns auth when Supabase is configured and user is neither logged in nor in demo mode', () => {
  assert.equal(resolveAppScreen({ ...base }), 'auth')
  assert.equal(resolveAppScreen({ ...base, hasCompletedOnboarding: true }), 'auth')
})

test('returns onboarding when authenticated or in demo mode without completed onboarding', () => {
  assert.equal(resolveAppScreen({ ...base, isAuthenticated: true, hasCompletedOnboarding: false }), 'onboarding')
  assert.equal(resolveAppScreen({ ...base, bypassAuthForDemo: true, hasCompletedOnboarding: false }), 'onboarding')
  assert.equal(resolveAppScreen({ ...base, isConfigured: false, hasCompletedOnboarding: false }), 'onboarding')
})

test('returns ready only when client is mounted, access is granted, and onboarding is complete', () => {
  assert.equal(resolveAppScreen({ ...base, isAuthenticated: true, hasCompletedOnboarding: true }), 'ready')
  assert.equal(resolveAppScreen({ ...base, bypassAuthForDemo: true, hasCompletedOnboarding: true }), 'ready')
  assert.equal(resolveAppScreen({ ...base, isConfigured: false, hasCompletedOnboarding: true }), 'ready')
})
