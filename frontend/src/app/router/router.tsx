import { createBrowserRouter, type RouteObject } from 'react-router'

import { RouteFallback } from '@/components/feedback'
import { accountRoutes } from '@/features/account'
import { adminRoutes } from '@/features/admin'
import { authRoutes, RequireAdmin, RequireAuth } from '@/features/auth'
import { blogRoutes } from '@/features/blog'
import { catalogRoutes } from '@/features/catalog'
import { careersRoutes } from '@/features/careers'
import { cartRoutes, checkoutRoutes } from '@/features/checkout'
import { cmsRoutes, SiteLayout } from '@/features/cms'
import { jobsRoutes } from '@/features/jobs'
import { learningRoutes } from '@/features/learning'
import { libraryRoutes } from '@/features/library'
import { promptsRoutes } from '@/features/prompts'

import { NotFoundPage } from './NotFoundPage'
import { RouteErrorBoundary } from './RouteErrorBoundary'

/**
 * The single route table (FRONTEND_RULES §10). Features own their route objects (lazy pages);
 * this file only arranges them and applies guards. Every public page can be viewed by visitors;
 * action buttons on them ask visitors to log in (`useRequireLogin`).
 */
export const routes: RouteObject[] = [
  {
    // The admin area has its own layout and is a separate lazy chunk (FRONTEND_RULES §10).
    // Non-admins get a 404, so the area is not advertised.
    path: '/admin',
    Component: RequireAdmin,
    ErrorBoundary: RouteErrorBoundary,
    HydrateFallback: RouteFallback,
    children: [{ ErrorBoundary: RouteErrorBoundary, children: adminRoutes }],
  },
  {
    path: '/',
    Component: SiteLayout,
    // Errors in the layout itself (rare) replace the whole page.
    ErrorBoundary: RouteErrorBoundary,
    HydrateFallback: RouteFallback,
    children: [
      {
        // Errors inside a page keep the header and footer visible.
        ErrorBoundary: RouteErrorBoundary,
        children: [
          ...cmsRoutes,
          ...catalogRoutes,
          ...authRoutes,
          ...cartRoutes,
          ...careersRoutes,
          ...jobsRoutes,
          ...blogRoutes,
          ...promptsRoutes,
          {
            Component: RequireAuth,
            children: [...libraryRoutes, ...learningRoutes, ...checkoutRoutes, ...accountRoutes],
          },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
