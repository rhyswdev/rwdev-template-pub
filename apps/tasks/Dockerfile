# syntax=docker/dockerfile:1
# Self-contained image for the tasks app. Build context is the REPO ROOT:
#   docker build -f apps/tasks/Dockerfile -t acme-tasks .
FROM node:22-alpine AS base
ENV PNPM_HOME=/pnpm
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @acme/tasks build

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3001
ENV HOSTNAME=0.0.0.0
WORKDIR /repo
COPY --from=build /repo/apps/tasks/.next/standalone ./
COPY --from=build /repo/apps/tasks/.next/static ./apps/tasks/.next/static
COPY --from=build /repo/apps/tasks/public ./apps/tasks/public
EXPOSE 3001
CMD ["node", "apps/tasks/server.js"]
