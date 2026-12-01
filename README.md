# 🔧 FixFlow — Smart Maintenance Management SaaS

> Report a maintenance problem, let FixFlow categorise it, route it to the right technician,
> track the repair in real time, and prove the fix with response-time analytics — all in one place.

FixFlow is a full-stack **facility / maintenance management** MVP for apartments, offices,
universities, clinics and businesses. Anyone can raise a ticket with a photo and GPS in seconds;
FixFlow's AI triage engine sorts it, a transparent skill-and-workload scorer assigns it, and
managers get a live SLA + performance dashboard on top.

---

## ✨ Feature highlights

FixFlow is built around five standout features:

| # | Feature | What it does |
|---|---------|--------------|
| 1 | **📸 Photo & location reports** | Multi-photo ticket creation with GPS capture, a site/dealer directory, and a map pin per location. Photos are served from `/uploads`. |
| 2 | **🧠 Skill & workload auto-assignment** | A transparent weighted scorer picks the best technician by trade match, zone proximity, spare capacity, seniority and track record — with a human-readable "why this technician" breakdown. |
| 3 | **⚡ Realtime status & notifications** | Socket.IO pushes ticket updates, assignment changes, comments, SLA breaches and a live notification inbox to every connected client. |
| 4 | **📊 Admin analytics dashboard** | SLA compliance, resolution times, category mix, technician leaderboard, hotspot zones and a priority matrix — rendered with Recharts. |
| 5 | **🤖 AI complaint categorisation & urgency** | A deterministic in-house NLP engine (`fixflow-triage-v1`) predicts category, urgency, sentiment, safety flags and suggested actions; optionally blended with an LLM. |

Plus the expected plumbing: role-based access control, a full ticket workflow/state machine,
threaded comments, audit trail, notifications, technician profiles and admin user management.

---

## 🖼️ Screenshots

> Add your own screenshots to `docs/screenshots/` and link them here.

| Login | Dashboard |
|-------|-----------|
| _`docs/screenshots/login.png`_ | _`docs/screenshots/dashboard.png`_ |

| Ticket detail | Analytics |
|---------------|-----------|
| _`docs/screenshots/ticket.png`_ | _`docs/screenshots/analytics.png`_ |

---

## 🧱 Tech stack

| Layer | Technology |
|-------|------------|
| **Backend** | Node.js 22+, Express 4, Socket.IO 4, `jsonwebtoken`, `bcryptjs`, `zod`, `multer` |
| **Database** | **PostgreSQL** through **Prisma 7** (driver adapter `@prisma/adapter-pg`, migrations, Studio) |
| **Frontend** | React 18, Vite 6, Tailwind CSS 4, React Router 7, Recharts 2, `socket.io-client` |
| **Tests** | `node:test` (built-in) — AI engine, assignment scorer, auth + portal round-trips |
| **Monorepo** | npm workspaces (`server` + `web`) |

**One database, four doors.** Each post signs in through its own portal and lands on its own
dashboard: **Reporter** (`/login`), **Technician** (`/technician/login`), **Manager**
(`/manager/login`) and **Administrator** (`/admin/login`). The API enforces that mapping, so a
technician account cannot open the admin console even with a hand-crafted request.

---

## 📁 Project structure

```
fixflow/
├── package.json              # npm workspaces root + orchestration scripts
├── scripts/
│   └── local-postgres.mjs    # `npm run db:dev` — bundled PostgreSQL for development
├── .env.example              # documented configuration template
├── server/
│   ├── package.json
│   ├── prisma.config.ts      # Prisma 7 config: schema path, migrations, DATABASE_URL
│   ├── prisma/
│   │   ├── schema.prisma     # models for users, tickets, events, notifications…
│   │   └── migrations/       # SQL migrations (the single source of truth)
│   ├── uploads/              # Uploaded photos (git-ignored, created at runtime)
│   ├── test/                 # node:test suites (ai, assignment, auth + portals)
│   └── src/
│       ├── index.js          # Express app + HTTP server + Socket.IO bootstrap
│       ├── config.js         # env parsing & runtime dirs
│       ├── db.js             # Prisma-backed query helper (all/get/run/scalar/tx)
│       ├── generated/prisma/ # generated client (git-ignored, `npm run db:generate`)
│       ├── seed.js           # reproducible demo data generator
│       ├── realtime.js       # Socket.IO rooms, presence, event emitters
│       ├── middleware/       # auth (JWT), upload (multer)
│       ├── routes/           # auth (+portals), tickets, users, analytics, notifications, meta
│       ├── services/         # ai, assignment, tickets, analytics, notifications
│       └── util/             # http helpers, password hashing
└── web/
    ├── package.json
    ├── vite.config.js        # dev proxy → :4000
    └── src/
        ├── main.jsx / App.jsx  # router + providers + per-role home routing
        ├── pages/              # Login (one per portal), Register, Dashboard, Tickets,
        │                       # NewTicket, TicketDetail, Team, Analytics, Settings
        ├── pages/dashboards/   # ManagerDashboard, TechnicianDashboard, AdminDashboard
        ├── components/         # AppShell, PortalHeader, TicketCard, Charts, AiInsight, ui
        ├── context/            # Auth, Meta, Toast, Realtime
        ├── hooks/              # useNotifications
        └── lib/                # api client, portals (door ↔ role map), constants, format
```

