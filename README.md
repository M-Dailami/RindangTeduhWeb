# Rindang Teduh Web Platform

Company profile, digital menu, and reservation calculator for Rindang Teduh Warkop. Built with Next.js 14 and deployed on Vercel, backed by Supabase.

## Stack

- Next.js 14 App Router, React 18, Tailwind CSS
- Supabase PostgreSQL for menu, settings, reservations, staff profiles, and audit logs
- Supabase Auth for staff email/password login
- Signed, httpOnly session cookie with a 30-minute lifetime
- Vercel hosting, with an on-demand ISR refresh after CMS writes

## Local development

1. Copy `.env.example` to `.env.local`.
2. Either connect a Supabase project (recommended), or use the development fallback:
   - Leave the Supabase keys empty.
   - Set `DEV_ADMIN_EMAIL`, `DEV_ADMIN_PASSWORD`, and `SESSION_SECRET`.
   - The app reads and writes `data/store.json`, which is gitignored.
3. Run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The admin panel is at `/admin/login`.

When the Supabase keys are present, the app always uses Supabase, including in local development. The JSON file store is never used in production.

## Supabase setup

1. Create a project at https://supabase.com.
2. Open the SQL Editor and run `supabase/schema.sql`. This resets the application tables, so only run it on a new project or after a backup.
3. Run `supabase/seed.sql` to load the current cafe settings, categories, menu items, and reservation rules.
4. Create staff accounts in Authentication > Users. Use email and password, and enable "Auto Confirm User".
5. Copy each Auth user id and insert a matching profile:

```sql
insert into user_profiles (id, email, full_name, role)
values
  ('<auth-user-id>', 'owner@rindangteduh.com', 'Nama Owner', 'OWNER'),
  ('<auth-user-id>', 'kasir@rindangteduh.com', 'Nama Kasir', 'CASHIER');
```

Roles: `OWNER`, `MANAGEMENT`, `CASHIER`, `DEVELOPER`.

| Action | Allowed roles |
| --- | --- |
| Menu, category, settings, reservation rules | OWNER, MANAGEMENT, DEVELOPER |
| Toggle menu stock | All staff |
| Reservation list and status updates | All staff |
| Activity logs, staff list | OWNER, DEVELOPER |
| Public menu, settings, reservation rules | Everyone (read only) |
| Create reservation | Everyone (rate limited) |

## Environment variables

Set these in Vercel > Project > Settings > Environment Variables, for Production, Preview, and Development:

| Key | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key, used only for staff login |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only database access. Never expose it in the browser |
| `SESSION_SECRET` | HMAC key for the admin session cookie, minimum 32 characters |
| `NEXT_PUBLIC_SITE_URL` | Production URL, used by sitemap, robots.txt, and Open Graph metadata |

Generate a session secret with `openssl rand -base64 48`.

## Deploy to Vercel

1. Push the repository to GitHub.
2. Import the repository in Vercel. The framework is detected as Next.js.
3. Add the environment variables above.
4. Deploy.
5. Set `NEXT_PUBLIC_SITE_URL` to the final production domain and redeploy so metadata is regenerated.
6. Check `/api/keep-alive`. It should return `{ "status": "ok", "database": "up" }`.
7. Log in at `/admin/login` with an account created in Supabase Auth.

`vercel.json` schedules `/api/keep-alive` every three days to keep the free Supabase project active. Vercel Hobby supports this schedule for a single cron job.

## Security notes

- Passwords are stored and verified by Supabase Auth, never in application tables.
- The admin session is a signed httpOnly cookie. Editing the cookie invalidates it.
- All mutation routes verify the session and role on the server. Client headers are no longer trusted.
- Login is limited per IP in memory and by Supabase Auth limits. Reservation submissions are limited per IP and to three per phone number per hour.
- `data/store.json` is gitignored and untracked. Existing copies in git history should be treated as compromised: rotate any passwords that were committed and remove the file from history if the repository is public.
- The WhatsApp CTA and placeholder number were removed. Add it back only with the real cafe number.

## Follow-ups

- Menu images are stored as compressed WebP data URLs inside PostgreSQL. This works for a small catalog but should move to Supabase Storage when the menu grows.
- Add a staff management screen if the Owner needs to create accounts from inside the CMS. For now, accounts are created in the Supabase dashboard.
