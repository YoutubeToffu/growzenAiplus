# Growzen+

Growzen+ is an early product foundation for a small-business growth workspace: search insights, AI discovery, approval-first content workflows, and clear reporting. The marketing page labels dashboard values and proposed pricing as illustrative; no search, CMS, social, or AI visibility integrations are connected yet.

## Stack

- Next.js 16 App Router and React
- TypeScript and Tailwind CSS
- Neon serverless Postgres for early-access requests

## Run locally

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Set `DATABASE_URL` in `.env.local` to a Neon Postgres connection string before using the early-access request form.

## Neon setup

1. Create a Neon project and copy its pooled connection string into `.env.local` as `DATABASE_URL`.
2. Run [`db/schema.sql`](./db/schema.sql) in the Neon SQL Editor to create the `growth_leads` table.
3. Restart the Next.js dev server and submit the form to verify lead capture.

The `POST /api/leads` route validates the website, email, and consent before storing a request. It returns a clear configuration message when the database URL is missing.

## Features

- Email/password accounts with hashed passwords and database-backed session cookies (`/signup`, `/login`).
- Onboarding: enter a website, the app reads it and builds an editable business profile (`/dashboard/onboarding`).
- AI content generator and approval queue for blog posts, Google listing updates and social posts (`/dashboard/content`). Nothing is auto-published.
- Dashboard overview with draft/approved/published counts and a sample-data growth snapshot (`/dashboard`).
- AI visibility checks: asks an AI model customer-style questions and records whether it names the business (`/dashboard/visibility`). Answers come from the model's own knowledge, not live web search.
- SEO: homepage audit (title, description, headings, alt text, schema markup, etc.) and an AI keyword plan with one-click article drafting (`/dashboard/seo`).
- Content calendar: schedule approved items for a date (UTC) and they publish automatically (`/dashboard/calendar`). Due items publish when the dashboard loads; for hands-off publishing, call `GET /api/cron/publish` on a schedule with `Authorization: Bearer $CRON_SECRET`.

Set `OPENAI_API_KEY` (and optionally `OPENAI_MODEL`, default `gpt-4o-mini`) in `.env.local` for real AI output; without it, placeholder output is used. Apply the schema with `node --env-file=.env.local scripts/apply-schema.mjs`.

## Verify

```powershell
npm run lint
npm run build
```

## Product notes

- Proposed Growth pricing is $79 USD/month and is not a live offer.
- Dashboard visualizations use sample values only.
- Privacy, retention, authentication, team access, email follow-up, and external connectors need product decisions and implementation before launch.

## Webhooks & SEO publishing

- **Integrations** (`/dashboard/integrations`): set an https webhook URL. On publish (manual or scheduled) Growzen+ POSTs a `content.published` JSON payload with headers `x-growzen-event` and `x-growzen-signature: sha256=<HMAC-SHA256 of raw body using your signing secret>`. Deliveries are logged.
- Published pages (`/p/[id]`) include canonical URL, Open Graph, Article JSON-LD and related-article links. `/sitemap.xml` and `/robots.txt` are generated; set `SITE_URL` to your public origin.

## Social images & review replies

- **Images**: on social and Google posts, "Generate image" creates a 1024px image with OpenAI (`OPENAI_IMAGE_MODEL`, default `gpt-image-2`); it is stored in Postgres, shown on the public page once published, and served by `/api/content-image/[id]` (owner-only until published).
- **Reviews** (`/dashboard/reviews`): paste a review and rating to get a brand-voice reply draft. Copy it to Google/Yelp manually.

## Social posting (configurable)

Set `SOCIAL_PROVIDER` to choose the backend:
- `ayrshare`: posts through Ayrshare (`AYRSHARE_API_KEY`; add `AYRSHARE_PRIVATE_KEY` + `AYRSHARE_DOMAIN` on a Business plan for per-customer connect links).
- `direct`: your own Meta/LinkedIn/X/Google apps. Credentials are detected but per-platform OAuth and posting are not implemented yet.
- `demo` (default without a key): simulated connect and post, nothing leaves the app.

Connect accounts on `/dashboard/integrations`, then use "Post now" on approved social and Google posts.