---

## 🚀 Quickstart

### Prerequisites

- **Node.js ≥ 22.5** (the generated Prisma client is TypeScript; Node strips the types on import)
- **npm ≥ 10**
- **A PostgreSQL database** — hosted (Neon, Supabase, Render, RDS) or the throwaway local cluster
  that ships with this repo

### 1. Install

```bash
npm install
cp .env.example .env
```

### 2. Point `DATABASE_URL` at Postgres

Set `DATABASE_URL` in `.env` to your database connection string (any Postgres works; add
`?sslmode=require` for hosted providers).

No database yet? Start the bundled local cluster — no Docker, no installer:

```bash
npm run db:dev       # PostgreSQL 19 on 127.0.0.1:55432, data kept in .pgdata/
```

…and set `DATABASE_URL=postgresql://postgres@127.0.0.1:55432/fixflow?schema=public`.

### 3. Create the schema and seed

```bash
npm run db:deploy    # apply the Prisma migrations (creates every table)
npm run seed         # 20 people, 12 trades, 46 tickets, SLA history, notifications
```

`npm run setup` runs install + generate + migrate + seed in one step.

### 4. Run

```bash
npm run dev
```

This starts both services together:

- **API** → http://localhost:4000  (`/api/health`)
- **Web** → http://localhost:5173  ← open this in your browser

The Vite dev server proxies `/api`, `/uploads` and `/socket.io` to the API on port 4000.

---

## 🔑 Demo accounts

The seed script creates a full set of personas. **All demo accounts use the password `FixFlow123!`.**

| Post | Portal | Email | Persona |
|------|--------|-------|---------|
| **Administrator** | `/admin/login` | `admin@fixflow.dev` | Amara Osei — Chief Operations Officer |
| **Manager** | `/manager/login` | `manager@fixflow.dev` | Daniel Fischer — Maintenance Manager |
| **Technician** | `/technician/login` | `tech.electrical@fixflow.dev` | Marcus Reed — Senior Electrical Engineer |
| **Reporter** | `/login` | `hannah@fixflow.dev` | Hannah Cole — Office Manager |

Each door only accepts its own post: signing in to the administrator portal with a technician
account returns **403** with the address of the right door, and the login screen then links
straight to it. Public signup (`/register`) deliberately offers **Reporter** and **Technician**
only — manager and administrator accounts are created by an admin under *Settings → User
accounts*, so nobody can mint an admin by signing up.

Other seeded logins: `manager2@fixflow.dev`, plus technicians for HVAC, plumbing, IT,
lifts, cleaning, structural, security and appliances (`tech.hvac@fixflow.dev`, etc.),
and requesters (`omar@`, `yuki@`, `fatima@`, `peter@`, `chloe@`, `samuel@`, `ines@`).

