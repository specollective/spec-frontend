# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SPEC (Sustainable Progress & Equality Collective) frontend — a Next.js 16 website using the **Pages Router** (not App Router). TypeScript with some plain JS files. (Note: `.nvmrc` pins Node 18.18.2, but `package.json` `engines` require `>=20.9.0` and CI / the DigitalOcean buildpack build on Node 22 — treat 20.9+ as the real floor.)

## Commands

A `justfile` wraps all of these (`just` lists them; `just check` runs lint,
typecheck, test, and build). The underlying npm scripts:

```bash
npm run dev          # Local dev server (port 3322)
npm run build        # Production build
npm run lint         # ESLint (next/core-web-vitals)
npm run test         # Jest + React Testing Library
npm run test -- --watch              # Watch mode
npm run test -- path/to/test.tsx     # Single test file

npm run db:setup     # Start/reuse local Postgres in Docker, then migrate
npm run db:generate  # Emit a migration after editing db/schema.ts
npm run db:migrate   # Apply pending migrations to DATABASE_URL
```

## Environment Variables

Copy `.env.sample` to `.env.local` for local dev. The sample only includes Nodemailer credentials; the full set used by the app:

- `CONTENTFUL_SPACE_ID` — Contentful CMS space ID
- `CONTENTFUL_ACCESS_TOKEN` — Contentful delivery API token
- `NODE_MAILER_EMAIL` / `NODE_MAILER_PASSWORD` — Nodemailer/Gmail SMTP for the contact form
- `NEXT_PUBLIC_API_URL` — Optional; overrides contact form API URL (defaults to `http://localhost:3000/api/contact`)
- `GLQF_BASIC_AUTH_USER` / `GLQF_BASIC_AUTH_PASS` — Basic-auth gate for `/glqf`
- `DATABASE_URL` — PostgreSQL connection string for the privacy-first page-view counter (`/giee` only today). Server-side only
- `DATABASE_SSL_CA` — Managed-database CA certificate; required in production, where TLS verification is enforced
- `GIEE_INQUIRY_EMAIL` — Optional; recipient for GIEE partner-form submissions (`formType: "giee-partner"`). Falls back to `NODE_MAILER_EMAIL` if unset. Server-side only (not `NEXT_PUBLIC_`)

**Runtime, not build:** every variable above is read at **runtime** — by the `proxy.ts` middleware (basic auth) and `getServerSideProps` (Contentful) — *not* inlined at build time. In production they must be set in the **DigitalOcean App Platform** environment (see Deployment), **not** in GitHub Actions. If a basic-auth pair is unset, that page returns `503 Basic auth not configured`.

## Deployment

Hosted on **DigitalOcean App Platform** (app name `spec-frontend`). A reference copy of the spec is committed at `.do/deploy-template.yml`, but **DigitalOcean holds the authoritative one** (`doctl apps spec get <APP_ID> --format yaml`). It is a single service, also named `spec-frontend`, on the Ubuntu-22 buildpack stack. The buildpack runs `npm run build` then `npm start` (`next start -H 0.0.0.0 -p ${PORT:-8080}`), i.e. a long-running Node server — *not* a static export and *not* Vercel.

- **Production env vars** live at the **app level** (top-level `envs` in the spec), *not* on the service: App Platform → `spec-frontend` → Settings → **App-Level Environment Variables** (mark secrets as encrypted), then redeploy. They are **not** in the repo and **not** in GitHub Actions.
- **`DATABASE_URL` / `DATABASE_SSL_CA` are set programmatically** by `just db-connect`, which reads them from the managed database and writes them into the spec. Do not add them by hand.
- **Operator commands** (need `doctl` authenticated, plus `psql`/`jq`/`yq`):
  - `just db-connect` — attach the managed database: sets `DATABASE_URL`/`DATABASE_SSL_CA`, migrates, redeploys.
  - `just db-migrate-prod` — apply pending migrations only; no spec change, no redeploy.
  - `just db-report-prod` — read-only analytics report from production.
  Each temporarily opens the database firewall to your IP and closes it on exit.
- **GitHub Actions does not deploy.** The only workflows are `build.yml` (compiles, with Contentful build-env) and `lint.yml`; neither ships to production. DigitalOcean redeploys on push to the deploy branch via its own GitHub integration.
- **To add a new gated page or secret:** read the new `process.env.*` var in `proxy.ts`, then add the value as an app-level variable in the DO dashboard.

## Architecture

### Directory Layout (root-level, no `src/` directory)

- `pages/` — Next.js Pages Router (routes, API routes, `_app.tsx`, `_document.tsx`)
- `components/` — React components (flat structure with some subdirectories)
- `constants/` — Static/fallback data (plain JS)
- `service/` — Nodemailer transport (`mailService.js`) and the analytics store (`analyticsStore.ts`)
- `db/` — Drizzle schema (`schema.ts`), pool (`client.ts`), and generated migrations
- `utils/` — Small helpers (contact form fetch wrapper, window utilities)
- `styles/` — `globals.css` (Tailwind directives), `sections.js` (shared Tailwind class strings)
- `__tests__/` — Mirrors source structure (`components/`, `pages/`)

