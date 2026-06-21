# syntax=docker/dockerfile:1
# Self-contained image for the dashboard app. Build context is the REPO ROOT:
#   docker build -f apps/dashboard/Dockerfile -t acme-dashboard .
FROM node:22-alpine AS base
ENV PNPM_HOME=/pnpm
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @acme/dashboard build

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3002
ENV HOSTNAME=0.0.0.0
WORKDIR /repo
COPY --from=build /repo/apps/dashboard/.next/standalone ./
COPY --from=build /repo/apps/dashboard/.next/static ./apps/dashboard/.next/static
COPY --from=build /repo/apps/dashboard/public ./apps/dashboard/public
EXPOSE 3002
CMD ["node", "apps/dashboard/server.js"]
