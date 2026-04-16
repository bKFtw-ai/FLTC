# Front Line Training Center Range Management

React, Vite, and Supabase app for managing range members, bookings, lane status, and store inventory.

## Features

- Supabase email/password authentication
- Staff and customer roles from the `profiles` table
- Member creation, waiver tracking, renewal dates, and included hours
- Renewal warnings, plan upgrades/downgrades, annual renewals, and membership history
- Booking creation with lane/time conflict protection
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
   ```

4. Open your Supabase project SQL editor and run:

   ```sql
   -- supabase/schema.sql
   ```

   The schema includes `profiles`, `members`, `membership_history`, `bookings`, and `products` tables with row level security policies.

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

Staff can manage members, waivers, membership plans, renewals, booking statuses, booking edits/deletes, and products. Customers can sign in and create bookings.

## Build

```bash
npm run build
```

The Vite production output is written to `dist/`.
