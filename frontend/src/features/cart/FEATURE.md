# Feature: cart

Client state for the **cart** and the **wishlist**. The cart page and multi-course payment live in checkout
(`/cart`); the wishlist page in account. Keeping this feature tiny (it imports only auth) avoids import cycles.

## Core business logic

- **Buy one or many.** A learner can pay for one plan from the course page, or add several courses to the cart and
  pay for them together (checkout `payForCart`: one payment, one order per plan linked by `groupId`).
- **One plan per course.** Adding another plan of the same product replaces the first. At most `MAX_CART_ITEMS`
  (10) lines.
- **Visitors must log in first.** Any click, including Add to cart and the wishlist heart, sends a visitor to log
  in and back (`VisitorGate`, plus `useRequireLogin` inside the actions). A guest cart saved earlier in this browser (`localStorage` `guest_cart`) is still merged into
  the account's cart at login by `CartSync` (no duplicates).
- Paid plans leave the cart (`itemsPurchased`). Signed-in carts are kept per user so the admin can see
  **abandoned carts**.
- **Wishlist:** toggle a course (heart on cards and course page). Offers on wishlist courses show in the bell.

## Public API (`index.ts`)

`AddToCartButton`, `CartButton` (header badge), `CartSync`, `WishlistButton`, `useCart`, `useWishlist`,
`selectCarts` (admin), `CartItem`, `MAX_CART_ITEMS`.

## Data and API

The cart and wishlist come with `/bootstrap` (`me.cart`, `me.wishlist`). `CartSync` saves changes with
`PUT /me/cart` and `PUT /me/wishlist` (`userCartSaved`); the admin reads every cart from `admin.carts`
(`/admin/carts`). Data comes from the API (`backend/docs/api/`). `GET /bootstrap` fills the Redux slices at start-up and after every change (`src/api/serverData.ts`); hooks keep the TanStack Query result shape through `useServerQuery`.

## Tests

`utils.test.ts` (replace plan of the same course, limit, merge, toggle); checkout's cart tests cover paying.
