import type { RouteObject } from 'react-router'

/** Learner account routes. The app router places them behind `RequireAuth`. */
export const accountRoutes: RouteObject[] = [
  {
    path: 'welcome',
    lazy: async () => ({ Component: (await import('./pages/WelcomePage')).WelcomePage }),
  },
  {
    path: 'account',
    lazy: async () => ({ Component: (await import('./components/AccountLayout')).AccountLayout }),
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import('./pages/AccountDashboardPage')).AccountDashboardPage,
        }),
      },
      {
        path: 'profile',
        lazy: async () => ({ Component: (await import('./pages/ProfilePage')).ProfilePage }),
      },
      {
        path: 'orders',
        lazy: async () => ({ Component: (await import('./pages/OrdersPage')).OrdersPage }),
      },
      {
        path: 'refer',
        lazy: async () => ({ Component: (await import('./pages/ReferPage')).ReferPage }),
      },
      {
        path: 'wishlist',
        lazy: async () => ({ Component: (await import('./pages/WishlistPage')).WishlistPage }),
      },
      {
        path: 'orders/:orderId',
        lazy: async () => ({
          Component: (await import('./pages/OrderReceiptPage')).OrderReceiptPage,
        }),
      },
    ],
  },
]
