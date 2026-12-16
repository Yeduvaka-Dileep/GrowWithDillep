import type { RouteObject } from 'react-router'

/** Public careers routes (inside `SiteLayout`). "Remind me" asks visitors to log in. */
export const careersRoutes: RouteObject[] = [
  {
    path: 'exams',
    lazy: async () => ({ Component: (await import('./pages/ExamCalendarPage')).ExamCalendarPage }),
  },
]
