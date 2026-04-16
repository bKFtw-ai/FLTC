Front Line Training Center Range Management

See README.md for full setup, Supabase schema, staff promotion, and build steps.

Quick start:
1. Run npm install.
2. Copy .env.example to .env and add your Supabase URL and anon key.
3. Run supabase/schema.sql in the Supabase SQL editor. This creates profiles, members, membership_history, bookings, waiver_signatures, payment_requests, notification_logs, and products.
4. Run npm run dev for local development.
5. Run npm run build before deployment.

Optional integrations:
- Add VITE_STRIPE_PAYMENT_LINK for Stripe checkout redirects.
- Add VITE_FRONTLINE_SITE_URL to point customer booking back to FrontLineTC.com.
- Use Supabase Edge Functions for real email/text sending from notification_logs.

Migration note:
Rerun supabase/schema.sql after updates. It includes customer profile ownership, digital waiver storage, waiver-gated booking policies, and customer booking cancellation policies.
