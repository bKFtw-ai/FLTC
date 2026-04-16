# Codex Guidelines

This repo is a Front Line Training Center range management app built with React, Vite, and Supabase.

## Guardrails

- Preserve Supabase authentication and the existing Supabase client integration.
- Preserve Vercel compatibility. Keep the app deployable as a Vite frontend and avoid server-only code in the browser bundle.
- Do not remove staff/admin features. Keep staff-only management for members, bookings, waivers, products, payments, confirmations, and dashboard tools intact.
- Prefer small, safe schema changes. Use additive migrations such as `create table if not exists` and `alter table ... add column if not exists` where practical.
- Keep mobile responsiveness in mind for every UI change. Forms, dashboards, tables, and action buttons should remain usable on phones.
- Update `README.md` whenever setup steps, environment variables, Supabase schema, deployment, or integration requirements change.

## Implementation Notes

- Keep lane conflict prevention backed by Supabase/database constraints.
- Keep customer and staff role behavior distinct.
- Do not put Stripe secret keys, email provider secrets, or SMS provider secrets in Vite client code. Use Supabase Edge Functions or another backend for secret-backed integrations.
- When changing schema, update `supabase/schema.sql` and document any required rerun steps in the README.
