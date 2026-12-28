# API documentation

Base path: `/api`

Successful responses use `{ "success": true, "data": ... }`.
Errors use `{ "success": false, "error": { "message", "code" } }`.

Send `Authorization: Bearer <accessToken>` on protected routes.

## Authentication

| Method | Path | Access |
| --- | --- | --- |
| POST | `/auth/admin/login` | Public. Body: `email`, `password` |
| POST | `/auth/shop/login` | Public. Body: `identifier`, `password` |
| POST | `/auth/shop/accept-invite` | Public. Body: `token`, `password` |
| POST | `/auth/customer/register` | Public. Body: `fullName`, `mobile`, optional `email`, `password` |
| POST | `/auth/customer/send-otp` | Public. Body: `mobile`, `purpose` |
| POST | `/auth/customer/verify-otp` | Public. Body: `mobile`, `otp`, `purpose` |
| POST | `/auth/customer/login-password` | Public. Optional password login |
| POST | `/auth/refresh-token` | Public. Body: `refreshToken` |
| POST | `/auth/logout` | Authenticated |

## Admin

All admin routes require the `super_admin` role.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/admin/dashboard` | Platform totals |
| GET | `/admin/shops` | Shop list |
| POST | `/admin/shops` | Create a shop and owner |
| GET | `/admin/shops/:id` | Shop detail |
| PUT | `/admin/shops/:id` | Update a shop |
| DELETE | `/admin/shops/:id` | Deactivate a shop |
| POST | `/admin/shops/:id/approve` | Approve a shop |
| POST | `/admin/shops/:id/reject` | Reject a shop |
| GET | `/admin/owners` | Shop owners |
| GET | `/admin/customers` | Customer accounts |
| PUT | `/admin/customers/:id` | Update a customer |
| GET | `/admin/transactions` | All loyalty transactions |
| GET | `/admin/qr-activity` | QR sessions |
| GET | `/admin/rewards` | Rewards |
| GET | `/admin/redemptions` | Redemptions |
| GET | `/admin/reports` | Report rows. Query: `type` |
| GET | `/admin/reports/export` | Query: `type`, `format=csv\|xlsx` |
| GET | `/admin/settings` | Settings and plans |
| PUT | `/admin/settings` | Update settings |
| GET | `/admin/plans` | Subscription plans |
| POST | `/admin/plans` | Create a dynamic plan and its Razorpay billing plan when paid |
| PUT | `/admin/plans/:id` | Update a plan; existing subscriptions keep their original gateway plan |
| DELETE | `/admin/plans/:id` | Archive a plan from new shop checkouts |
| GET | `/admin/subscriptions` | Shop subscription records and payment counts |
| GET | `/admin/audit-logs` | Audit history |

## Shop

Shop routes require `shop_owner` or `shop_staff` and always use the authenticated shop id.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/shop/dashboard` | Shop statistics |
| GET | `/shop/profile` | Shop profile |
| GET | `/shop/subscription` | Published plans, current subscription and billing history |
| POST | `/shop/subscription/checkout` | Start free activation or create a Razorpay recurring checkout |
| POST | `/shop/subscription/verify` | Verify the Razorpay checkout signature and subscription |
| POST | `/shop/subscription/cancel` | Cancel automatic renewal at the billing-period end |
| POST | `/payments/razorpay/webhook` | Public Razorpay webhook; validates the raw body signature |
| PUT | `/shop/profile` | Update profile and hours |
| POST | `/shop/logo` | Upload a logo |
| GET | `/shop/offers` | List offers |
| POST | `/shop/offers` | Create an offer |
| GET | `/shop/offers/:id` | Offer detail |
| PUT | `/shop/offers/:id` | Update an offer |
| DELETE | `/shop/offers/:id` | Deactivate an offer |
| POST | `/shop/offers/:id/image` | Upload an offer image |
| GET | `/shop/customers` | Customers of this shop |
| GET | `/shop/loyalty-cards` | Loyalty cards of this shop |
| POST | `/shop/loyalty-cards/:id/adjust` | Audited stamp adjustment. Shop owner only |
| GET | `/shop/transactions` | Shop transactions |
| GET | `/shop/redemptions` | Shop redemptions |
| GET | `/shop/reports` | Shop reports |
| GET | `/shop/reports/export` | CSV or Excel export |
| GET | `/shop/qr-activity` | QR scans for this shop |
| GET | `/shop/staff` | Staff list |
| POST | `/shop/staff` | Add staff |
| GET | `/shop/settings` | Shop settings |
| PUT | `/shop/settings` | Update shop settings |

## QR and loyalty

| Method | Path | Access |
| --- | --- | --- |
| POST | `/qr/generate` | Customer. Returns a short-lived signed token |
| POST | `/qr/verify` | Shop. Body: `token`. Returns a scan ticket and this shop's cards |
| POST | `/loyalty/award-stamp` | Shop. Requires `Idempotency-Key`, `scanTicket`, `offerId`, `confirmed: true` |
| POST | `/loyalty/redeem-reward` | Shop. Requires `Idempotency-Key`, `scanTicket`, `confirmed: true` |
| GET | `/loyalty/my-cards` | Customer |
| GET | `/loyalty/my-cards/:id` | Customer card history |
| GET | `/loyalty/history` | Customer |
| GET | `/loyalty/my-rewards` | Customer. Optional `status` |

The server calculates stamp progress. A `currentStamps` value sent by a client is ignored.

## Customer

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/customer/home` | Home summary |
| GET | `/customer/shops` | Search and filter shops |
| GET | `/customer/shops/:id` | Shop details and offers |
| GET | `/customer/profile` | Profile |
| PUT | `/customer/profile` | Update profile |
| PUT | `/customer/settings` | Notification and privacy settings |
| POST | `/customer/mobile/send-otp` | Start mobile change |
| POST | `/customer/mobile/verify` | Confirm mobile change |
| POST | `/customer/delete-request` | Request account deletion |
| POST | `/customer/device-token` | Save an FCM token |
| GET | `/customer/notifications` | Notification list |
| POST | `/customer/notifications/:id/read` | Mark a notification read |

## Realtime

Socket.IO accepts an access token in `handshake.auth.token`. Customers join `customer:<id>` and shop users join `shop:<shopId>`. Loyalty changes emit `loyalty:updated`.
