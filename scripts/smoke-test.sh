#!/usr/bin/env bash
# End-to-end check for a running deployment.
# Usage: bash scripts/smoke-test.sh [base-url]
set -euo pipefail

BASE_URL="${1:-http://localhost:8088}"
BASE_URL="${BASE_URL%/}"
API_URL="$BASE_URL/api/todos"
WAIT_SECONDS="${SMOKE_WAIT_SECONDS:-120}"

say() {
    printf '%s\n' "$*"
}

say "Smoke testing $BASE_URL"

deadline=$((SECONDS + WAIT_SECONDS))
until curl -fsS "$BASE_URL/api/health" >/dev/null 2>&1; do
    if ((SECONDS >= deadline)); then
        say "ERROR: API did not become healthy within ${WAIT_SECONDS}s."
        exit 1
    fi
    sleep 2
done
say "  ok: API health endpoint"

INDEX=$(curl -fsS "$BASE_URL/")
grep -q '<div id="root">' <<<"$INDEX"
say "  ok: frontend is served"

curl -fsS "$API_URL" >/dev/null
say "  ok: todo list is readable"

CREATED=$(curl -fsS -X POST \
    -H 'Content-Type: application/json' \
    -d '{"title":"Jenkins smoke test"}' \
    "$API_URL")
[[ "$CREATED" == *'"title":"Jenkins smoke test"'* ]]
if [[ "$CREATED" =~ \"id\":([0-9]+) ]]; then
    TODO_ID="${BASH_REMATCH[1]}"
else
    say "ERROR: could not read the created todo id from: $CREATED"
    exit 1
fi
say "  ok: created todo #$TODO_ID"

cleanup() {
    if [[ -n "${TODO_ID:-}" ]]; then
        curl -fsS -X DELETE "$API_URL/$TODO_ID" >/dev/null 2>&1 || true
    fi
}
trap cleanup EXIT

UPDATED=$(curl -fsS -X PATCH \
    -H 'Content-Type: application/json' \
    -d '{"completed":true}' \
    "$API_URL/$TODO_ID")
grep -q '"completed":true' <<<"$UPDATED"
say "  ok: toggled todo #$TODO_ID"

curl -fsS -X DELETE "$API_URL/$TODO_ID" >/dev/null
TODO_ID=""
say "  ok: deleted the test todo"

say "Smoke test passed."
