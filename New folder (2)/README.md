# Front Line Training Center Range Management

React, Vite, and Supabase app for managing range members, bookings, lane status, and store inventory.

## Features

- Supabase email/password authentication
- Staff and customer roles from the `profiles` table
- Customer self-service booking profiles and lane booking
- Customer portal for profile updates, waiver status, and customer-owned bookings
- Online waiver signing with stored signature records
- Stripe payment request tracking with optional Payment Link redirect
- Email/text confirmation log records ready for provider delivery
- Member creation, waiver tracking, renewal dates, and included hours
- Renewal warnings, plan upgrades/downgrades, annual renewals, and membership history
- Booking creation with lane/time conflict protection
- Waiver-gated customer bookings backed by Supabase policies
- Booking editing, deleting, and filtering by date, lane, and status
- Staff-only booking status updates
- Product inventory and low-stock alerts
- Responsive dashboard for desktop, tablet, and mobile

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file from the example:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Set your Supabase values in `.env`:

   ```bash
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   VITE_STRIPE_PAYMENT_LINK=your-stripe-payment-link
   VITE_FRONTLINE_SITE_URL=https://frontlinetc.com
   ```

4. Open your Supabase project SQL editor and run:

   ```sql
   -- supabase/schema.sql
   ```

   The schema includes `profiles`, `members`, `membership_history`, `bookings`, `waiver_signatures`, `payment_requests`, `notification_logs`, and `products` tables with row level security policies.

5. Start the app:

   ```bash
   npm run dev
   ```

## Staff Access

New signups start as `customer`. To promote an account, run this in Supabase after the user signs up:

```sql
update public.profiles
set role = 'staff'
where id = (select id from auth.users where email = 'your-email@example.com');
```

Staff can manage members, waivers, membership plans, renewals, booking statuses, booking edits/deletes, payment requests, confirmation queues, and products. Customers can sign in, create a booking profile, sign their waiver, request online payment, and book lanes.

## Customer Portal

Customers use the `Portal` tab to save or update their profile, complete the digital waiver, and view or cancel their own bookings. Customers cannot create lane bookings until their linked member record has `waiver_signed = true`.

The waiver flow writes to `waiver_signatures` and then updates `members.waiver_signed`. Supabase policies and triggers keep customer access scoped to their own records while staff users retain full admin access.

## Migration Notes

After pulling these changes, rerun `supabase/schema.sql` in the Supabase SQL editor. The migration is additive and also updates policies/triggers for:

- customer-owned member profile access through `members.user_id`
- customer booking inserts only when `members.waiver_signed = true`
- customer cancellation of their own bookings
- protected waiver status changes through the digital waiver flow
- staff access to members, bookings, waivers, products, payments, and confirmations

## Stripe, Email, Text, And Website Integration

- `VITE_STRIPE_PAYMENT_LINK` opens Stripe checkout from customer payment requests. For production webhooks, store Stripe secrets in Supabase Edge Functions or another backend, then update `payment_requests.status` from webhook events.
- `notification_logs` records email and text confirmations as `Queued`. Connect a Supabase Edge Function to your email/SMS provider to send those rows and mark them `Sent` or `Failed`.
- `VITE_FRONTLINE_SITE_URL` controls the FrontLineTC.com link shown in the customer booking flow. Link FrontLineTC.com to this deployed app for online lane booking.

## Build

```bash
npm run build
```

The Vite production output is written to `dist/`.
