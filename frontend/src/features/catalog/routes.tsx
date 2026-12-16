import { Navigate, type RouteObject } from 'react-router'

/** Public catalogue routes (lazy-loaded pages). */
export const catalogRoutes: RouteObject[] = [
  {
    path: 'courses',
    lazy: async () => ({ Component: (await import('./pages/CoursesPage')).CoursesPage }),
  },
  {
    path: 'free-resources',
    lazy: async () => ({
      Component: (await import('./pages/FreeResourcesPage')).FreeResourcesPage,
    }),
  },
  // The old address of Free resources (links people saved or shared).
  { path: 'free-courses', element: <Navigate to="/free-resources" replace /> },
  {
    path: 'courses/:slug',
    lazy: async () => ({ Component: (await import('./pages/CourseDetailPage')).CourseDetailPage }),
  },
]
