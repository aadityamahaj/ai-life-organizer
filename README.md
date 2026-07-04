# AI Life Organizer

An AI-powered to-do list and productivity app that connects to your Gmail and Google Calendar, automatically turns incoming information into tasks, calendar suggestions, reminders, and draft replies — with a daily AI briefing.

Built with **Next.js (React + TypeScript) · Tailwind CSS · Supabase (Postgres + Auth) · Vercel AI Gateway** — deployed on **Vercel**.

## Live status

- **Auth**: real accounts via Supabase Auth (email/password, plus "Continue with Google" once configured below).
- **Database**: real Supabase Postgres, provisioned via the Vercel Marketplace, with row-level security so each user only ever sees their own data.
- **Gmail + Google Calendar**: fully implemented — OAuth connect flow, **multiple accounts per user**, background sync, AI task detection, draft replies, and calendar work-block suggestions that respect free/busy across *all* connected calendars. Requires a one-time Google Cloud OAuth client (steps below).
- **Slack**: fully implemented — connect a workspace and the app syncs your DMs and channel mentions into the inbox, detects tasks, and drafts replies. Requires a one-time Slack app (steps below).
- **Canvas, Notion**: shown in Settings as "Coming soon" — the schema and UI already support them.
- **No demo/fake data anywhere.** A brand-new account starts empty and fills in only from what you connect.

## Local development

```bash
npm install
vercel link                      # if not already linked
vercel env pull .env.local       # pulls Supabase + AI Gateway credentials
npm run db:migrate               # applies supabase/migrations/*.sql (safe to re-run)
npm run dev
```

Open http://localhost:3000.

## One-time setup: Google OAuth (Gmail + Calendar)

Gmail and Calendar connect through a single Google OAuth client (one consent grant covers both scopes).

1. Go to [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials), create an **OAuth client ID** of type "Web application".
2. Add these **Authorized redirect URIs**:
   - `http://localhost:3000/api/connect/google/callback` (local dev)
   - `https://<your-vercel-domain>/api/connect/google/callback` (production)
3. Enable the **Gmail API** and **Google Calendar API** for the project ([APIs & Services → Library](https://console.cloud.google.com/apis/library)).
4. Under **OAuth consent screen**, add these scopes: `gmail.readonly`, `gmail.compose`, `calendar.readonly`, `calendar.events`.
5. Copy the generated Client ID / Secret and add them as environment variables (locally in `.env.local`, and in Vercel via `vercel env add GOOGLE_CLIENT_ID production` / `GOOGLE_CLIENT_SECRET`).
6. Redeploy. The "Connect" buttons in Settings will start working immediately — no code changes needed.

Until these are set, Settings shows Gmail/Calendar as connectable but surfaces a clear "Google isn't set up on this server yet" banner instead of failing silently.

## One-time setup: Slack

1. Go to [api.slack.com/apps](https://api.slack.com/apps) → **Create New App** → *From a manifest*, pick your workspace, and paste a manifest with these **user token scopes**: `channels:history`, `channels:read`, `groups:history`, `groups:read`, `im:history`, `im:read`, `mpim:history`, `mpim:read`, `users:read`, and redirect URL `https://<your-domain>/api/connect/slack/callback`.
2. From **Basic Information**, copy the Client ID and Client Secret into Vercel env vars `SLACK_CLIENT_ID` / `SLACK_CLIENT_SECRET` and redeploy.
3. Note: Slack requires **https** redirect URLs, so the Connect button only works on the deployed app (not `http://localhost`).

### Optional: "Continue with Google" for login

The same Google Cloud OAuth client can power sign-in too — enable the Google provider in your [Supabase Auth dashboard](https://supabase.com/dashboard) → Authentication → Providers, using the same Client ID/Secret and adding Supabase's callback URL there.

## How data flows

- **Connect** (`/api/connect/google`, `/api/connect/google/callback`) — starts the OAuth flow, exchanges the code, stores tokens server-side only (`connections` table, service-role access only).
- **Sync** (`/api/sync/[provider]`, `POST`) — triggered by the "Sync now" button in Settings any time, or automatically once daily via Vercel Cron (`vercel.json` → `/api/cron/sync`, protected by `CRON_SECRET`). Vercel's Hobby plan limits cron to once/day; on Pro, tighten the schedule in `vercel.json` (e.g. `*/30 * * * *`) for near-real-time background sync.
  - Gmail sync pulls the last 7 days of inbox mail, runs AI task detection (never inventing deadlines — see below), and drafts replies for messages that look like they need one.
  - Calendar sync imports your real events and — for open, urgent/high-priority tasks with a deadline — proposes a work block in your free time. Nothing is added to your real calendar until you click **Add to calendar** on that suggestion.
- **AI** (`app/api/ai/*`, `lib/ai.ts`) — routed through the **Vercel AI Gateway** (`openai/gpt-5.4` by default), authenticated automatically via `VERCEL_OIDC_TOKEN` — no separate API key to manage. Every AI call has a deterministic fallback so nothing breaks if the model call fails.
- **Contract**: task detection never fabricates a deadline. If the source text doesn't state one explicitly, the task shows "No deadline found."

## Database schema

See [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql) — `tasks`, `drafts`, `inbox_messages`, `calendar_events`, `automation_rules`, `connections`, all scoped to `auth.uid()` via row-level security. Re-run `npm run db:migrate` any time you pull new migrations.

## Security model

- OAuth tokens live only in Postgres behind RLS + the service-role key; the browser never sees them.
- Minimum scopes requested: read + draft/create-with-approval — never send, never delete.
- Calendar events and message replies require **explicit per-item approval** before anything is created or sent.
- Every task and draft shows exactly which message or event it was derived from ("Based on: …").
- Settings → **Delete all my data** wipes all synced data, drafts, and connections (keeps the login itself).
- Row-level security means a leaked anon key still can't read another user's rows.

## Project structure

```
app/
  page.tsx                       # public landing page
  login/ signup/                 # Supabase Auth (email/password + Google)
  auth/callback/route.ts         # Supabase auth code exchange
  app/                           # authenticated app shell (protected by proxy.ts)
    page.tsx                     # Home — daily briefing dashboard
    tasks/ calendar/ drafts/ inbox/ automations/ settings/
  api/
    ai/{ask,draft,detect-tasks}/route.ts   # AI Gateway-backed endpoints
    connect/[provider]/route.ts            # Google OAuth start
    connect/google/callback/route.ts       # Google OAuth callback
    sync/[provider]/route.ts               # manual "Sync now"
    cron/sync/route.ts                     # scheduled background sync (all users)
    account/delete-data/route.ts           # data deletion
components/                      # sidebar, task cards, badges, schedule, ask bar, auth form
lib/
  supabase/{client,server,admin,middleware}.ts
  google.ts                      # shared Google OAuth client helper
  sync/{gmail,gcal}.ts           # background sync logic
  ai.ts / ai-detect.ts / ai-draft.ts       # AI Gateway calls + fallbacks
  mappers.ts                     # Postgres row <-> UI type mapping
  store.tsx                      # client state, backed live by Supabase
  briefing.ts / dates.ts         # daily-briefing + grouping logic
supabase/migrations/             # SQL schema + RLS policies
proxy.ts                         # session refresh + route protection (Next 16 "Proxy")
```

## Deploying

Already linked and deployed via:

```bash
vercel link
vercel --prod
```

Add `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` in the Vercel dashboard (Project → Settings → Environment Variables) once you've created the Google OAuth client above, then redeploy.
