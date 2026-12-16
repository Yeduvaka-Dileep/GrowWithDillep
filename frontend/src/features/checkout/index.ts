/** Public API of the checkout feature. */
export { cartRoutes, checkoutRoutes } from './routes'
export { selectCoupons } from './store/couponsSlice'
export { orderGroup } from './utils'
export { selectOrders } from './store/ordersSlice'
export type {
  CartCouponCheck,
  Coupon,
  CouponCheck,
  DiscountType,
  Order,
  OrderRefund,
  OrderStatus,
} from './types'
export { couponState, describeDiscount, normalizeCode, type CouponState } from './utils'
