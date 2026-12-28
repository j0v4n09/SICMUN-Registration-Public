# Getting Started — SICMUN Registration

Follow these steps once to get the full app (Phases 1–5) running locally.

## What you need

- Node.js **20+**
- A [Supabase](https://supabase.com) project
- A [Stripe](https://stripe.com) account (test mode is fine)
- A [Resend](https://resend.com) account (optional for first UI pass; required for emails)

---

## 1. Install dependencies

```bash
cd SICMUN_Registration
npm install
```

---

## 2. Create your env file

```bash
cp .env.example .env.local
```

Fill in values from the sections below.

| Variable | Where to get it |
|----------|-----------------|
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → anon public |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → service_role (**secret**) |
| `DATABASE_URL` | Supabase → Settings → Database → Connection string → **Transaction** pooler URI |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe → Developers → API keys |
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys |
| `STRIPE_WEBHOOK_SECRET` | From `stripe listen` (step 6) |
| `RESEND_API_KEY` | Resend → API Keys |
| `RESEND_FROM_EMAIL` | Verified sender, e.g. `SICMUN <onboarding@resend.dev>` for tests |

---

## 3. Set up the database (one shot)

1. Open Supabase → **SQL Editor** → **New query**
2. Paste the entire contents of `supabase/COMPLETE_SETUP.sql`
3. Click **Run** (once)

Do **not** also run numbered files in `supabase/migrations/` after this.

### Verify

```sql
SELECT conference, conference_name FROM registration_settings ORDER BY conference;
SELECT conference, count(*) FROM committees GROUP BY conference ORDER BY conference;
```

You should see `junior` and `high_school` settings plus committees for both.

---

## 4. Configure Supabase Auth

1. Authentication → Providers → Email → enable email auth
2. Authentication → URL Configuration:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** `http://localhost:3000/auth/callback`

---

## 5. Create your admin account

1. Start the app (step 7) and sign up at `/signup` with your email
2. Confirm email if required
3. In Supabase SQL Editor, promote yourself:

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'your@email.com';
```

4. Sign out and sign back in, then open `/dashboard/admin`

---

## 6. Stripe webhooks (needed for paid registrations)

Install the CLI and forward events:

```bash
brew install stripe/stripe-cli/stripe
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the `whsec_...` signing secret into `.env.local` as `STRIPE_WEBHOOK_SECRET`, then restart `npm run dev`.

Test card: `4242 4242 4242 4242` (any future expiry / CVC).

---

## 7. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Keep `stripe listen` running in a second terminal when testing payments.

---

## Quick smoke checklist

| Path | Role | What to try |
|------|------|-------------|
| `/` | anyone | Landing page |
| `/signup` → `/login` | anyone | Auth |
| `/register` | delegate | Independent registration + payment |
| `/dashboard/sponsor` | sponsor | Create school, send invites |
| `/register/invite/[token]` | student | Accept invite + pay |
| `/dashboard/admin` | admin | Overview metrics |
| `/dashboard/admin/committees` | admin | CRUD committees |
| `/dashboard/admin/assignments` | admin | Auto-assign + drag-drop |
| `/dashboard/admin/check-in` | admin | Search + check in delegates |

---

## Common issues

**“Not authorized” on admin pages**  
Role is in `profiles.role`, not JWT metadata. Re-run the `UPDATE profiles` SQL and sign in again.

**Database connection errors**  
Use the **Transaction pooler** URI (`:6543`), not the direct connection, for serverless/local Next.js.

**Payments stay pending**  
Webhook secret missing or `stripe listen` not running.

**Emails not sending**  
Resend key/from-address must be valid; use Resend’s test domain first if you have no custom domain yet.

---

## What’s included (Phases 1–5)

- Dual conferences: SICMUN Jr. (6–8) and SICMUN HS (9–12)
- Independent + school-delegation registration
- Stripe Checkout + Resend emails
- Sponsor invites (hashed, expiring, revocable)
- Admin dashboard, committees, assignment board, check-in
