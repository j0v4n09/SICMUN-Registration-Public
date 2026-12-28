# SICMUN registration (public copy)

Registration site for SICMUN, a student-run Model United Nations conference: sign-ups, payments, invoices, committee assignment and check-in. This is a cleaned copy for portfolio review. The live repository is private.

**Removed or replaced:** staff names and contacts, the organizer's name, address and tax form, server and deployment files, and the commit history. No keys are in the code; they are read from environment variables. No real registrations are included.

## Try it without an account

```bash
npm install
cp .env.demo .env.local
npm run dev
```

Open http://localhost:3000/demo. It is the real admin assignment board with 26 made-up delegates. Click **Auto-assign**, or drag people between committees.

## What it does

- **Independent delegates** register themselves, rank committees and pay online.
- **Schools** register a whole delegation, then pay by card or check with a numbered invoice.
- **Fees** change by date window, and a school that adds delegates later pays only for the new ones.
- **Staff** get searchable tables, payment tracking, an assignment board and a check-in screen.
- **English and Spanish** throughout.

## Where to look

| Part | File |
| --- | --- |
| Committee sorting | `src/lib/assignments/algorithm.ts` |
| Fairness test for the sorting | `scripts/fairness-check.ts` |
| Drag-and-drop board | `src/features/admin/components/assignment-board.tsx` |
| Payments | `src/app/api/stripe/webhook/route.ts` |
| Pricing by date | `src/lib/registration-pricing.ts` |
| Database and access rules | `supabase/migrations/` |

## Security

- Card details go to Stripe Checkout and never touch this app.
- Stripe webhook calls are rejected unless their signature is valid.
- Row Level Security limits which rows each account can read or change.
- Roles are checked on the server. Invite tokens are stored hashed.

## Built with

Next.js, TypeScript, Supabase (PostgreSQL), Drizzle, Stripe, Resend, Tailwind.

## License

Shared for portfolio review only. Not licensed for reuse.
