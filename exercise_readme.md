# Presight User Directory

A small full-stack user directory: search, filter, sort, and infinitely
scroll through a large seeded dataset of people. Built as a React + Vite
client and a Node/Express API backed by SQLite.

`README.md` is the original exercise brief, unchanged. This file documents
the implementation: stack, setup, API, and design decisions.

## Quick Start

New to this repo? Here's the fastest way to see it running.

### Option A — Local dev (recommended for first time)

1. Make sure you have **Node.js 24+** installed: `node -v`
2. Install dependencies (once, from the repo root):
   ```bash
   npm install
   ```
3. Create the database with 10,000 sample users:
   ```bash
   npm run seed
   ```
4. Start the app:
   ```bash
   npm run dev
   ```
   This starts the API and the web app together and prints when both are ready.
5. Open your browser to **http://localhost:5173** — you should see the user
   directory: search, sidebar filters, sorting, and an infinitely scrolling
   list of cards.
6. Press `Ctrl+C` in the terminal to stop it when you're done.

Steps 2 and 3 only need to be done once. After that, step 4 is all you need
each time you come back to it (repeat step 3 anytime you want to reset the
data).

### Option B — Docker (nothing to install but Docker itself)

Skip all of the above and just run:

```bash
docker compose up --build
```

Then open **http://localhost:4000**. This builds and runs the whole
app — server, web app, and database — inside one container. It's slower to
start the first time (it's building everything), but there's nothing else
to set up on your machine.

> **Don't run both at once** — local dev and Docker both use port 4000, so
> stop one before starting the other.

### Which one should I use?

Use **Option A while writing code** and **Option B to verify the build**.

`npm run dev` runs the Vite dev server, which hot-reloads: save a file and
the browser updates in place, keeping component state (what you typed in the
search box, scroll position, which filters are open). Editing CSS doesn't
even re-run the components.

`docker compose up --build` deliberately does *not* do this — it's the
production path. The Dockerfile `COPY`s the source into the image and runs
`vite build`, so the client becomes static files in `client/dist` that
Express serves; there's no Vite process and no HMR socket. Every code change
means a full rebuild (reinstall → type-check → bundle → restart), which is
far too slow for a debugging loop. That's the point of it, though: it's what
catches problems that only appear in a production build, so it's worth
running once before you hand the project over.

The sections below cover the same setup in more detail (environment
variables, resetting Docker's data volume, useful scripts, etc.).

## Stack

| | |
|---|---|
| Client | React 19, Vite, TypeScript, hand-written CSS (semantic class names + custom properties), React Router v7, TanStack Query, TanStack Virtual |
| Server | Node.js 24, Express 5, TypeScript, [`node:sqlite`](https://nodejs.org/api/sqlite.html) (built-in, no native module compilation), Zod |
| Data | SQLite file, deterministically seeded with [`@faker-js/faker`](https://fakerjs.dev/) |
| Tests | Vitest (+ Testing Library on the client) |
| Deployment | Single multi-stage `Dockerfile` + `docker-compose.yml` |

Node 24+ is required — the server uses the built-in `node:sqlite` module
instead of a native addon like `better-sqlite3`, so there's nothing to
compile and Docker/local behavior are identical.

## Project layout

```
server/           Express API + SQLite
  src/
    config/          env parsing
    db/              connection + schema
    modules/users/   routes → controller → service → repository (SQL lives only here)
    modules/avatars/ deterministic SVG avatar generator
    middleware/      error handling, 404s
    seed/            deterministic fake-data generator + CLI
  tests/             Vitest — filter/sort/facet/pagination correctness

client/           React app
  src/
    app/                   router, query client, layout
    features/users/
      api/                 fetch calls + response types
      hooks/               URL-state, infinite list, facets, column count
      components/          card, list (virtualized), sidebar, filters, states
    components/ui/         shared primitives (Button, Chip, Drawer, Spinner)
    lib/                   http client, debounce hook
  tests/             Vitest + Testing Library

Dockerfile, docker-compose.yml   single-container local deployment
```

Each package is independently buildable/testable; the only coupling is the
HTTP API contract described below, and in Docker, that the server serves the
client's build output.

## Prerequisites

- Node.js 24+ (`nvm use` picks this up from `.nvmrc`)
- npm (ships with Node)
- Docker + Docker Compose, for the containerized path

## Local setup (no Docker)

```bash
# from the repo root
npm install          # installs both workspaces
npm run seed         # creates + seeds server/data/app.db (10,000 users)
npm run dev           # runs the API (port 4000) and Vite dev server (port 5173) together
```

Open **http://localhost:5173**. The Vite dev server proxies `/api/*` to the
Express server on port 4000, so the browser only ever talks to one origin.

Re-running `npm run seed` at any time drops and recreates the database from
scratch — it's deterministic (fixed random seed), so you always get the same
10,000 users back.

Other useful scripts (all runnable from the repo root or with `-w server` /
`-w client`):

```bash
npm run build   # type-checks and builds both workspaces (server -> server/dist, client -> client/dist)
npm run start   # runs the built server, which also serves the built client (production mode)
npm test        # runs both test suites
```

### Environment variables (server)

Copy `server/.env.example` to `server/.env` to override any of these for
local dev; all have sane defaults and Docker Compose sets them explicitly.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | API port |
| `DB_PATH` | `./data/app.db` | SQLite file location, relative to `server/` |
| `CLIENT_DIST_PATH` | `../client/dist` | Where the server looks for the built client (production only) |
| `SEED_USER_COUNT` | `10000` | How many users `npm run seed` generates |
| `SEED_RANDOM_SEED` | `presight-2026` | Fixed seed so generated data is reproducible |

## Running with Docker Compose

```bash
docker compose up --build
```

Then open **http://localhost:4000** — one container serves both the API and
the built React app. On first boot the entrypoint seeds the database
automatically (only if `server/data/app.db` doesn't already exist); the data
lives in a named volume (`presight-db`) so it survives `docker compose
restart` / `down` + `up`. To start over with a fresh dataset:

```bash
docker compose down -v   # also removes the named volume
docker compose up --build
```

The container exposes `GET /api/health` and Compose uses it as a healthcheck
(`docker compose ps` shows `healthy` once the server is accepting requests).

## API

Two read-only endpoints, both accepting the same filter parameters.

```
GET /api/users
  ?q=<text>                      matches first_name, last_name, or "first last" (case-insensitive)
  &nationality=<value>           repeatable; OR semantics across values
  &hobby=<value>                 repeatable; AND semantics across values (must have all)
  &sort=first_name|last_name|age|nationality
  &order=asc|desc
  &page=<n>                      1-indexed, default 1
  &limit=<n>                     default 30, max 100

  -> { data: User[], pagination: { page, limit, total, hasMore } }
```

```
GET /api/users/facets
  ?q=...&nationality=...&hobby=...   (same shape as above, no sort/page/limit)

  -> {
       hobbies: { value: string, count: number }[],       // top 20
       nationalities: { value: string, count: number }[]  // top 20
     }
```

**Facet counts are "faceted"**, not self-limiting: the hobbies list reflects
the active text + nationality filters but ignores the current hobby
selection (so picking one hobby doesn't collapse the list to just that
hobby — you can keep narrowing). Symmetrically, the nationalities list
ignores the current nationality selection. Both lists still respect the text
filter and the *other* dimension's filter.

**Sorting** always adds `id` as a final tie-breaker (ascending), so
pagination never duplicates or drops a row even when many users share the
same sort-field value.

**Avatars**: `GET /api/avatars/:id.svg?initials=XX&hue=NNN` renders a
deterministic colored-initials SVG. No external image service or network
call is involved, so the app (including seeding) works fully offline —
useful for Docker environments without outbound internet.

## Design notes

- **URL is the source of truth for view state.** Text filter, selected
  hobbies/nationalities, sort field, and sort direction all live in the
  query string (`useSearchParams`). Reloading or sharing a URL restores the
  exact same view. The search box debounces locally before committing to the
  URL (so typing doesn't thrash history or trigger a request per keystroke).
- **Virtualization** (`@tanstack/react-virtual`) virtualizes *rows* of a
  responsive card grid (1/2/3 columns by viewport width), not individual
  cards, so the column count can change without breaking the virtualizer. A
  trailing sentinel row triggers the next page fetch when it scrolls into
  view.
- **SQL, not application code, owns filter semantics.** Hobby AND-matching
  uses `GROUP BY ... HAVING COUNT(DISTINCT hobby_id) = n`; nationality
  OR-matching is a plain `IN (...)`; the two faceted-count queries reuse the
  same WHERE-builder with one dimension omitted. This keeps the correctness-
  critical logic in one small, directly-tested module
  (`server/src/modules/users/users.repository.ts`).
- **Single-container deployment.** Express serves the built client (with SPA
  fallback for client-side routes) alongside the API, so Docker Compose only
  needs one service and one port.
- **Plain CSS with semantic class names.** All styling lives in
  `client/src/styles/index.css`, keyed off names that match the component
  that renders them (`.user-card__avatar`, `.facet-group__count`), with a
  custom-property token block at the top for colors, spacing, and radii.
  Only genuinely per-render values stay as inline `style`: the virtualizer's
  row offsets and the grid's computed column count. Note that the
  breakpoints in `gridLayout.ts` (640px/1024px) must stay in sync with the
  media queries in the stylesheet, and `CARD_HEIGHT`/`ROW_GAP` in
  `UserList.tsx` with `--card-height`/`--row-gap`.

## Testing

```bash
npm test               # both workspaces
npm test -w server      # 25 tests: text/hobby/nationality filter semantics,
                         # combined filters, sort tie-breaking, pagination
                         # completeness (no dupes/gaps), faceted counts,
                         # query-param validation
npm test -w client       # 30 tests: URL-state parsing/round-tripping, grid
                         # layout math, card rendering, debounced search,
                         # and a mocked-fetch integration test covering
                         # loading/empty/error states and the full page
```

## Known trade-offs / things I'd flag in review

- The original `server/package.json` template included `@types/node-fetch`
  as a dependency, which hinted at fetching seed data from an external API.
  I generated data fully offline instead (Faker + a fixed hobby/nationality
  taxonomy, deterministic seed) so `docker compose up` never depends on
  network access. Happy to switch to an external data source if that was
  the intent.
- `react-router`'s `@types/react-router` / `@types/react-router-dom` were
  dropped from `client/package.json` — react-router v7 ships its own types,
  and the old `@types` packages (versioned for v5) would conflict.
- Facet/user-list queries recompute `COUNT(*)` per request rather than
  maintaining materialized counters. At 10k rows this is sub-millisecond: it
  wouldn't stay that way at, say, 10M+ rows, at which point I'd look at
  precomputed rollups or a search index instead.
