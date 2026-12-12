#!/usr/bin/env bash
# Usage: scripts/grid-curl.sh METHOD PATH [JSON_BODY]
#   scripts/grid-curl.sh GET /config
#   scripts/grid-curl.sh POST /quotes '{"source": {...}, ...}'
#
# Credentials stay inside this script so they never appear on the command line.
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "usage: $0 METHOD PATH [JSON_BODY]" >&2
  exit 2
fi

method=$1
path=$2
body=${3:-}
creds=${GRID_CREDENTIALS:-$HOME/.grid-credentials}

client_id=$(jq -r '.clientId // .apiTokenId' "$creds")
client_secret=$(jq -r '.clientSecret // .apiClientSecret' "$creds")
base_url=$(jq -r '.baseUrl // "https://api.lightspark.com/grid/2025-10-13"' "$creds")

args=(-sS -X "$method" -u "$client_id:$client_secret" -w '\n')
if [[ -n $body ]]; then
  args+=(-H "Content-Type: application/json" -d "$body")
fi

curl "${args[@]}" "$base_url$path"
