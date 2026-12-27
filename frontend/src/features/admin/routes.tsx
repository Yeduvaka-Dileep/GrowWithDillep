import type { RouteObject } from 'react-router'

import { RequireAdmin, type Permission } from '@/features/auth'

/** Pages that need a permission beyond "is staff". Guards are UX only; the server checks again. */
const guarded = (permission: Permission, children: RouteObject[]): RouteObject => ({
  element: <RequireAdmin permission={permission} />,
  children,
})

/**
 * Admin routes, mounted at `/admin` behind `RequireAdmin` by the app router. Every page is lazy, so
 * the admin area is a separate chunk.
 */
export const adminRoutes: RouteObject[] = [
  {
    lazy: async () => ({
      Component: (await import('./components/layout/AdminLayout')).AdminLayout,
    }),
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import('./pages/DashboardPage')).DashboardPage }),
      },
      guarded('content.view', [
        {
          path: 'courses',
          lazy: async () => ({
            Component: (await import('./pages/ContentListPage')).ContentListPage,
          }),
        },
      ]),
      guarded('resources.manage', [
        {
          path: 'free-resources',
          lazy: async () => ({
            Component: (await import('./pages/FreeResourcesPage')).FreeResourcesPage,
          }),
        },
        {
          path: 'free-resources/new',
          lazy: async () => ({
            Component: (await import('./pages/FreeResourceEditorPage')).FreeResourceEditorPage,
          }),
        },
        {
          path: 'free-resources/:courseId',
          lazy: async () => ({
            Component: (await import('./pages/FreeResourceEditorPage')).FreeResourceEditorPage,
          }),
        },
      ]),
      guarded('content.write', [
        {
          path: 'courses/new',
          lazy: async () => ({
            Component: (await import('./pages/CourseEditorPage')).CourseEditorPage,
          }),
        },
        {
          path: 'courses/:courseId',
          lazy: async () => ({
            Component: (await import('./pages/CourseEditorPage')).CourseEditorPage,
          }),
        },
        {
          path: 'prompts',
          lazy: async () => ({
            Component: (await import('./pages/PromptsAdminPage')).PromptsAdminPage,
          }),
        },
      ]),
      guarded('products.write', [
        {
          path: 'offers',
          lazy: async () => ({ Component: (await import('./pages/OffersPage')).OffersPage }),
        },
      ]),
      guarded('users.view', [
        {
          path: 'users',
          lazy: async () => ({ Component: (await import('./pages/UsersPage')).UsersPage }),
        },
        {
          path: 'users/:userId',
          lazy: async () => ({
            Component: (await import('./pages/UserDetailPage')).UserDetailPage,
          }),
        },
      ]),
      guarded('orders.view', [
        {
          path: 'revenue',
          lazy: async () => ({ Component: (await import('./pages/RevenuePage')).RevenuePage }),
        },
        {
          path: 'orders',
          lazy: async () => ({ Component: (await import('./pages/OrdersPage')).OrdersPage }),
        },
      ]),
      guarded('access.grant', [
        {
          path: 'renewals',
          lazy: async () => ({ Component: (await import('./pages/RenewalsPage')).RenewalsPage }),
        },
        {
          path: 'bulk',
          lazy: async () => ({
            Component: (await import('./pages/BulkAccessPage')).BulkAccessPage,
          }),
        },
      ]),
      guarded('site.write', [
        {
          path: 'site',
          lazy: async () => ({
            Component: (await import('./pages/SiteSettingsPage')).SiteSettingsPage,
          }),
        },
        {
          path: 'notifications',
          lazy: async () => ({
            Component: (await import('./pages/NotificationsAdminPage')).NotificationsAdminPage,
          }),
        },
        {
          path: 'careers',
          lazy: async () => ({
            Component: (await import('./pages/CareersAdminPage')).CareersAdminPage,
          }),
        },
        {
          path: 'jobs',
          lazy: async () => ({
            Component: (await import('./pages/JobsAdminPage')).JobsAdminPage,
          }),
        },
        {
          path: 'blog',
          lazy: async () => ({
            Component: (await import('./pages/BlogAdminPage')).BlogAdminPage,
          }),
        },
      ]),
      guarded('content.write', [
        {
          path: 'reviews',
          lazy: async () => ({
            Component: (await import('./pages/ReviewsAdminPage')).ReviewsAdminPage,
          }),
        },
      ]),
      guarded('users.view', [
        {
          path: 'carts',
          lazy: async () => ({
            Component: (await import('./pages/AbandonedCartsPage')).AbandonedCartsPage,
          }),
        },
      ]),
      guarded('admins.manage', [
        {
          path: 'team',
          lazy: async () => ({ Component: (await import('./pages/TeamPage')).TeamPage }),
        },
        {
          path: 'activity',
          lazy: async () => ({ Component: (await import('./pages/ActivityPage')).ActivityPage }),
        },
      ]),
      {
        path: '*',
        lazy: async () => ({
          Component: (await import('./pages/AdminNotFoundPage')).AdminNotFoundPage,
        }),
      },
    ],
  },
]
