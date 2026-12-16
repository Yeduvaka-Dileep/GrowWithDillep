import type { RouteObject } from 'react-router'

/** Learning routes. The app router places them behind `RequireAuth` (content needs an account). */
export const learningRoutes: RouteObject[] = [
  {
    path: 'learn/:slug',
    lazy: async () => ({ Component: (await import('./pages/CoursePlayerPage')).CoursePlayerPage }),
  },
  {
    path: 'downloads',
    lazy: async () => ({ Component: (await import('./pages/DownloadsPage')).DownloadsPage }),
  },
]