### Data Fetching

- **Contentful CMS**: The homepage uses `getServerSideProps` with the `contentful` SDK to fetch hero content. Falls back to `constants/home-page-data.js` if Contentful is unavailable.
- **Contact form**: `pages/api/contact.ts` receives POST data and sends email via Nodemailer/Gmail SMTP. The client-side wrapper is `utils/contact.ts`.
- **Analytics**: opt-in aggregate page-view counters in PostgreSQL via Drizzle ORM. Collection is scoped to the sections registered in `utils/analytics/sections.ts` and enforced again in the database; see `docs/analytics-spec.md` before changing anything under `db/`, `utils/analytics/`, or `pages/api/page-views.ts`.
- **GIEE news**: Markdown in `content/giee/news/` (frontmatter documented in `utils/gieeNews.ts`), built at build time by `pages/giee/news/`. A file with a `url` is an external "elsewhere" link with no page of its own.
- No data fetching library (no SWR, React Query). No global state management.

### Styling

- **Tailwind CSS v3** is the primary styling approach — utility classes directly in JSX.
- One CSS Modules outlier: `JoerFormHeader.module.css`.
- Shared Tailwind class strings are in `styles/sections.js` (exported as `sectionClasses`).
- Brand colors use the `spec.*` namespace in `tailwind.config.js` (e.g., `spec-turquoise`, `spec-yellow`).
- Custom font families: `font-montserrat`, `font-dmserif`, `font-poppins` (self-hosted via `next/font/google` in `_app.tsx`).
- **GIEE (`/giee`, v3 "Swiss pebbles" design):** `font-giee` is Overused Grotesk (SIL OFL), self-hosted from `styles/fonts/` via `next/font/local` in `components/gieeFont.ts`; colours live under `giee.*` (`giee-navy`, `giee-cream`, `giee-ground`, …). The glass compositions are design-board coordinates in `constants/giee-glass.ts`, rendered by `components/GieeGlass.tsx` (`ScaledBoard` scales a 1440 px / 390 px board to the viewport in pure CSS). Page copy is in `public/locales/*/giee.json`. The fixed header (`GieeNavbar`) morphs out of the hero panel on scroll: it measures the static panel GieeHero marks with `data-giee-panel`, then draws it itself (one copy behind `main`, one clipped to the header band above it), so `main` and the footer sit at `z-[2]` inside the `isolate`d page wrapper.

### Typography Components

`components/Typography/` provides `Heading` (Heading0–4, Subtitle1), `Paragraph` (Paragraph0–2), and `Text` (Text1–2) components with consistent font/size patterns. Use these instead of raw heading/paragraph tags.

### Forms

Contact form uses **Formik + Yup** for form state and validation (`components/Contact/ContactForm.tsx`).

### Dynamic Import

`GetInvolved` is loaded with `next/dynamic` and `ssr: false` because it accesses `window`.

## Key Conventions

- Components are TypeScript (`.tsx`); some utilities and constants are plain JS
- No path aliases — use relative imports
- `proxy.ts` (Next 16's renamed middleware — runs at runtime) redirects `www.` to the apex domain and gates `/glqf` behind HTTP basic auth
- `next.config.js` has `trailingSlash: true`; the Next image optimizer is **on** (sharp, AVIF/WebP), so prefer `next/image` with raster sources. SVGs are served as-is — don't embed photos in SVG wrappers.
- ESLint config is minimal: just `next/core-web-vitals`
- CI runs build and lint on every push/PR (GitHub Actions) but does **not** run tests

## SEO

- `components/AppHead.tsx` renders every page's head: title (`<title> | SPEC`), meta description, robots, canonical, `hreflang` alternates for every enabled locale plus `x-default`, Open Graph/Twitter, and a JSON-LD `@graph` (SPEC `NGO`, `WebSite`, `WebPage`, plus page nodes passed via `jsonLd`). URLs are derived from the router — pages only pass `title`/`description` (via `Layout`, `GieeLayout`, `GlqfLayout`).
- Helpers for absolute URLs and schema.org nodes are in `utils/seo.ts`.
- `/sitemap.xml` (`pages/sitemap.xml.tsx`, built by `utils/sitemap.ts`) lists `SITEMAP_ROUTES` from `constants/seo.js` once per locale with hreflang alternates. `public/robots.txt` points to it.
- `INDEXABLE` in `constants/seo.js` gates incubating sections: when a flag is `false` the section is `noindex` and left out of the sitemap. Flip it to launch. **GIEE is `false` today.**
- Give every new page a unique title (≈ 50–60 chars with the suffix) and description (≈ 120–160 chars) in its locale file, and add it to `SITEMAP_ROUTES`.

## Known Quirks

- `ServicesAccordian.tsx` has a typo ("Accordian" instead of "Accordion") — do not rename without updating all imports
- Contentful entry ID is hardcoded in `pages/index.tsx`
- Many tests in `__tests__/` are stubs (`xit`) — test coverage is thin
