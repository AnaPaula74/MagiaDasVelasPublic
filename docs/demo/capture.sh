#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/../.."
test "${NODE_ENV:-}" = development
: "${DB_PASSWORD:?}" "${DEMO_PASSWORD:?}"
for file in backend/.env frontend/.env frontend/.env.*; do
  if [[ -f "$file" && "$file" != *.example ]]; then echo "Use a clean checkout without $file"; exit 1; fi
done
node docs/demo/check.mjs before
export TZ=UTC DB_HOST=127.0.0.1 DB_PORT=33879 DB_NAME=magia_tour DB_USER=root PORT=33880 FRONTEND_URL=http://127.0.0.1:33881
export JWT_SECRET="$(openssl rand -hex 32)" JWT_REFRESH_SECRET="$(openssl rand -hex 32)"
env -i PATH="$PATH" HOME="$HOME" VITE_API_URL=http://127.0.0.1:33880/api/v1 bash -c 'cd frontend && exec node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 33881 --strictPort' &
web=$!
cleanup() {
  if [[ -n "${api:-}" ]]; then kill "$api" 2>/dev/null || true; fi
  kill "$web" 2>/dev/null || true
}
trap cleanup EXIT
sleep 2
kill -0 "$web"
for stage in pos shop customer extra admin reports; do
  (cd backend && exec env -i PATH="$PATH" HOME="$HOME" TZ=UTC NODE_ENV=development DB_HOST="$DB_HOST" DB_PORT="$DB_PORT" DB_NAME="$DB_NAME" DB_USER=root DB_PASSWORD="$DB_PASSWORD" PORT="$PORT" FRONTEND_URL="$FRONTEND_URL" JWT_SECRET="$JWT_SECRET" JWT_REFRESH_SECRET="$JWT_REFRESH_SECRET" node dist/src/server.js) &
  api=$!
  for attempt in {1..30}; do
    if curl -fsS "http://127.0.0.1:$PORT/api/v1/categories" >/dev/null 2>&1; then break; fi
    sleep 1
  done
  kill -0 "$api"
  curl -fsS "http://127.0.0.1:$PORT/api/v1/categories" >/dev/null
  node docs/demo/tour.mjs "$stage"
  kill "$api"
  wait "$api" || true
  api=
done
node docs/demo/check.mjs after
