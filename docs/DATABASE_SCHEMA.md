# Database schema

MongoDB collections used by Loyalty Rewards.

## users

Roles: `super_admin`, `shop_owner`, `shop_staff`, `customer`.

Stores name, mobile, email, password hash, status, profile image, shop id, FCM tokens, refresh token hashes, invitation hash, notification settings, and privacy settings.

Unique indexes apply to email, and to mobile plus role.

## shops

Shop name, owner, contact details, category, address, logo, description, status (`pending`, `active`, `inactive`, `rejected`), and opening hours.

## shopStaff

Links a staff user to one shop. Unique on shop and user.

## offers

Belongs to one shop. Stores reward type (`stamps` or `spend`), required stamps or spend threshold, reward description, dates, optional maximum redemptions, terms, status, and whether the cycle repeats after redemption.

## loyaltyCards

One card per customer, shop, and offer. Tracks current stamps, spend progress, cycle, lifetime stamps, and status.

## loyaltyTransactions

Auditable stamp, redemption, and adjustment records. Each row stores transaction id, optional idempotency key, customer, shop, offer, card, actor, stamps before and after, and timestamp.

The pair of shop id and idempotency key is unique when a key is present.

## rewards

Unlocked rewards with status `available`, `redeemed`, or `expired`. Unique on card and cycle.

## rewardRedemptions

One redemption per reward. `rewardId` is unique, which prevents a second redemption.

## qrSessions

Stores QR token id, customer, expiry, consumed flag, and the shop that verified the code. Expired sessions are removed by a TTL index.

## notifications

In-app notifications for customers.

## adminSettings

Platform brand, support contacts, QR lifetime, and maintenance mode.

## auditLogs

Authentication, shop changes, QR verification, stamps, redemptions, and adjustments.

## subscriptionPlans

Admin-managed plan catalog with monthly price, currency, description, features, availability and the immutable Razorpay plan ID used for paid subscriptions.

## shopSubscriptions

Shop owner’s selected plan, gateway subscription and payment IDs, subscription status, billing period, renewal cancellation state, verified charge history and processed webhook IDs.

## otpChallenges

Hashed OTP codes, purpose, expiry, and attempt count.
