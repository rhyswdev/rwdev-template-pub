🤖 Built with [Claude Code](https://claude.com/claude-code)

# Multi-App Shared-Infrastructure Monorepo

A portfolio-quality **template** for a monorepo of several independent web apps that share **one** auth system, **one** GraphQL layer, and **one** database — yet each app still builds, runs, and ships entirely on its own. Fork it, rename `@acme/*`, and you have a working multi-tenant suite with SSO, a JWT→GraphQL bridge, healthcheck-ordered infrastructure, and a single command to run every app as its own production container.

> Everything here is generic placeholder material. No real names, no real secrets — only `.env.example` with safe local-dev defaults.

---

## Architecture

```
                              ┌───────────────────────────────────────────────┐
                              │                    Browser                     │
                              │   ONE host-scoped `localhost` cookie  →  SSO   │
                              └──────┬─────────────────┬─────────────────┬─────┘
                       :3000        │      :3001       │      :3002      │
                 ┌─────────────────┐│ ┌───────────────┐│ ┌──────────────┐│
                 │     portal      ││ │     tasks      ││ │  dashboard   ││
                 │  auth issuer +  │◄┘ │  feature app  │◄┘ │ feature app  │◄┘
                 │  app launcher   │   │ (task list)   │   │ (aggregates) │
                 └────────┬────────┘   └───────┬───────┘   └──────┬───────┘
                          │                    │                  │
            every app mounts the SAME @acme/auth handler against the shared DB
            every app signs a short-lived Hasura JWT via @acme/core (RS256)
                          │                    │                  │
   JWKS  ◄────────────────┘                    ▼                  ▼
   GET /api/auth/jwks                  ┌──────────────────────────────────────┐
   (Hasura validates tokens here)      │     Hasura GraphQL  ·  :8080          │
                                       │     JWT mode · row-scoped by org      │
                                       └───────────────────┬──────────────────┘
                                                           │ x-hasura-org-id
                                                           ▼
   ┌──────────────────────────────────────────────────────────────────────────┐
   │   ONE Postgres        appdb  (Liquibase-owned DDL)  +  hasura_metadata     │
   └──────────────────────────────────────────────────────────────────────────┘

   Backend services (postgres · migrate · portal · hasura · hasura-init) share an
   EXTERNAL docker network `acme_net` and find each other by DNS. The feature apps
   run via ./apps.sh with --network host, so localhost:* reaches the same ports.
```

**Startup ordering is healthcheck-enforced:**

```
postgres (healthy) → migrate (completed) → portal (healthy) → hasura (healthy) → hasura-init (completed)
```

If Hasura starts before the portal, it cannot fetch the JWKS and exits — so the
ordering above is not cosmetic, it is required. The compose file encodes it with
`depends_on` + `condition: service_healthy / service_completed_successfully`.

---

## Why shared infrastructure?

Running N apps as N independent silos means N auth systems, N databases, N sets of
migrations, and no way for a user to move between products without signing in again.
This template demonstrates the opposite trade-off:

- **One identity.** A session created in any app is valid in all of them. On
  localhost the Better Auth cookie is host-scoped (`localhost`), so it is sent
  across ports — instant SSO between `portal`, `tasks`, and `dashboard`. No app
  calls another for auth; they each mount the **same** handler against the shared DB.
- **One data plane.** Every app reads and writes the **same** Hasura GraphQL API
  over the **same** Postgres. The `tasks` app inserts a row; the `dashboard` app
  counts it — no per-app backend, no data duplication, no sync.
- **One source of truth for schema.** Liquibase owns *all* DDL via idempotent
  changelogs. `docker compose up` re-runs migrations safely every time.
- **One tenancy model.** An org + per-app role table maps onto Hasura's
  `x-hasura-org-id` / `x-hasura-default-role` claims, so every GraphQL query is
  automatically row-scoped to the caller's organization.

…**without** giving up independence: each app has its own Dockerfile and image and
can be built, run, and deployed entirely alone (see
[Ship one app independently](#ship-one-app-independently)).

---

## Stack

Next.js (App Router) · React 19 · TypeScript (strict) · Tailwind + shadcn/Radix ·
Better Auth · raw `pg` (no ORM) · Hasura GraphQL · pnpm + Turborepo · Liquibase · Docker

---

## Repository layout

```
acme-monorepo/
├── apps/
│   ├── portal/         @acme/portal      canonical auth issuer + app launcher  (in compose)
│   ├── tasks/          @acme/tasks        feature app: org-scoped task list
│   └── dashboard/      @acme/dashboard    feature app: org overview (aggregates)
├── packages/
│   ├── config/         @acme/config       shared tsconfig bases
│   ├── ui/             @acme/ui           Tailwind preset + shadcn/Radix components
│   ├── auth/           @acme/auth         shared Better Auth handler + tenant resolver
│   ├── core/           @acme/core         Hasura client + config helpers + JWT signing/JWKS
│   └── app-shell/      @acme/app-shell    defineApp · AppShell chrome · route guards
├── infra/
│   ├── db/init/        create the shared databases on first boot
│   ├── liquibase/      changelogs (ALL DDL lives here)
│   └── hasura/         declarative metadata (table tracking + tenant permissions)
├── blog/               static Astro site — intentionally OUTSIDE the workspace
├── docker-compose.yml  backend: postgres · migrate · portal · hasura · hasura-init
├── apps.sh             run the feature apps as production containers (tmux)
└── scripts/gen-keys.mjs  generate a throwaway RS256 dev keypair
```

### Shared packages

| Package | Responsibility |
| --- | --- |
| `@acme/config` | TypeScript base configs (`base`, `nextjs`, `react-library`). |
| `@acme/ui` | Tailwind preset, global theme, and shadcn/Radix components (`Button`, `Card`, …). |
| `@acme/core` | Env helpers, app registry, the Hasura GraphQL client, and the RS256 JWT signing + JWKS used as the bridge to Hasura. |
| `@acme/auth` | The single Better Auth config (mounted by every app), tenant resolution, and signup auto-provisioning. |
| `@acme/app-shell` | `defineApp()`, the shared `AppShell`, and server route guards (`requireSession`, `getHasuraClient`). |

---

## Run it locally

**Prerequisites:** Docker, Node ≥ 20, pnpm, tmux.

```bash
# 0. install deps and create the throwaway dev keypair
pnpm install
cp .env.example .env
pnpm keys:gen                     # fills JWT_*_JWK_B64 in .env

# 1. create the shared external network (once)
docker network create acme_net

# 2. bring up the backend (postgres → migrate → portal → hasura → hasura-init)
docker compose up -d

# 3. build the feature-app production images
./apps.sh build

# 4. run them, each in its own tmux session (--network host)
./apps.sh up
```

Then open:

| URL | What |
| --- | --- |
| http://localhost:3000 | **portal** — create an account, then launch the other apps |
| http://localhost:3001 | **tasks** — add/complete tasks (already signed in via SSO) |
| http://localhost:3002 | **dashboard** — counts pulled from the same GraphQL layer |
| http://localhost:8080 | **Hasura console** (admin secret in `.env`) |

Sign up once in the portal; you are instantly authenticated in `tasks` and
`dashboard`. New users are auto-provisioned an organization with the `owner` role
in every app.

`./apps.sh` commands (each takes an optional `[app]`, defaulting to all):

```bash
./apps.sh build [app]     # build production image(s)
./apps.sh up [app]        # start in a detached tmux session
./apps.sh down [app]      # stop + kill session
./apps.sh restart [app]   # down then up
./apps.sh rebuild [app]   # build then restart (ship a change)
./apps.sh logs <app>      # follow logs
./apps.sh status [app]    # tmux / container / health
```

---

## Ship one app independently

Shared infrastructure does **not** mean a tangled deploy. Every app has its own
`Dockerfile` and its own image, and nothing about building or shipping one app
requires the others to be running.

```bash
# Build just the dashboard's production image and run it on its own:
./apps.sh rebuild dashboard
#   → docker build -f apps/dashboard/Dockerfile -t acme-dashboard .
#   → runs acme-dashboard on :3002 in its own tmux session

# Or build the app artifact directly, no Docker:
pnpm --filter @acme/dashboard build      # standalone Next.js output

# Or build/run its image by hand for any registry / orchestrator:
docker build -f apps/tasks/Dockerfile -t acme-tasks .
docker run --rm --network host -e PORT=3001 --env-file .env acme-tasks
```

Each app's image uses Next.js `output: "standalone"`, so the container is a
self-contained Node server. Point it at any reachable Postgres + Hasura + JWKS via
environment variables and it runs anywhere — the shared backend is just the default
local target. The portal stays in `docker-compose` because it **is** auth
infrastructure (it serves the JWKS that Hasura validates).

---

## How the pieces connect

**Auth / SSO.** `@acme/auth` exports one Better Auth instance (email + password,
sessions in the shared DB). Each app mounts it at `app/api/auth/[...all]`. Same
secret + same DB + same cookie prefix ⇒ one session everywhere.

**JWT → Hasura bridge.** A Better Auth session is not a Hasura token. On each
server render, `@acme/app-shell` resolves the user's org + per-app role, then
`@acme/core` signs a short-lived **RS256** JWT carrying the
`https://hasura.io/jwt/claims` set. The **portal** publishes the matching public
key as a JWKS at `/api/auth/jwks`; Hasura's `HASURA_GRAPHQL_JWT_SECRET` points its
`jwk_url` there. That is why the portal is "the issuer."

**Multi-tenancy.** `app.organization`, `app.membership`, and a per-app
`app.app_role` (`owner` / `member` / `viewer`) map onto Hasura permissions filtered
by `x-hasura-org-id`. Insert permissions use column presets
(`organization_id = x-hasura-org-id`, `created_by = x-hasura-user-id`), so a client
literally cannot write outside its own tenant. (`admin` is intentionally avoided as
a role name — it is Hasura's reserved superuser role.)

**Migrations & metadata.** Liquibase applies all DDL (`infra/liquibase/changelog`);
a one-shot container applies declarative Hasura metadata
(`infra/hasura/replace_metadata.json`). Both are idempotent.

---

## Definition of done (verified)

```bash
pnpm install && pnpm -w build      # Turbo build — all packages + 3 apps
pnpm -w lint                       # ESLint — clean
pnpm --filter @acme/tasks build    # a single app builds in isolation
docker compose config -q           # compose is valid; ordering is healthcheck-enforced
```

---

## License

MIT — see [LICENSE](./LICENSE).
