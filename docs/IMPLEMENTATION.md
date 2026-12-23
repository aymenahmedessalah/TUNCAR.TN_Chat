# TUNCAR.TN implementation notes

## Current branch
Work is isolated on `feature/tuncar-marketplace-foundation`. The default branch is unchanged.

## UI preview
The new React interface is an interactive frontend preview with:
- FR / EN / AR language switch and RTL layout for Arabic.
- TND / EUR / USD display selector (sample conversion values only).
- Separate VIN lookup page and part name/reference search.
- Product price labels, order timeline and evidence-selection preview.
- Seller subscription plan comparison.
- Owner overview with sample regional sales, revenue, users, transactions and monitoring panels.

**Important:** the interface uses clearly identified demo data. Login, VIN decoding, payments, carrier tracking, secure evidence storage, invoice generation, real analytics and owner actions are not live integrations.

## Backend setup required
1. Create a Supabase project in a suitable region.
2. Apply `supabase/migrations/202612030001_marketplace_foundation.sql` after reviewing it.
3. Configure Supabase Auth email/password and email confirmation.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the deployment environment. Never put a service-role key in browser code.
5. Assign the first owner role from a trusted SQL/editor session. Do not expose self-service role assignment.
6. Add Edge Functions or a trusted backend for order creation, payment webhooks, commission snapshots, seller payouts, invoice numbering, VIN decoding, price comparison, carrier webhooks, and audit logging.
7. Add private Storage buckets for order evidence and invoices with per-order authorization policies.
8. Complete RLS policies and automated policy tests before exposing the schema to production users.

## Commercial rules represented in schema
Starter: 0 TND/month, 8% commission, 20 active listings.
Professional: 39 TND/month, 6% commission, 300 active listings.
Business: 99 TND/month, 4% commission, 2,000 active listings.
These are proposed starting values and must be approved commercially. Commission rate is snapshotted per order.

## Price comparison
Compare only equivalent OEM/reference and verified compatible items, segmented by condition and relevant shipping/warranty attributes. Never compare used to new. Require a minimum comparable sample; otherwise return `insufficient_data`. Recalculate server-side and show methodology/time.

## Buyer and seller protection
Record append-only order events, packing/shipping/unboxing evidence, receipt confirmation and disputes. An unboxing upload is evidence, not automatic proof. Warranty rights and statutory consumer rights must not be reduced by a platform timer. Payment holds/release and refunds require a supported payment provider and legal review for Tunisia.

## Build verification
This branch was edited through the GitHub integration. No local npm install, TypeScript build, browser test or Supabase migration execution has been run in this environment. Run `npm ci && npm run build && npm run lint` before merging.
