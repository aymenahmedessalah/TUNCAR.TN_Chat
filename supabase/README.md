# TUNCAR.TN backend setup

The application is not production-connected until this migration has been applied to a Supabase project and the public client configuration is supplied. Do not use the localStorage authentication helpers or sample marketplace records as production data.

## 1. Create the Supabase project

Create a project in the region closest to the initial Tunisian customer base (compare latency before choosing the final region). Keep the project owner account protected with MFA.

## 2. Apply the database migration

In Supabase Dashboard → SQL Editor, run the complete file:

`supabase/migrations/202612040001_initial_marketplace_schema.sql`

It creates:
- Customer/seller profiles and controlled roles.
- Vehicle make → model → generation → engine catalogue.
- Parts, OEM references and engine-level fitment records.
- Seller listings, stock, condition and listing-to-engine compatibility.
- Orders, order items and an append-only event timeline.
- Seller onboarding applications.
- Listing image storage bucket and ownership policies.
- Row-level security policies and server-side checkout/status RPCs.

The migration deliberately does not seed fake vehicle fitment or fake seller listings. Catalog data must be curated and verified before it can be used to claim compatibility.

## 3. Configure the first owner

Create your user through Supabase Auth first. Find its UUID under Authentication → Users, then run this once in the SQL Editor as the project owner:

```sql
update public.profiles
set role = 'owner'
where id = 'YOUR_AUTH_USER_UUID';
```

Never add a hardcoded owner password, owner UUID, service-role key or admin bypass to frontend code. The profile role is not editable by the browser.

## 4. Browser environment

Set these values in local `.env.local` and the hosting provider's environment settings:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Only the publishable/anon key belongs in the browser. Never prefix a service-role key with `VITE_` or commit secrets to Git.

## 5. Important checkout behavior

Checkout must call `place_order` with a listing ID, quantity, selected engine ID and delivery details. The database rechecks listing status, seller, stock and exact engine fitment while locking the listing row, calculates the amount from the stored price, creates the order and reserves stock atomically.

Do not create orders by inserting browser-supplied totals. Payment collection, refunds and escrow are not included in this migration and must be integrated only after a Tunisian payment provider and its legal/settlement requirements are confirmed.

## 6. Current limitations

This migration is the production data/security foundation, not a claim that the entire marketplace is already live. The current React screens still contain sample data and simulated actions and must be migrated to authenticated database queries before launch. Vehicle catalogue data, OEM fitments, seller listings, VIN decoding, carrier tracking, payment processing and live owner analytics still require real data/providers and integration tests.
