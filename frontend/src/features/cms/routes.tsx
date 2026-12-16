import type { RouteObject } from 'react-router'

/** Public CMS routes rendered inside `SiteLayout`. */
export const cmsRoutes: RouteObject[] = [
  {
    index: true,
    lazy: async () => ({ Component: (await import('./pages/HomePage')).HomePage }),
  },
  {
    path: 'legal/:slug',
    lazy: async () => ({ Component: (await import('./pages/LegalPage')).LegalPage }),
  },
]
