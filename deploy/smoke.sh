#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p scratch
tmp=$(mktemp -d "$PWD/scratch/compose-test.XXXXXXXX")
export ACCESS_DIR="$tmp/access" ACCESS_FILE="$tmp/access/users.json" GATEWAY_PORT=18787
mkdir -m 755 "$ACCESS_DIR"
stack=(docker compose -p "applykit-smoke-$$" -f compose.yaml -f compose.ai.yaml -f deploy/mock.yaml)
cleanup(){
  "${stack[@]}" down --timeout 8 --volumes
  if [[ -f "$ACCESS_FILE" ]]; then unlink "$ACCESS_FILE"; fi
  rmdir "$ACCESS_DIR" "$tmp"
}
trap cleanup EXIT
userkey=$(node api/access.mjs grant test)
docker compose build gateway
"${stack[@]}" up --pull never --wait --wait-timeout 100 -d
curl -fsS http://127.0.0.1:18787/readyz
ask(){
  printf 'Authorization: Bearer %s\n' "$userkey" | curl -sS --header @- -H 'content-type: application/json' -d '{"questions":[{"id":"q0","label":"When can you join?","type":"date","allowed":["start"]}]}' http://127.0.0.1:18787/v1/match
}
test "$(ask)" = '{"matches":["start"]}'
node api/access.mjs revoke test
test "$(ask)" = '{"error":401}'
echo "Compose gateway, private test upstream and key revocation passed"