Every portal offers **one-click demo logins** for the accounts that belong to it (served from
`GET /api/auth/demo-accounts`, which now reports each account's portal), so you can hop between
roles instantly rather than typing credentials.

### Seeded demo data

Reproducible (seeded PRNG) so every machine looks the same:
**20 users · 9 technicians · 12 categories · 14 locations · 46 tickets · 61 comments ·
413 events · 49 attachments · 44 notifications.**

---

## 📜 npm scripts

Run from the repository root:

| Script | Description |
|--------|-------------|
| `npm run setup` | Install + generate the Prisma client + apply migrations + seed |
| `npm run dev` | Run API + web dev server together (concurrently) |
| `npm run dev:api` | API only (watch mode) |
| `npm run dev:web` | Web dev server only |
| `npm run db:dev` | Start the bundled local PostgreSQL cluster (`.pgdata/`) |
| `npm run db:generate` | Regenerate the Prisma client after a schema change |
| `npm run db:migrate` | Create + apply a migration while developing |
| `npm run db:deploy` | Apply committed migrations (production / CI) |
| `npm run db:studio` | Open Prisma Studio against `DATABASE_URL` |
| `npm run seed` | Seed demo data |
| `npm run reset` | Truncate every table and re-seed |
| `npm test` | Backend tests (`node:test`, needs `DATABASE_URL`) |
| `npm run build` | Production build of the web client → `web/dist` |
| `npm run preview` | Preview the built web client |
| `npm start` | Run the API in production mode (serves `web/dist` if present) |

> The Prisma schema lives in `server/prisma/schema.prisma` and the migrations in
> `server/prisma/migrations/`. The old SQLite DDL file is gone — migrations are the single
> source of truth for the schema.

---

## 🔍 How the standout features work

### 1. Photo & location reports
`POST /api/tickets` accepts `multipart/form-data` with up to 8 `photos[]`. Coordinates come
from the browser's geolocation API (or are typed in), and each ticket binds to a row in the
`locations` directory (building / floor / zone / address / lat / lng). Attachments can also be
added after the fact with a `REPORT` / `RESOLUTION` phase.

### 2. Skill & workload auto-assignment
`server/src/services/assignment.js` scores every available technician and explains itself:

| Factor | Weight |
|--------|-------:|
| Exact trade match | **+40** |
| Adjacent/crossover trade | +18 |
| Spare capacity (20 − 5 × open tickets) | **+20** |
| Same zone as the fault | +16 |
| Available for work | +10 |
| Same building | +8 |
| Seniority (LEAD / SENIOR, JUNIOR penalty) | +12 / +8 / −10 |
| Track record (resolved tickets) | up to +8 |
| Ticket on hold | −6 |

Scores are capped at 100. Managers can request ranked `GET /api/tickets/:id/suggestions`,
or one-click **auto-assign** (`POST /api/tickets/:id/assign` with `mode: "AUTO"`).

### 3. Realtime status & notifications
Socket.IO rooms key off the authenticated user and the focused ticket. Events emitted:
`notification`, `ticket:created`, `ticket:updated`, `ticket:status`, `ticket:assigned`,
`ticket:commented`, `ticket:attachment`, `stats:dirty`, `sla:breached`, `presence:update`.
A background watchdog sweeps for SLA breaches every 60 seconds and pushes alerts.

### 4. Admin analytics dashboard
`GET /api/analytics/summary` (and friends) feed the Recharts dashboard: SLA compliance %,
first-response and resolution times, reopen rate, category mix, technician leaderboard,
zone hotspots and a priority × category matrix.

### 5. AI complaint categorisation & urgency
`server/src/services/ai.js` implements **`fixflow-triage-v1`**: a lexicon + rules engine that
predicts category, priority (`LOW/MEDIUM/HIGH/CRITICAL`), an urgency score, sentiment,
safety flags (e.g. `STRUCTURAL_RISK`, fire/smoke, electrical hazard), tags, a one-line summary
and suggested first actions. A live preview powers the "AI insight" panel while the user types
(`POST /api/tickets/ai/preview`).

If `OPENAI_API_KEY` is set, the heuristic result is blended with an LLM and falls back
**silently** to the heuristic on any error — so the demo always works offline and deterministically.

**SLA policy:** `due_at = created_at + category_baseline_hours × priority_multiplier`
(`CRITICAL ×0.25`, `HIGH ×0.5`, `MEDIUM ×1`, `LOW ×2`).

---

## 🧮 Domain model

**Roles:** `ADMIN`, `MANAGER`, `TECHNICIAN`, `REQUESTER`
**Technician levels:** `JUNIOR`, `SENIOR`, `LEAD`

**Ticket statuses** (workflow):
`NEW → TRIAGED → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED`
side states: `ON_HOLD`, `CANCELLED`

**Ticket priorities:** `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`

**Core tables:** `users`, `categories`, `locations`, `tickets`, `ticket_comments`,
`ticket_events` (audit trail), `attachments`, `notifications`, `assignment_logs`.

---

## 🌐 API reference

All responses are JSON shaped as `{ "data": … }` on success and `{ "error": "…" }` on failure.
Authenticated routes expect `Authorization: Bearer <token>`.

### Auth — `/api/auth`
| Method | Path | Notes |
|--------|------|-------|
| `POST` | `/register` | Self-signup as `REQUESTER` or `TECHNICIAN` only |
| `POST` | `/login` | Returns `{ token, user }` |
| `GET` | `/me` | Current user |
| `PATCH` | `/me` | Update profile, skills, availability, password |
| `GET` | `/demo-accounts` | One-click persona list (disabled in production) |
| `GET` | `/meta` | Category list + AI metadata |

### Meta — `/api/meta` (public)
`GET /health` · `GET /categories` · `GET /locations` · `GET /zones` ·
`GET /public-stats` · `GET /users/:id/card`

### Tickets — `/api/tickets`
| Method | Path | Access | Notes |
|--------|------|--------|-------|
| `GET` | `/` | auth | Filters: `status`, `priority`, `category`, `scope` (`mine\|assigned\|unassigned\|open`), `sla`, `q`, `sort`, `page`, `limit`; `?view=board` for kanban |
| `GET` | `/counts` | auth | Badge counts per status/scope |
| `POST` | `/ai/preview` | auth | Live triage prediction while typing |
| `GET` | `/:id` | auth | Full detail: comments, events, attachments, assignment log, transitions |
| `GET` | `/:id/suggestions` | manager | Ranked technician suggestions |
| `POST` | `/` | auth | Create (multipart `photos[]`) |
| `PATCH` | `/:id` | auth | Edit title/description/category/priority/location |
| `POST` | `/:id/status` | auth | Transition status (+ optional note) |
| `POST` | `/:id/assign` | manager | `mode: MANUAL \| AUTO` |
| `POST` | `/:id/comments` | auth | Add comment (public or internal) |
| `POST` | `/:id/attachments` | auth | Add photos (`REPORT`/`RESOLUTION` phase) |

### Users — `/api/users`
`GET /technicians` (auth) · `GET /` (manager) · `GET /:id` (self/manager) ·
`POST /` (admin) · `PATCH /:id` (admin) · `POST /:id/reset-password` (admin) ·
`GET /skills/catalog`

### Analytics — `/api/analytics` (manager)
`GET /overview` · `/categories` · `/technicians` · `/sla` · `/hotspots` ·
`/priority-matrix` · `/summary`

### Dashboard — `/api/dashboard` (auth, role-aware)
`GET /` — returns a payload tuned to the caller's role (personal stats, queue, needs-action
list, activity feed, and for managers the full analytics summary).

