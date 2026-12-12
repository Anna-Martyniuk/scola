# Scola

Next.js (App Router) + Supabase tutoring platform. Step 2 scaffold: auth, role guards, shell.

## Run locally
1. `npm install`
2. `cp .env.example .env.local` and fill in the Supabase keys + `ADMIN_EMAIL`
3. `npm run dev` → http://localhost:3000
4. Open `/setup` once to create the Super-Admin (the e-mail must match `ADMIN_EMAIL`
   and `app_settings.bootstrap_admin_email`). Then sign in at `/login`.

## Generate DB types
`npm run types` (replace YOUR_PROJECT_ID in package.json first).

## Layout
- `middleware.ts` + `lib/supabase/middleware.ts`: session refresh, auth gate, role-prefix guard
- `lib/auth/roles.ts`: `requireRole()` for layouts/pages (defence in depth)
- `app/(auth)`: `/login`, `/setup`, `/activate/[token]`
- `app/{admin,tutor,student}`: role areas, each with a guarded layout and the shared `AppShell`
