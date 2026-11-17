#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
project="findotrip-smoke-$$"
compose=(docker compose --project-name "$project" -f compose.rehearsal.yaml)
docker compose version >/dev/null
node --version >/dev/null
scratch=$(mktemp -d)

cleanup() {
  result=$?
  trap - EXIT
  if (( result != 0 )); then
    "${compose[@]}" logs --tail 30 >&2 || true
  fi
  if ! "${compose[@]}" down --volumes; then
    result=1
  fi
  rm -rf "$scratch"
  exit "$result"
}
trap cleanup EXIT

"${compose[@]}" config --quiet
"${compose[@]}" up -d

origin=https://localhost:3443
ca="$scratch/root.crt"
ready=false
for ((attempt=0; attempt<45; attempt++)); do
  if "${compose[@]}" cp edge:/data/caddy/pki/authorities/local/root.crt "$ca" >/dev/null 2>&1 &&
    curl --max-time 3 --cacert "$ca" -fsS "$origin/api/v1/health/ready" >"$scratch/ready.json" &&
    node -e 'if (JSON.parse(require("node:fs").readFileSync(process.argv[1])).data?.status !== "ready") process.exit(1)' "$scratch/ready.json"; then
    ready=true
    break
  fi
  sleep 1
done
if ! "$ready"; then
  printf '%s\n' 'HTTPS API readiness timed out.' >&2
  exit 1
fi
curl --max-time 5 --cacert "$ca" -fsS "$origin/catalog" >/dev/null

healthy=false
for ((attempt=0; attempt<20; attempt++)); do
  jobs=$("${compose[@]}" exec -T db psql -U rehearsal -d rehearsal -Atqc "
    SELECT count(*) FROM worker_job_health
    WHERE outcome='ok' AND last_finished_at > now()-interval '45 seconds'
  ")
  if [[ "$jobs" == 6 ]]; then
    healthy=true
    break
  fi
  sleep 1
done
if ! "$healthy"; then
  printf '%s\n' 'Six fresh worker jobs were not observed.' >&2
  exit 1
fi
printf '%s\n' 'Trusted HTTPS, API readiness, catalog and six worker jobs passed.'