### Notifications — `/api/notifications` (auth)
`GET /` · `GET /unread-count` · `POST /:id/read` · `POST /read-all` · `DELETE /:id`

---

## 🧪 Testing

```bash
npm test
```

Runs the backend suite with the Node built-in test runner:

- `server/test/ai.test.js` — triage categorisation, urgency, safety flags
- `server/test/assignment.test.js` — scoring, skill match, workload balancing
- `server/test/auth.test.js` — register → sign out → sign in, email casing, wrong password,
  duplicate signup, admin signup rejected, and the **portal matrix** (each post enters only
  its own door) — the accounts it creates are deleted afterwards

The API tests need a reachable `DATABASE_URL`. They create throwaway accounts with unique
addresses, so a seeded demo workspace stays intact.

---

## 📦 Production build (single-port mode)

```bash
npm run build     # builds web/dist
npm start         # API serves the built SPA + API on :4000
```

When `web/dist/index.html` exists, Express serves the SPA and falls back to `index.html` for
client-side routes, so the whole app runs on a single port. For a real deployment, set a strong
`JWT_SECRET`, restrict `CORS_ORIGIN`, and put the app behind a reverse proxy / HTTPS terminator.

---

## ⚙️ Configuration (`.env`)

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `4000` | API port |
| `JWT_SECRET` | `change-me-in-production` | Token signing secret (**change in prod**) |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CORS_ORIGIN` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed origins (comma-separated) |
| `DATABASE_URL` | — | PostgreSQL connection string (required) |
| `UPLOAD_DIR` | `server/uploads` | Photo storage |
| `MAX_UPLOAD_MB` | `10` | Max photo size |
| `OPENAI_API_KEY` | _(empty)_ | Enables optional LLM blending |
| `OPENAI_MODEL` | `gpt-4o-mini` | LLM model when enabled |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | LLM endpoint |
| `AI_TIMEOUT_MS` | `9000` | LLM request timeout before heuristic fallback |
| `VITE_API_URL` | _(empty)_ | **Web client** API origin for production deploys (e.g. Netlify). Empty = same-origin/proxied. |

---

## 🚀 Deployment

### Option A — Netlify (frontend) + separately-hosted API ✅

Netlify can only host the **static** React build. The Express API needs a Node host
(Render/Railway/Fly/VPS) for Socket.IO's long-lived process and for the uploaded photos, and it
needs a **PostgreSQL database** — hosted on Neon, Supabase, Render Postgres or RDS. (Uploaded
files still live on disk, so mount a volume for `UPLOAD_DIR`.)

**1. Deploy the API** (example: Render → *New → Web Service*)

| Setting | Value |
|---------|-------|
| Root Directory | _(leave empty — repo root)_ |
| Build Command | `npm install` |
| Start Command | `npm --workspace server run start` |
| Env `NODE_VERSION` | `22` |
| Env `JWT_SECRET` | a long random string |
| Env `CORS_ORIGIN` | `https://your-site.netlify.app` (your Netlify URL) |
| Env `DATABASE_URL` | the Postgres connection string from your provider |
| Env `UPLOAD_DIR` | `/var/data/uploads` |

