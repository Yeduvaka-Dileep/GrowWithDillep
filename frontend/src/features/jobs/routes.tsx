import { lazy } from 'react'
import type { RouteObject } from 'react-router'

const JobsPage = lazy(() => import('./pages/JobsPage').then((m) => ({ default: m.JobsPage })))
const JobDetailPage = lazy(() =>
  import('./pages/JobDetailPage').then((m) => ({ default: m.JobDetailPage })),
)

export const jobsRoutes: RouteObject[] = [
  { path: '/jobs', Component: JobsPage },
  { path: '/jobs/:slug', Component: JobDetailPage },
]
