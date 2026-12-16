# Soothely admin

Next.js 16 admin panel. It talks only to the Soothely backend; it has no database of its own.

## Run it

1. Start the backend first (`../backend`, `npm run dev`).
2. Then:

```
npm install
npm run dev     # http://localhost:3000
```

`API_URL` in `.env.local` points at the backend (default `http://localhost:4000`). Create an admin login in the backend with `npm run admin:create`.

`WEBSITE_URL` is the marketing site's address (sidebar link). With `WEBSITE_REVALIDATE_SECRET` set to the site's `REVALIDATE_SECRET`, saving on `/website` refreshes the site's cache so the change shows on its next load.

`NEXT_PUBLIC_SENTRY_DSN` (browser) and `SENTRY_DSN` (server, optional; falls back to the public one) turn on Sentry error reports in production. Empty = off. Errors only, with emails, tokens, cookies and query strings removed (`src/lib/sentry.ts`). Set them in Vercel's project settings.

`NEXT_PUBLIC_ADMIN_GOOGLE_CLIENT_ID` (optional) enables "Continue with Google" on `/login`. Set it to the same Google OAuth client ID as the backend's `ADMIN_GOOGLE_CLIENT_ID`, and add the admin panel's URL (for example `http://localhost:3000` locally and your production admin URL) under Authorised JavaScript origins in Google Cloud.

## How sign-in works

The login form posts to a Server Action, which asks the backend for a token and stores it in an httpOnly cookie. The browser never sees the token. Every page and action calls the backend from the server with that token, and the backend checks it on every request. `src/proxy.ts` only redirects signed-out visitors to `/login`.

## Pages

A sidebar (`src/app/(app)/layout.tsx`) links these; `/login` sits outside it with no sidebar.

- `/login`: admin sign-in.
- `/`: Overview — usage totals and top preferences.
- `/analytics`: every breakdown (looks, voices, goals, appearance, age…) plus a "coming" list for event-based metrics.
- `/helplines`: hide, show or add helplines. Changes reach the app on its next launch, with no app release.
- `/features`: what the app does and which parts are measurable now vs need a small events signal.

## Analytics: adding a number later is one line

Every figure the admin shows comes from one registry in the backend, `backend/src/lib/metrics.ts`, served by `GET /v1/admin/metrics`. To show a new breakdown, add one entry to `BREAKDOWNS` (a label and the profile column); for a new count, add one line to the scalars. No new endpoint, no schema change, and the admin renders it automatically. Metrics that need the app to send an event (per-feature use, retention) are listed under `PLANNED` so they show as "coming" rather than being faked.

## Design

Built with Material UI (v9), a monochrome look (black in light mode, white in dark), Inter font, rounded cards and pill buttons, with a light/dark toggle in the header. The whole theme is in one file, `src/theme.ts` — change colours, radius and type there and every screen follows. `src/providers/MuiProvider.tsx` mounts the theme and remembers the light/dark choice. The data-fetching pages stay Server Components (the token never reaches the browser); the MUI pieces are client components that receive data as props.
