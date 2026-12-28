# Database Setup

You have **not** run migrations yet. Use the one-shot setup below.

## Recommended (fresh Supabase project)

1. Open your Supabase project → **SQL Editor** → **New query**
2. Open this file in the repo:

```text
supabase/COMPLETE_SETUP.sql
```

3. Copy **all** of it into the SQL Editor
4. Click **Run**
5. Confirm success (no red errors)

### Quick verify

Run this in SQL Editor:

```sql
SELECT conference, conference_name FROM registration_settings ORDER BY conference;
SELECT conference, count(*) FROM committees GROUP BY conference ORDER BY conference;
```

You should see:

- `junior` → SICMUN IX (MS)
- `high_school` → SICMUN IX (HS)
- Committees for both conferences

## Important

- Use **`COMPLETE_SETUP.sql` only** for a fresh database.
- Do **not** also run the numbered files in `supabase/migrations/` if you already ran `COMPLETE_SETUP.sql` (they would conflict / duplicate).

## After setup

1. Copy `.env.example` → `.env.local`
2. Fill in Supabase URL/keys + `DATABASE_URL` (Transaction pooler URI)
3. `npm run dev`
4. Sign up, then promote yourself to admin (below)
5. Open `/dashboard/admin`

Full checklist (Stripe, Resend, smoke tests): [`GETTING_STARTED.md`](../GETTING_STARTED.md)

## Existing databases (already ran COMPLETE_SETUP before)

If admin dashboard always redirects to the delegate dashboard, run:

```text
supabase/migrations/005_fix_role_grants.sql
```

in the SQL Editor once. That restores SELECT grants for `authenticated` / `service_role`.

## Promote an admin

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'your@email.com';
SELECT email, role FROM profiles WHERE email = 'your@email.com';
```

Sign out and back in after updating the role.
