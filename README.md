# LADEE site

The website of LADEE (Lebanese Alliance for Developmental & Epileptic Encephalopathies), in
Arabic, English and French, with a dashboard to change its content.

| Part | Stack | Port | Live |
|---|---|---|---|
| `backend/` | NestJS 11, Prisma 6, PostgreSQL (Neon) | 8121 | https://ladee-api.vercel.app |
| `frontend/` | Next.js 16, React 19 | 3121 | https://ladee-lb.vercel.app |

The browser only talks to the frontend; `/api/*` is passed on to the API, so the dashboard
cookie stays on one site.

## What's where

- **Public site**: `/{ar|en|fr}/{page}`. `/` goes to the reader's last language (Arabic first).
  Addresses of the old static site (`treatments.html`) redirect to their new place.
- **Dashboard**: `/admin`. Pages (visual editor + HTML), care directory, menu, site texts,
  registry call requests and the switch that opens them. Saving publishes straight away.
- **Content** lives in the database: pages (one body per language), menu links, short texts,
  466 directory providers, settings. It was imported once from the Nov 27 static site; the
  seed files are in `backend/src/infrastructure/database/seed/data/`.
- **Look**: each page uses one of the original stylesheets in `frontend/public/styles/`
  (its "style profile"), plus `header.css` for the new header.
- **Behaviour** written into pages (tabs, filters, back links, condition explorer, registry
  form) is in `frontend/src/presentation/behaviors/`, keyed on the page's classes and ids.

## Run locally

```bash
createdb ladee

cd backend
cp .env.example .env          # set DATABASE_URL, DIRECT_URL, JWT_SECRET (openssl rand -hex 32)
npm install
npm run migrate
npm run seed                  # adds the imported content (only what is missing)
npm run admin:create -- you@example.org "Your name"   # asks for a password; there is no sign-up
npm run dev

cd ../frontend
cp .env.example .env.local
npm install
npm run dev                   # http://localhost:3121 and http://localhost:3121/admin
```

Checks: `npm run typecheck`, `npm test` and `npm run build` in each folder.

## Layout: Clean Architecture

Both parts use the same four layers; dependencies only point inward
(`presentation → application → domain`, `infrastructure → application → domain`).

- **domain**: rules with no framework code: `Page` (slug rules, no scripts in bodies,
  language fallback), `CallbackRequest`, provider checks, site search scoring, repository interfaces.
- **application**: one use case per action, plus ports (clock, ids, password hasher, tokens,
  HTML section reader). Tested with in-memory fakes.
- **infrastructure**: Prisma repositories, argon2, JWT, the HTML section reader, env config,
  seed and account scripts. In the frontend: the API clients.
- **presentation**: controllers, validation (zod), guards in the backend; pages, components
  and page behaviours in the frontend.

## Deploy (manual)

Vercel projects `ladee-api` and `ladee` (scope zainabhmohsenn-3021, fra1). Neon project
`flat-lake-06127341` (branch `production`, db `ladee`); URLs in `backend/.env.neon-production`.

1. Migrate production first: `set -a; . ./.env.neon-production; set +a; npx prisma migrate deploy`
2. `cd backend && npx vercel deploy --prod`
3. `cd frontend && npx vercel deploy --prod`

API env: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `WEB_ORIGIN`
(`https://ladee-lb.vercel.app,https://ladee-mauve.vercel.app`), `TRUST_PROXY=1`.
Site env: `API_URL`, `SITE_URL`.
