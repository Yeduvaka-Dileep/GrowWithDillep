import type { RouteObject } from 'react-router'

/** Checkout routes. The app router places them behind `RequireAuth`. */
export const checkoutRoutes: RouteObject[] = [
  {
    path: 'checkout/:priceId',
    lazy: async () => ({ Component: (await import('./pages/CheckoutPage')).CheckoutPage }),
  },
  {
    path: 'checkout/success/:orderId',
    lazy: async () => ({ Component: (await import('./pages/OrderSuccessPage')).OrderSuccessPage }),
  },
]

/** The cart is public (visitors can fill it); paying asks them to log in. */
export const cartRoutes: RouteObject[] = [
  {
    path: 'cart',
    lazy: async () => ({ Component: (await import('./pages/CartPage')).CartPage }),
  },
]
