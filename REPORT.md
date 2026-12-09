# Sandbox webhook events spec report

## What I built

- Added `GET /webhook-events` with cursor pagination, webhook type and delivery status filters, newest-first ordering, and 30-day retention documentation.
- Added `GET /webhook-events/{webhookEventId}` with the parsed payload, exact UTF-8 `rawPayload`, and matching `X-Grid-Signature` value.
- Added `GET /webhook-signing-key` with the platform's PEM-encoded SubjectPublicKeyInfo public key, `ECDSA_P256_SHA256` algorithm, and signature header name.
- Added shared schemas for event delivery status, list and detail responses, and signing key metadata.
- Documented sandbox-only access and the production-platform `403` response on all three endpoints.
- Added polling and signature verification guidance to the shared webhook snippet and endpoint reference.
- Regenerated and committed `openapi.yaml` and `mintlify/openapi.yaml`.

Implementation branch: `kph/sandbox-webhook-events-spec`

Implementation commit: `ddf3eb3f0a19c87c6074faeb47e30dea2cd79408`

## Choices

- Used a free-form JSON object for `payload`. The source spec defines individual webhook schemas and a shared webhook type enum, but it does not define an aggregate webhook payload union. The task explicitly permits an object in this case.
- Kept `rawPayload` and `signature` only on the single-event response. This keeps list responses compact and matches the requested behavior.
- Reused the existing `WebhookType` enum for the list filter and event type. Reused the established sandbox `403` description and `Error403` response schema.
- Used the existing Webhooks tag because these endpoints read webhook resources even though this version permits access only in sandbox.

## Checks

### `make build`

Exit code: 0

Output tail:

```text
bundling openapi/openapi.yaml...
Created a bundle for openapi/openapi.yaml at openapi.yaml.
bundling openapi/openapi.yaml...
Created a bundle for openapi/openapi.yaml at mintlify/openapi.yaml.
```

I followed this with `git diff --exit-code -- openapi.yaml mintlify/openapi.yaml`. It exited 0, confirming that the committed generated files match a fresh build.

### `make lint`

Exit code: 0

Output tail:

```text
openapi.yaml: validated
Woohoo! Your API description is valid.
You have 4 warnings.
13 problems are explicitly ignored.
Created a bundle for openapi/openapi.yaml at mintlify/openapi.yaml.
```

The four Redocly warnings concern two existing underscore paths and two existing webhook examples. Spectral also reports the repository's existing warnings and informational notices. No new lint error was reported for these endpoints or schemas.

### `npx --yes --package=mintlify@4.2.284 mint openapi-check openapi.yaml`

Exit code: 0

Output tail:

```text
success OpenAPI definition is valid.
```

The documented global install command could not write to `/usr/lib/node_modules` in the pod, so I ran the documented Mintlify version through `npx` without modifying the repository.

### `npm run broken-links`

Exit code: 0

Output tail:

```text
found 54 broken links in 19 files
```

The command reports existing broken links outside the changed webhook snippet. The changed snippet added no links.

### `bolt-adversarial-review`

I ran the review twice before PR creation. Both attempts exited 1 because the configured reviewer failed, so no review verdict was available.

## Open points

- Draft PR creation is blocked. `bolt-pr-create` returned `403 Resource not accessible by personal access token`. `gh api repos/lightsparkdev/grid-api --jq '.permissions'` reports all repository permissions as false for the active `ls-bolt[bot]` token. No PR exists for the branch.
- Git push access works, and the implementation branch is pushed at the commit listed above.
- The broken-link validator reports 54 existing links in 19 unchanged files. I did not make drive-by changes to them.
