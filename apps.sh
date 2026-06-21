#!/usr/bin/env bash
# =============================================================================
#  apps.sh — run the frontend apps as production Docker images, each in its own
#  tmux session. Containers use `--network host`, so the localhost URLs in .env
#  resolve to the backend ports published by `docker compose` (Postgres 5432,
#  portal 3000, Hasura 8080).
#
#  The portal is NOT managed here — it lives in docker-compose (it is auth
#  infrastructure). This runner manages the independent feature apps.
#
#  Usage:
#     ./apps.sh build   [app]   # build the production image(s)
#     ./apps.sh up      [app]   # start in a detached tmux session
#     ./apps.sh down    [app]   # stop container + kill tmux session
#     ./apps.sh restart [app]   # down then up
#     ./apps.sh rebuild [app]   # build then restart (ship a change)
#     ./apps.sh logs    [app]   # follow container logs
#     ./apps.sh status  [app]   # show tmux/container/health
#
#  [app] is optional and defaults to ALL managed apps.
# =============================================================================
set -euo pipefail

cd "$(dirname "$0")"

# ── Managed apps and their host ports ────────────────────────────────────────
declare -A APP_PORTS=(
  [tasks]=3001
  [dashboard]=3002
)
ALL_APPS=(tasks dashboard)

IMAGE_PREFIX="acme"
ENV_FILE=".env"

c_reset=$'\033[0m'; c_bold=$'\033[1m'; c_green=$'\033[32m'; c_yellow=$'\033[33m'; c_red=$'\033[31m'

info() { printf '%s» %s%s\n' "$c_bold" "$*" "$c_reset"; }
ok()   { printf '%s✓ %s%s\n' "$c_green" "$*" "$c_reset"; }
warn() { printf '%s! %s%s\n' "$c_yellow" "$*" "$c_reset"; }
die()  { printf '%s✗ %s%s\n' "$c_red" "$*" "$c_reset" >&2; exit 1; }

require() { command -v "$1" >/dev/null 2>&1 || die "'$1' is required but not installed."; }
require docker
require tmux

image_of()   { echo "${IMAGE_PREFIX}-$1"; }
session_of() { echo "${IMAGE_PREFIX}-$1"; }

# Resolve the target list from an optional [app] argument.
targets() {
  local app="${1:-}"
  if [[ -z "$app" ]]; then
    printf '%s\n' "${ALL_APPS[@]}"
  elif [[ -n "${APP_PORTS[$app]:-}" ]]; then
    echo "$app"
  else
    die "Unknown app '$app'. Managed apps: ${ALL_APPS[*]}"
  fi
}

ensure_env() {
  [[ -f "$ENV_FILE" ]] || die "Missing $ENV_FILE. Run: cp .env.example .env && pnpm keys:gen"
}

build_one() {
  local app="$1" image; image="$(image_of "$app")"
  info "Building $image (apps/$app/Dockerfile)"
  docker build -f "apps/$app/Dockerfile" -t "$image" .
  ok "Built $image"
}

up_one() {
  local app="$1" image session port; image="$(image_of "$app")"; session="$(session_of "$app")"; port="${APP_PORTS[$app]}"
  ensure_env
  if tmux has-session -t "$session" 2>/dev/null; then
    warn "$app already running (tmux session '$session'). Use restart."
    return 0
  fi
  docker image inspect "$image" >/dev/null 2>&1 || die "Image $image not found. Run: ./apps.sh build $app"
  info "Starting $app on http://localhost:$port (tmux: $session)"
  tmux new-session -d -s "$session" \
    "docker run --rm --name $image --network host --env-file $ENV_FILE -e PORT=$port -e HOSTNAME=0.0.0.0 -e NODE_ENV=production $image"
  ok "$app up — attach with: tmux attach -t $session"
}

down_one() {
  local app="$1" image session; image="$(image_of "$app")"; session="$(session_of "$app")"
  info "Stopping $app"
  docker stop "$image" >/dev/null 2>&1 || true
  tmux kill-session -t "$session" 2>/dev/null || true
  ok "$app down"
}

logs_one() {
  local app="$1" image; image="$(image_of "$app")"
  info "Logs for $app (Ctrl-C to stop following)"
  docker logs -f --tail 120 "$image"
}

status_one() {
  local app="$1" image session port state health; image="$(image_of "$app")"; session="$(session_of "$app")"; port="${APP_PORTS[$app]}"
  if tmux has-session -t "$session" 2>/dev/null; then state="${c_green}running${c_reset}"; else state="${c_yellow}stopped${c_reset}"; fi
  if curl -fsS "http://localhost:$port/api/health" >/dev/null 2>&1; then health="${c_green}healthy${c_reset}"; else health="${c_red}down${c_reset}"; fi
  printf '  %-10s port %-5s tmux:%b  health:%b\n' "$app" "$port" "$state" "$health"
}

cmd="${1:-}"; app_arg="${2:-}"
[[ -z "$cmd" ]] && { grep -E '^#( |   )' "$0" | sed -E 's/^# ?//'; exit 0; }

# Validate in the main shell so an unknown app exits non-zero (a die() inside the
# process substitution below would only kill the subshell).
if [[ -n "$app_arg" && -z "${APP_PORTS[$app_arg]:-}" ]]; then
  die "Unknown app '$app_arg'. Managed apps: ${ALL_APPS[*]}"
fi

mapfile -t SELECTED < <(targets "$app_arg")

case "$cmd" in
  build)   for a in "${SELECTED[@]}"; do build_one "$a"; done ;;
  up)      for a in "${SELECTED[@]}"; do up_one "$a"; done ;;
  down)    for a in "${SELECTED[@]}"; do down_one "$a"; done ;;
  restart) for a in "${SELECTED[@]}"; do down_one "$a"; up_one "$a"; done ;;
  rebuild) for a in "${SELECTED[@]}"; do build_one "$a"; down_one "$a"; up_one "$a"; done ;;
  logs)    [[ -z "$app_arg" ]] && die "logs needs an app: ./apps.sh logs <${ALL_APPS[*]// /|}>"; logs_one "$app_arg" ;;
  status)  info "App status"; for a in "${SELECTED[@]}"; do status_one "$a"; done ;;
  *)       die "Unknown command '$cmd'. Run ./apps.sh with no args for usage." ;;
esac