The database now lives outside the dyno, so no disk is needed for it — mount one at `/var/data`
only so uploaded photos survive a restart. Apply the schema and seed once from the service
**Shell** tab:

```bash
npm run db:deploy
npm run seed
```
Your API is now live at e.g. `https://fixflow-api.onrender.com` — verify `/api/health`.

**2. Deploy the frontend on Netlify**

The repo ships a `netlify.toml` that already sets the build command, publish directory, Node
version and SPA fallback. Connect the repo and leave **Base directory empty** (Netlify UI →
*Site configuration → Build & deploy*). Then add one environment variable:

| Variable | Value |
|----------|-------|
| `VITE_API_URL` | `https://fixflow-api.onrender.com` (your API URL, no trailing slash) |

Redeploy. The client now sends `/api` and Socket.IO traffic directly to the API host, and the
`CORS_ORIGIN` on the API authorises the Netlify origin.

> **Why this fixes the 404:** without `VITE_API_URL`, login POSTs to
> `https://your-site.netlify.app/api/auth/login` — a path Netlify knows nothing about, so it 404s.

### Option B — single Node service (skip Netlify)

Because the server serves `web/dist` when it exists, you can run the whole app on one Node host:

```bash
npm run build     # build the SPA
npm start         # API serves the SPA + API on one port
```

Deploy with build `npm run build` and start `npm --workspace server run start`, and open the
service URL directly. No `VITE_API_URL` or CORS configuration is needed.

---

## 🛠️ Troubleshooting

- **`Can't reach database server` / P1001** — the database URL is missing or the database is not
  running. Start the bundled one with `npm run db:dev`, or point at a hosted Postgres.
- **`The table does not exist` (P2021)** — migrations were never applied: `npm run db:deploy`.
- **A 403 on sign-in saying "This account is a technician account…"** — wrong door. Reporters
  sign in at `/login`, technicians at `/technician/login`, managers at `/manager/login`,
  administrators at `/admin/login`.
- **`EADDRINUSE` on port 4000/5173** — another instance is running. Kill it, or change `PORT`.
- **Login returns 404 after deploying to Netlify** — Netlify hosts only the static app. Deploy the
  API separately and set `VITE_API_URL` on Netlify (see **Deployment** above).
- **Blank page after opening a ticket** — make sure you are on the latest code and hard-refresh
  (`Ctrl+Shift+R`); a stale dev-server hot-reload can cache a broken module.
- **"Account created, but I can't sign in afterwards"** — check these in order:
  1. `npm run reset` (and `npm run seed`) **wipe the users table**. Any account you registered
     before a reset is gone — sign up again, or use a seeded demo persona.
  2. **`npm run reset` truncates the users table** — on a shared or hosted database, any account
     created before the reset no longer exists. Your data now lives in PostgreSQL, so an ordinary
     redeploy does not wipe it; only an explicit reset or a dropped database does.
  3. Register and sign in against the **same API**. If `VITE_API_URL` changed between visits, the
     account exists on the other host.
  4. Emails are stored lowercased and trimmed, so casing and stray spaces are not the problem;
     the password is matched exactly, spaces included.
- **No demo data** — run `npm run reset` to rebuild the database.
- **Node version error** — upgrade to Node ≥ 22.5 (the generated Prisma client is TypeScript).

---

## 📝 Notes

- Uploaded photos in the demo seed are generated SVG placeholders — no binary assets required.
- The AI triage engine is intentionally deterministic so demos and tests are reproducible.
- All mutations are written to `ticket_events`, giving every ticket a complete audit trail.

---

## 📄 License

Released for demonstration/educational purposes. Add your preferred license here before
distributing.
