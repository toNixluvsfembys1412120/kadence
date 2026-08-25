# Kadence

**Build your rhythm.** A local-first habit tracker that turns daily tasks and hobbies into streaks, XP, ranks, and trophies — consistency compounds.

## Features

- **Today's beats** — check off tasks & hobbies in one list, with streaks and weekly quotas
- **Month matrix** — every day of the past months on one grid; the past stays honest
- **Goals** — weekly/monthly targets with progress tracking and lock on missed days
- **Analytics** — KPI cards, pixel trend chart, weekday breakdown, per-item success rates
- **Progression** — XP, ranks (GHOST → ROOT), freeze tokens, trophies, perfect days/weeks
- **Journey cards** — shareable PNG exports of your progress
- **Themes & effects** — 11 palettes plus a custom color studio and unlockable glow effects
- **Cloud sync** — optional account for cross-device sync; works fully offline without one

## Getting started

No build step, no dependencies.

```bash
# option 1 — double-click
start-kadence.bat        # serves http://localhost:8080

# option 2 — any static server
python -m http.server 8080
```

Open `http://localhost:8080`, add your first beat, check it off.

**Install as an app:** visit the hosted site (or localhost) in Chrome/Edge and hit **Install** — Kadence runs in its own window with an icon, and works offline via a service worker. On mobile, use *Add to Home Screen* / *Install*.

## Cloud sync (optional)

Kadence works 100% locally. To sync across devices:

1. Create a free project at [supabase.com](https://supabase.com)
2. Run the table setup, then paste your project URL + **anon key** into `js/cloud.js`
3. Sign in from the Account view — data pushes automatically

Security model: the anon key is public by design. Protection comes from **Row Level Security** — every user can only ever touch their own rows. The full lockdown SQL ships inside the app (Account view, owner tools). Owner identity is a server-side flag; no admin email exists in the client code.

### Owner setup (one-time, private)

Ownership is claimed server-side so it never appears in the app's code. After creating your account in the app, run this in your Supabase **SQL Editor** with your own email:

```sql
insert into public.grants (email, perms) values
  (lower('you@example.com'), '{"owner":true,"pastEdit":true,"effects":"all","exThemes":"all"}'::jsonb)
on conflict (lower(email)) do update set perms = '{"owner":true,"pastEdit":true,"effects":"all","exThemes":"all"}'::jsonb;
```

Then run the **lockdown kit v2** (visible in the Account view once you're owner). Owner tools appear only for the account whose grants row carries `owner:true` — nobody else can create that row, and non-owners see no owner UI at all.

## Tech

- Vanilla HTML/CSS/JS — no framework, no build pipeline
- [Supabase](https://supabase.com) for auth, Postgres storage, and RLS
- Single-page app served as static files

## Privacy

Your data lives in your browser's local storage. Nothing leaves the device unless you sign in and push. Export or wipe everything anytime from Setup.
