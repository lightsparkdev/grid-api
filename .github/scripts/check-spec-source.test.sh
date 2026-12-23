#!/bin/bash
# Runs check-spec-source.sh against each case and fails on the first unexpected result.
set -uo pipefail

CHECK="$(dirname "$0")/check-spec-source.sh"
failures=0

run_case() {
    local name=$1 expected=$2 files=$3 author=$4 actor=$5 ref=$6 head_repo=$7
    printf '%s\n' "$files" | PR_AUTHOR=$author ACTOR=$actor HEAD_REF=$ref \
        HEAD_REPO=$head_repo BASE_REPO=lightsparkdev/grid-api "$CHECK" >/dev/null
    local got=$?
    if [ "$got" -ne "$expected" ]; then
        echo "FAIL: $name (exit $got, want $expected)"
        failures=$((failures + 1))
    else
        echo "ok: $name"
    fi
}

BOT="lightspark-copybara[bot]"
BRANCH="auto/publish-grid-api-spec"
REPO="lightsparkdev/grid-api"

run_case "docs-only PR from a person passes" 0 "mintlify/guide.mdx" alice alice feature "$REPO"
run_case "empty diff passes" 0 "" alice alice feature "$REPO"
run_case "publish PR passes" 0 $'openapi/openapi.yaml\nopenapi.yaml\n.openapi-publish.json' "$BOT" "$BOT" "$BRANCH" "$REPO"
run_case "person editing openapi/ fails" 1 "openapi/components/schemas/Foo.yaml" alice alice feature "$REPO"
run_case "person editing the bundle fails" 1 "openapi.yaml" alice alice feature "$REPO"
run_case "person editing the docs bundle fails" 1 "mintlify/openapi.yaml" alice alice feature "$REPO"
run_case "person editing .stainless fails" 1 ".stainless/stainless.yml" alice alice feature "$REPO"
run_case "person editing the publish manifest fails" 1 ".openapi-publish.json" alice alice feature "$REPO"
run_case "mixed docs and spec fails" 1 $'mintlify/guide.mdx\nopenapi/paths/x.yaml' alice alice feature "$REPO"
run_case "person pushing to the publish PR fails" 1 "openapi/openapi.yaml" "$BOT" alice "$BRANCH" "$REPO"
run_case "person opening a PR from the publish branch fails" 1 "openapi/openapi.yaml" alice alice "$BRANCH" "$REPO"
run_case "bot PR from another branch fails" 1 "openapi/openapi.yaml" "$BOT" "$BOT" feature "$REPO"
run_case "fork named like the publish branch fails" 1 "openapi/openapi.yaml" "$BOT" "$BOT" "$BRANCH" someone/grid-api
run_case "similar path outside the spec passes" 0 "docs/openapi.yaml.md" alice alice feature "$REPO"

[ "$failures" -eq 0 ] || exit 1
