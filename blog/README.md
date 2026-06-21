# blog

A static [Astro](https://astro.build) site. It is **intentionally outside** the
pnpm workspace (`pnpm-workspace.yaml` only globs `apps/*` and `packages/*`), to
demonstrate that not everything in a monorepo has to share tooling — this site has
its own dependencies and its own build, and is unaffected by `pnpm -w build`.

```bash
cd blog
npm install        # or pnpm install — its own isolated install
npm run dev        # http://localhost:4321
npm run build      # static output in ./dist
```

Deploy `dist/` to any static host. No backend, no auth, no database.
