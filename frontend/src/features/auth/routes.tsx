import type { RouteObject } from 'react-router'

/** Public auth routes. Pages are lazy-loaded so they are split into their own chunk. */
export const authRoutes: RouteObject[] = [
  {
    path: 'login',
    lazy: async () => ({ Component: (await import('./pages/LoginPage')).LoginPage }),
  },
  {
    path: 'register',
    lazy: async () => ({ Component: (await import('./pages/RegisterPage')).RegisterPage }),
  },
  {
    path: 'auth/complete',
    lazy: async () => ({ Component: (await import('./pages/AuthCompletePage')).AuthCompletePage }),
  },
  {
    path: 'forgot-password',
    lazy: async () => ({
      Component: (await import('./pages/ForgotPasswordPage')).ForgotPasswordPage,
    }),
  },
  {
    path: 'reset-password',
    lazy: async () => ({
      Component: (await import('./pages/ResetPasswordPage')).ResetPasswordPage,
    }),
  },
  {
    path: 'verify-email',
    lazy: async () => ({ Component: (await import('./pages/VerifyEmailPage')).VerifyEmailPage }),
  },
]
