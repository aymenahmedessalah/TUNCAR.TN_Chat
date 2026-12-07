# TUNCAR My Garage + AI Mechanic setup

## 1. Database

Review and run `supabase/migrations/20261206000100_garage_mechanic.sql` in the Supabase SQL Editor for project `wgubtckuwyoyrxvzoczw`.

It creates:
- `user_vehicles`: private user-owned vehicles, maximum five per account enforced by a database trigger.
- `mechanic_conversations` and `mechanic_messages`: private, vehicle-specific chat history.
- Row Level Security policies and explicit grants for authenticated users.

The migration has been committed to the feature branch but has **not** been applied to the hosted database. The application build must pass before merging this branch.

## 2. Vercel environment variables

In Vercel → Project Settings → Environment Variables, add:

- `AI_GATEWAY_API_KEY`: a Vercel AI Gateway API key (server-side only).
- `SUPABASE_URL`: `https://wgubtckuwyoyrxvzoczw.supabase.co`.
- `SUPABASE_PUBLISHABLE_KEY`: the project's publishable key. The existing `VITE_SUPABASE_PUBLISHABLE_KEY` is also accepted as a fallback.

Optional:
- `TUNCAR_AI_MODEL`: model routed through AI Gateway. Defaults to `openai/gpt-5.5`.

Do not prefix the AI Gateway key with `VITE_`; it must never be sent to the browser.

After adding variables, redeploy the Preview deployment.

## 3. Behaviour and safety

- The UI supports Arabic/Tunisian Arabic, French and English.
- AI requests require a valid signed-in Supabase session.
- AI responses are preliminary diagnostic guidance, not confirmed diagnoses.
- OEM references, torque values and vehicle-specific service procedures are not invented.
- CHARM/LEMON manuals are not copied into TUNCAR by this feature.
