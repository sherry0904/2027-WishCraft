export type AppScreen = 'loading' | 'auth' | 'onboarding' | 'ready'

export interface AppScreenInput {
  isClientReady: boolean
  isConfigured: boolean
  authLoading: boolean
  isAuthenticated: boolean
  bypassAuthForDemo: boolean
  isPasswordRecovery: boolean
  hasCompletedOnboarding: boolean
}

/**
 * 單一畫面狀態機：將原本分散在 index.vue、AuthGateModal、OnboardingWizard 的顯示布林值
 * 收斂為互斥的四個明確狀態（loading | auth | onboarding | ready），消除過場閃爍與狀態耦合。
 */
export function resolveAppScreen(input: AppScreenInput): AppScreen {
  if (!input.isClientReady || (input.isConfigured && input.authLoading)) {
    return 'loading'
  }

  if (input.isConfigured && input.isPasswordRecovery) {
    return 'auth'
  }

  if (input.isConfigured && !input.isAuthenticated && !input.bypassAuthForDemo) {
    return 'auth'
  }

  if (!input.hasCompletedOnboarding) {
    return 'onboarding'
  }

  return 'ready'
}
