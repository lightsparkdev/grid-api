#!/bin/bash
# Usage: check-spec-source.sh < changed-files
# Fails when a PR changes the published spec and was not opened and pushed by the publish job.
# Needs PR_AUTHOR, ACTOR, HEAD_REF, HEAD_REPO and BASE_REPO.
set -euo pipefail

PUBLISHER="lightspark-copybara[bot]"
PUBLISH_BRANCH="auto/publish-grid-api-spec"
SPEC_PATHS='^(openapi/|openapi\.yaml$|mintlify/openapi\.yaml$|\.openapi-publish\.json$|\.stainless/)'

spec_files=$(grep -E "$SPEC_PATHS" || true)
if [ -z "$spec_files" ]; then
    echo "This PR does not change the published spec."
    exit 0
fi

if [ "$PR_AUTHOR" = "$PUBLISHER" ] && [ "$ACTOR" = "$PUBLISHER" ] \
    && [ "$HEAD_REF" = "$PUBLISH_BRANCH" ] && [ "$HEAD_REPO" = "$BASE_REPO" ]; then
    echo "This PR comes from the spec publish job."
    exit 0
fi

echo "::error::The OpenAPI spec is generated from the internal backend implementation repository and published here automatically. Edits made here would be overwritten, so this PR cannot change these files:"
echo "$spec_files" | sed 's/^/  /'
echo "Open an issue describing the API change instead, or remove these files from the PR."
exit 1
