import { lazy } from 'react'
import type { RouteObject } from 'react-router'

const BlogPage = lazy(() => import('./pages/BlogPage').then((m) => ({ default: m.BlogPage })))
const BlogDetailPage = lazy(() =>
  import('./pages/BlogDetailPage').then((m) => ({ default: m.BlogDetailPage })),
)

export const blogRoutes: RouteObject[] = [
  { path: '/blog', Component: BlogPage },
  { path: '/blog/:slug', Component: BlogDetailPage },
]
