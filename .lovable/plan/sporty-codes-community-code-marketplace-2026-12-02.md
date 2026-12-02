# Sporty Codes Community Code Marketplace

## Goal
Upgrade the existing Sporty Codes home feed into a community betting-code marketplace, using the supplied image as a visual reference while preserving the current brand, accounts, records, payment rules, VIP access, Shorts, navigation, and admin authorization.

## Scope
Build only the requirements from sections 1–9. The root route becomes the default **For You** feed with **Following** as its companion. Keep the existing Sure Odds publishing and unlock behavior accessible and include admin-published picks in For You; leave Shorts and unrelated screens intact. Keep guest browsing available where it currently exists, while requiring sign-in for publishing, following, voting, commenting, purchasing, and publisher earnings.

### Feed and publishing
- Combine active admin picks and approved community codes in For You; Following contains only eligible community posts from accounts the signed-in user follows.
- Fetch small cursor-based batches, avoid duplicates, and provide skeleton, empty, retry, and end-of-feed states.
- Add a mobile-first code composer with an admin-managed platform directory and approved uploaded logos, full odds/stake/return/price/confidence/match/market/schedule details, notes and optional image, validation, and an exact public preview before publishing.
- Calculate total return as stake × odds and net profit as return − stake; store activation/expiry timestamps consistently and show local time.
- New posts enter a moderator approval queue before becoming purchasable; add the queue and decision controls under the existing admin authorization.

### Profiles and community safety
- Extend existing profiles and follow relationships; do not create another account system or trust client-supplied counts.
- Add one unique trust/untrust vote per voter and publisher, disallow self-votes, and calculate counts server-side.
- At 1,000 distinct untrusting accounts, block new publishing pending review; add appeal and admin review/reinstatement history.
- Add post comments, replies, reports, sharing, and private notifications using the existing account and notification systems.
- Show historical accuracy only from settled, reviewed results; never infer platform verification from popularity.

### Locked content, purchases, and earnings
- Keep public card metadata separate from booking codes, selections, and protected match details. Only an authorized purchase response may return locked details; previews, feed payloads, HTML, and storage must not contain them.
- Use the existing wallet as the only purchase method in this scope. Do not enable UfitPay or reopen manual screenshot deposits. A server-side atomic wallet transaction must check sign-in, self-purchase, availability, existing ownership, balance, and an idempotency reference before granting access.
- Split each completed purchase 80% to the publisher and 20% to SPORTY CODES (₦40/₦10 on a ₦50 sale), calculated on the server and recorded in an auditable ledger. Reuse existing wallets and withdrawal approvals; do not create another wallet.
- Preserve buyers’ purchased versions and history after a post is archived. Material edits after purchase require a recorded revision, preserved original, reason, moderation, and buyer notification. Reversals/refunds must be audited and cannot be performed by client-side balance edits.
- Add a publisher area for drafts, moderation, active/expired/suspended/settled codes, purchases, per-post earnings, pending/available totals, and withdrawal history.

## Technical approach
- Reuse `profiles`, `follows`, `user_roles`, `wallets`, `notifications`, `admin_audit_log`, existing Sure Odds data, and existing admin routes. Add only marketplace-specific records for platforms, public code previews, protected code details, versions, purchases, ledger entries, reputation, moderation/appeals, comments, and reports.
- Apply additive migrations with explicit grants and RLS. Keep roles in `user_roles`; use `is_admin_user` for admin actions. Use authenticated database functions for publication, votes, purchases, and wallet changes; derive ownership from `auth.uid()` and never accept caller-supplied wallet/reputation totals.
- Preserve the original Sure Odds page under an accessible route while the root route becomes the requested community feed; reuse its existing card/payment/VIP behavior rather than replacing those systems.
- Use existing semantic design tokens, buttons, dialogs, loaders, and Sporty Codes red/black visual language. Treat the uploaded mockup as reference only, not as an app image.

## Verification
- Test return/profit arithmetic, the 80/20 split, idempotent purchases, self-purchase/self-vote rejection, the 1,000-vote restriction, owner-only management, and purchased-version access.
- Verify public and Following feed isolation, pagination without duplicate cards, private locked-content responses, wallet/ledger consistency, and notifications to the intended user.
- Exercise the signed-in publish → moderation → purchase → unlock → purchase-history flow and confirm existing Sure Odds, VIP, wallet withdrawals, Shorts, login, and admin access remain available.
