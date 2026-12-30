#!/usr/bin/env bash
set -euo pipefail
umask 077

if [[ $# != 1 || ! $1 =~ ^[0-9]+$ ]]; then
  printf 'Usage: %s EXPECTED_SCHEMA_VERSION\n' "$0" >&2
  exit 2
fi
expected_schema=$1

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
    node -e 'const ready = JSON.parse(require("node:fs").readFileSync(process.argv[1])).data; if (ready?.status !== "ready" || ready.schema_version !== process.argv[2]) process.exit(1)' "$scratch/ready.json" "$expected_schema"; then
    ready=true
    break
  fi
  sleep 1
done
if ! "$ready"; then
  printf 'HTTPS API readiness for schema %s timed out.\n' "$expected_schema" >&2
  exit 1
fi
curl --max-time 5 --cacert "$ca" -fsS "$origin/catalog" >/dev/null

email=deployment-smoke@example.test
password='synthetic rehearsal passphrase'
submit() {
  curl --max-time 10 --cacert "$ca" -fsS -H "Origin: $origin" "$@"
}
submit --data-urlencode intent=register --data-urlencode "email=$email" \
  --data-urlencode "password=$password" --data-urlencode 'display_name=Deployment Smoke' \
  "$origin/register" >/dev/null
token=$("${compose[@]}" exec -T db psql -X -v ON_ERROR_STOP=1 -U rehearsal -d rehearsal -Atqc "
  SELECT substring(body FROM 'token: ([a-f0-9]{64})')
  FROM captured_mail WHERE recipient='deployment-smoke@example.test'
  AND subject='FindoTrip verify' ORDER BY created_at DESC LIMIT 1
")
if [[ ! "$token" =~ ^[0-9a-f]{64}$ ]]; then
  printf '%s\n' 'Verification token missing from the rehearsal mailbox.' >&2
  exit 1
fi
submit --data-urlencode intent=verify --data-urlencode "token=$token" \
  "$origin/account" >/dev/null
submit --data-urlencode intent=login --data-urlencode "email=$email" \
  --data-urlencode "password=$password" --dump-header "$scratch/login-headers" \
  --cookie-jar "$scratch/cookies" "$origin/login" >/dev/null
node - "$scratch/login-headers" <<'JS'
const headers = require("node:fs").readFileSync(process.argv[2], "utf8");
for (const name of ["findotrip_session", "findotrip_csrf"]) {
  const cookie = headers.split(/\r?\n/).find((line) =>
    line.toLowerCase().startsWith("set-cookie: " + name + "="));
  if (!cookie || !/;\s*secure(?:;|$)/i.test(cookie) ||
      (name === "findotrip_session" && !/;\s*httponly(?:;|$)/i.test(cookie))) {
    console.error("Missing expected HTTPS cookie attributes for " + name);
    process.exit(1);
  }
}
JS
curl --max-time 5 --cacert "$ca" -fsS --cookie "$scratch/cookies" "$origin/api/v1/me" |
  node -e 'if (JSON.parse(require("node:fs").readFileSync(0)).data?.email !== process.argv[1]) process.exit(1)' "$email"

node check-render.mjs "$ca" "$scratch/cookies"

healthy=false
for ((attempt=0; attempt<20; attempt++)); do
  jobs=$("${compose[@]}" exec -T db psql -X -v ON_ERROR_STOP=1 -U rehearsal -d rehearsal -Atqc "
    SELECT count(*) FROM worker_job_health
    WHERE outcome='ok' AND last_finished_at > now()-interval '45 seconds'
  ")
  if [[ "$jobs" == 12 ]]; then
    healthy=true
    break
  fi
  sleep 1
done
if ! "$healthy"; then
  printf '%s\n' 'Twelve fresh worker jobs were not observed.' >&2
  exit 1
fi
worker_checkpoint=$("${compose[@]}" exec -T db psql -X -v ON_ERROR_STOP=1 -U rehearsal -d rehearsal -Atqc "SELECT clock_timestamp()::text")
"${compose[@]}" restart api worker web
recovered=false
for ((attempt=0; attempt<45; attempt++)); do
  if curl --max-time 3 --cacert "$ca" -fsS --cookie "$scratch/cookies" "$origin/api/v1/me" > "$scratch/recovered.json" &&
    node -e 'if (JSON.parse(require("node:fs").readFileSync(process.argv[1])).data?.email !== process.argv[2]) process.exit(1)' "$scratch/recovered.json" "$email"; then
    recovered=true
    break
  fi
  sleep 1
done
if ! "$recovered"; then
  printf '%s\n' 'Authenticated API did not recover after restarting the services.' >&2
  exit 1
fi
worker_recovered=false
for ((attempt=0; attempt<30; attempt++)); do
  jobs=$("${compose[@]}" exec -T db psql -X -v ON_ERROR_STOP=1 -U rehearsal -d rehearsal -v checkpoint="$worker_checkpoint" -At <<'SQL'
SELECT count(*) FROM worker_job_health
WHERE outcome='ok'
  AND last_finished_at > :'checkpoint'::timestamptz
  AND last_finished_at > clock_timestamp()-interval '45 seconds';
SQL
  )
  if [[ "$jobs" == 12 ]]; then
    worker_recovered=true
    break
  fi
  sleep 1
done
if ! "$worker_recovered"; then
  printf '%s\n' 'Twelve successful worker jobs were not observed after the restart checkpoint.' >&2
  exit 1
fi
csrf=$(node - "$scratch/cookies" <<'JS'
const jar = require("node:fs").readFileSync(process.argv[2], "utf8");
const row = jar.split(/\r?\n/).map((line) => line.split("\t"))
  .find((fields) => fields[5] === "findotrip_csrf");
if (!row || !/^[0-9a-f]{64}$/.test(row[6])) process.exit(1);
process.stdout.write(row[6]);
JS
)
invalid_csrf=0000000000000000000000000000000000000000000000000000000000000000
if [[ "$csrf" == "$invalid_csrf" ]]; then
  invalid_csrf=1111111111111111111111111111111111111111111111111111111111111111
fi
rejected=$(curl --max-time 5 --cacert "$ca" -sS -H "Origin: $origin" \
  --cookie "$scratch/cookies" --data-urlencode intent=logout \
  --data-urlencode "csrf=$invalid_csrf" --output "$scratch/rejected.html" \
  --write-out '%{http_code}' "$origin/account")
if [[ "$rejected" != 403 ]]; then
  printf '%s\n' 'Logout with an invalid CSRF token was not rejected.' >&2
  exit 1
fi
curl --max-time 5 --cacert "$ca" -fsS --cookie "$scratch/cookies" "$origin/api/v1/me" |
  node -e 'if (JSON.parse(require("node:fs").readFileSync(0)).data?.email !== process.argv[1]) process.exit(1)' "$email"
submit --cookie "$scratch/cookies" --data-urlencode intent=logout \
  --data-urlencode "csrf=$csrf" "$origin/account" >/dev/null
revoked=$(curl --max-time 5 --cacert "$ca" -sS --cookie "$scratch/cookies" \
  --output "$scratch/revoked.json" --write-out '%{http_code}' "$origin/api/v1/me")
if [[ "$revoked" != 401 ]]; then
  printf '%s\n' 'The saved session still authenticates after logout.' >&2
  exit 1
fi
printf '%s\n' 'Trusted HTTPS, API readiness, catalog, account sign-in, worker recovery, session persistence and logout revocation passed.'
