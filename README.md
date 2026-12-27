# DavWallah_ Confessions Hall

A full stack anonymous college confession platform built with Next.js App Router, TypeScript, PostgreSQL, Prisma, Tailwind CSS 4, Framer Motion, Lucide, Zod, and Recharts.

## What is included

- Public confession hall with search, category filters, newest and trending sorts, pagination, featured stories, live database counts, a daily story, story pages, sharing, and six anonymous reaction types.
- Anonymous submission with server validation, a honeypot, per browser cooldown and daily limit, duplicate detection, moderation by default, a private submission reference, and optional Cloudflare Turnstile verification.
- Dynamic category management, report intake, optional comments with moderation, bookmarks saved to the visitor’s device, announcement and maintenance notices.
- A separate `/admin` workspace with database backed role checks, a review queue, content editing, approve/reject/archive/pin/feature, soft delete and restore, permanent deletion from trash, bulk actions, reports, comments, categories, notifications, settings, analytics, CSV export, audit history, admin accounts, and active session revocation.
- Every signed-in administrator can set a unique username and upload or remove a private profile photo from `/admin/profile`.
- Super administrators can publish a banner announcement on every public page and attach an optional PDF download, limited to 10 MB.
- Seed data for the 14 starting categories and a PostgreSQL migration.

## Local setup

Requirements: Node.js 20.9 or later, pnpm, and PostgreSQL 15 or later. A local Docker setup is included if Docker Desktop is available.

1. Install packages:

   ```powershell
   pnpm install
   ```

2. Start PostgreSQL with Docker, or use your own PostgreSQL service:

   ```powershell
   docker compose up -d db
   ```

3. Copy `.env.example` to `.env`. For PowerShell:

   ```powershell
   Copy-Item .env.example .env
   $secret = node -e "process.stdout.write(require('node:crypto').randomBytes(48).toString('base64url'))"
   (Get-Content .env) -replace '^SESSION_SECRET=.*$', "SESSION_SECRET=`"$secret`"" | Set-Content .env
   ```

   Change `DATABASE_URL` if your PostgreSQL username, password, host, or database differs. Set `APP_URL` to the public origin when deploying. Production must use a private `SESSION_SECRET` with at least 32 characters.

4. Apply the migration and seed the categories:

   ```powershell
   pnpm db:deploy
   pnpm db:seed
   ```

5. Create the first super administrator. Put `DAVWALLAH_ADMIN_EMAIL` and a unique `DAVWALLAH_ADMIN_PASSWORD` (at least 14 characters) in `.env` for this one-time command, then remove both entries afterward:

   ```powershell
   pnpm admin:create
   ```

   The application does not ship a default administrator or password.

6. Run the app:

   ```powershell
   pnpm dev
   ```

Open `http://localhost:3000` and sign in at `http://localhost:3000/admin/login`.

## CAPTCHA

Turnstile is optional for local development. For a public deployment, create a Cloudflare Turnstile site and set both `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. The form renders the challenge when the public key is set, and the server verifies its token before saving a confession when the secret is set. Keep the secret on the server only.

## Production deployment

1. Provision PostgreSQL and configure `DATABASE_URL`, `SESSION_SECRET`, and `APP_URL` in the hosting provider’s secret manager.
2. Configure the Turnstile keys for a public site. Set database backups and retention at the PostgreSQL provider.
3. Run `pnpm install --frozen-lockfile`, `pnpm db:deploy`, and `pnpm db:seed` during release setup. Run `pnpm admin:create` once to provision the first super admin, then remove the bootstrap environment values.
4. Run `pnpm build` and `pnpm start` behind HTTPS. Use a trusted reverse proxy that sets `x-real-ip` or `x-forwarded-for` consistently for Turnstile verification and administrator login throttling.
5. Monitor the application and database, and keep a backup and restore process for PostgreSQL.

### Netlify and Supabase

Netlify runs `pnpm db:setup` before each build. Production deploys apply new migrations and seed missing categories; deploy previews share the same database and only set it up when it is empty. Set these environment variables in Netlify:

- `DATABASE_URL`: Supabase's **Transaction pooler** string. The direct `db.<project>.supabase.co` address is IPv6-only and does not work from Netlify, so the app rewrites it to the pooler host set in `lib/database-url.ts`.
- `SESSION_SECRET`: at least 32 random characters.
- `DAVWALLAH_ADMIN_EMAIL` and `DAVWALLAH_ADMIN_PASSWORD` (at least 14 characters): used once to create the first super admin. Remove them after signing in.

## Useful commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Local development server |
| `pnpm typecheck` | TypeScript check |
| `pnpm build` | Production build |
| `pnpm start` | Run the production build |
| `pnpm db:generate` | Generate the Prisma client |
| `pnpm db:migrate` | Create and apply a development migration |
| `pnpm db:deploy` | Apply checked-in migrations |
| `pnpm db:seed` | Seed categories and safe default settings |
| `pnpm admin:create` | Create the initial super admin from environment variables |

## Data and privacy notes

Unapproved stories are never returned by public queries or included in the sitemap. The application stores a keyed hash of an anonymous browser token, a content hash for duplicate checks, and a private submission-reference hash. It does not store raw IP addresses in PostgreSQL. Network infrastructure and the optional CAPTCHA provider may process request metadata. The private submission reference is returned only to the submitting browser.

Comments are off by default. If enabled, comments remain queued for moderator review unless the administrator explicitly turns off comment moderation. Uploads, polls, and two-factor authentication are not enabled in this release; the settings screen shows uploads as unconfigured.

