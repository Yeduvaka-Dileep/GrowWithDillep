# cart: cart and wishlist

Code: `app/modules/cart/routes.py`. Signed-in users only (a visitor's cart lives in the browser and is merged at login).

| Method | Path            | Body / returns                                                         |
| ------ | --------------- | ---------------------------------------------------------------------- |
| GET    | `/me/cart`      | `[{ priceId, productId, addedAt }]`                                    |
| PUT    | `/me/cart`      | `{ items: [{ priceId, addedAt? }] }` → the saved cart (replaces it)    |
| GET    | `/me/wishlist`  | `courseId[]`                                                           |
| PUT    | `/me/wishlist`  | `{ courseIds }` → the saved list (replaces it)                         |

## Rules

- **One plan per course:** the last plan of the same product wins. At most **10** lines.
- Unknown plans and courses are dropped. Prices are not stored in the cart; checkout reads them again.
- Paid plans leave the cart automatically after a successful payment.
- The admin sees carts at `GET /admin/carts` (abandoned carts, see [admin](admin.md)).
