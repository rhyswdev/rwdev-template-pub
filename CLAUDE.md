# CLAUDE.md

Architecture notes for working in this repo. See `README.md` for the full tour.

## What this is

A pnpm + Turborepo monorepo of independent Next.js (App Router) apps that share
ONE auth system, ONE GraphQL layer, and ONE Postgres. Scope: `@acme/*`. Generic
template — no real names, no committed secrets.

## Layout

- `apps/` — `portal` (auth issuer + launcher, runs in compose), `tasks` and
  `dashboard` (feature apps, run via `./apps.sh`).
- `packages/` — `config` (tsconfig), `ui` (Tailwind + shadcn), `core` (Hasura
  client + JWT signing + JWKS + env helpers + app registry), `auth` (shared Better
  Auth handler + tenant resolution), `app-shell` (`defineApp`, `AppShell`, server
  route guards).
- `infra/` — `db/init` (creates `appdb` + `hasura_metadata`), `liquibase`
  (ALL DDL), `hasura` (declarative metadata).
- `docker-compose.yml` — backend. `apps.sh` — frontend runner. `blog/` — Astro,
  OUTSIDE the workspace.

## Key invariants

- **Packages are consumed as source** via Next `transpilePackages`; their `build`
  script is `tsc --noEmit` (typecheck only). Apps build with `next build`
  (`output: "standalone"`).
- **Env is read lazily** (at request time), never at module top-level, so
  `next build` needs no secrets. Clients/auth are memoized singletons.
- **Client/server split:** server-only code (`pg`, Better Auth server) is imported
  from `@acme/auth` and `@acme/app-shell/server`; browser code uses
  `@acme/auth/client`. Never import the server entries from a client component.
- **Auth/SSO:** one Better Auth config, same secret + DB + cookie prefix across
  apps. Host-scoped `localhost` cookie → SSO across ports.
- **JWT→Hasura:** `@acme/core` signs short-lived RS256 tokens with a dev keypair
  (`pnpm keys:gen` → `.env`); the portal serves the public JWKS at
  `/api/auth/jwks`; Hasura validates against it.
- **Tenancy:** roles are `owner` / `member` / `viewer` (NOT `admin` — reserved by
  Hasura). Permissions filter by `x-hasura-org-id`; inserts use column presets so
  cross-tenant writes are impossible.
- **Migrations:** Liquibase changelogs are idempotent (`CREATE … IF NOT EXISTS`);
  re-running `migrate` is a no-op. Hasura metadata is applied via `replace_metadata`.
- **Startup ordering** (compose, healthcheck-enforced):
  `postgres → migrate → portal → hasura → hasura-init`. Hasura needs the portal's
  JWKS at boot, so the order is required, not cosmetic.

## Common commands

```bash
pnpm install                       # install workspace
pnpm -w build                      # turbo build (packages + apps)
pnpm -w lint                       # eslint everywhere
pnpm --filter @acme/<app> build    # build one app in isolation
docker compose up -d               # backend
./apps.sh build && ./apps.sh up    # feature apps in tmux
```

## Adding an app

1. Add it to `APPS` in `packages/core/src/apps.ts` (name, port, env URL key).
2. Scaffold `apps/<name>` mirroring `apps/tasks` (config, `Dockerfile`,
   `app/api/auth/[...all]/route.ts`, `defineApp` in `lib/app.ts`).
3. Add its port to `APP_PORTS` in `apps.sh`.
4. New tables → a Liquibase changelog + tracking/permissions in
   `infra/hasura/replace_metadata.json`.
