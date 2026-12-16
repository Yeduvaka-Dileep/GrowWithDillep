import type { RouteObject } from 'react-router'

/** Library routes. The app router places them behind `RequireAuth`. */
export const libraryRoutes: RouteObject[] = [
  {
    path: 'library',
    lazy: async () => ({ Component: (await import('./pages/MyLibraryPage')).MyLibraryPage }),
  },
]
