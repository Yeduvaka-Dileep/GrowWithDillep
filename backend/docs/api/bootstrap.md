# bootstrap: everything the app shows, in one call

`GET /api/v1/bootstrap` (code: `app/modules/bootstrap/routes.py`). Works signed in or not; the answer depends
on who asks. The frontend calls it at start-up, after login/logout and after every change, and fills its
Redux slices from it.

```jsonc
{
  "version",                        // same value as /bootstrap/version
  "site": { "brand", "theme", "announcement", "menu", "footer", "seo", "popup", "homepage", "chat" },
  "legalPages": [LegalPage],
  "catalog": { "categories", "sections", "courses", "products" },   // published only; staff see drafts
  "exams": [Exam],
  "prompts": { "categories": [PromptCategory], "prompts": [Prompt] }, // drafts for content.write
  "reviews": [Review],              // approved + my own
  "payments": { "provider" },       // "mock" (test mode, no money moves) or "razorpay"
  "me": null | {                    // signed in
    "userId",
    "entitlements", "orders", "cart", "wishlist", "downloads", "examReminders",
    "notifications": { "broadcasts", "read", "cleared" },
    "coupons",                      // offers I may use (others' use shown only as "other")
    "referralCode"
  },
  "admin": null | {                 // staff; each part only with its permission
    "permissions",
    "accounts", "entitlements",     // users.view | access.grant | admins.manage
    "orders",                       // orders.view
    "coupons",                      // products.write | access.grant | users.view
    "carts", "wishlists",           // users.view
    "batches",                      // access.grant
    "audit",                        // admins.manage: everything; others: reminder entries only
    "reviews",                      // content.write
    "media",                        // content.view | site.write
    "broadcasts", "examReminders"   // site.write
  }
}
```

**Staying in sync:** `GET /bootstrap/version` → `{ version }`, a short fingerprint of what this caller would get.
Open pages ask for it every 15 seconds while visible (`frontend/src/app/providers/LiveUpdates.tsx`) and load
`/bootstrap` again only when it changed, so an admin's change reaches everyone without a reload. Every admin change
must therefore write an activity log entry (`audit`), which the fingerprint uses.

**Expired access token → 401** (never a visitor's answer): the website then refreshes the token and asks again.

**Why one call:** the catalogue and admin lists are small at launch (tens of courses, thousands of users), so
one request is faster than a dozen. Every part also has its own endpoint (other documents) for when lists grow
and need paging.
