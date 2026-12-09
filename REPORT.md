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

## Review round 1

### Changes

- Replaced `GRID_API_TOKEN_ID` and `GRID_API_CLIENT_SECRET` in the three new curl examples with the established `GRID_CLIENT_ID` and `GRID_CLIENT_SECRET` names.
- Removed `data` from every TEST webhook example in the changed schemas and shared webhook snippet.
- Generated a throwaway P-256 key pair outside the repository and signed the exact UTF-8 body with ECDSA-SHA256. Updated the public key and DER signature consistently in `WebhookSigningKey.yaml`, `WebhookEventDetail.yaml`, and the offline test vector.
- Renamed the offline test vector heading to sentence case and reduced its introduction to one sentence.
- Confirmed that no private key or other generated key file appeared in the repository worktree.

Implementation commit: `5a17fca6`

### Signature verification

Command:

```bash
printf '%s' '{"id":"Webhook:019542f5-b3e7-1d02-0000-000000000007","type":"TEST","timestamp":"2025-08-15T14:32:00Z"}' \
  | openssl dgst -sha256 \
      -verify <(printf '%s\n' \
        '-----BEGIN PUBLIC KEY-----' \
        'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEurB3rCyJtAZKD1aiXOfNZkcA/LWb' \
        'OwanoNOyZSns45gHek7gEOk/02IN2kc3b5MHOfRmKbCRkKAwCP0caWPUzQ==' \
        '-----END PUBLIC KEY-----') \
      -signature <(printf '%s' 'MEUCID61XFWZtS9TkLZC6VYJiozdbIVub2fjyElNejEZtBrnAiEAu7E+mTzNOOxTIR1VoFEFNAxXFfCVJwMrw87VAk0sZqw=' \
        | openssl base64 -d -A)
```

Output:

```text
Verified OK
```

### Checks

`make build` exited 0 and regenerated both bundled specifications.

Output tail:

```text
Created a bundle for openapi/openapi.yaml at openapi.yaml.
Created a bundle for openapi/openapi.yaml at mintlify/openapi.yaml.
```

`make lint` exited 0. Redocly validated the API description with the same four existing warnings, and Spectral completed without errors.

Output tail:

```text
Woohoo! Your API description is valid.
You have 4 warnings.
13 problems are explicitly ignored.
Created a bundle for openapi/openapi.yaml at mintlify/openapi.yaml.
```

`bolt-adversarial-review` was attempted before push. The configured reviewer exited 1 without producing a verdict.

### Open points

- None for this review round.

## Review round 2

### Changes

- Made `totalCount` optional in `WebhookEventListResponse`, matching the token and transaction list envelopes.
- Changed `algorithm` and `signatureHeader` from one-member enums to plain strings with examples and descriptions that name their current values.
- Clarified that `signature` is generated on read from `rawPayload` with the platform's current webhook signing key. Documented that it is a verification test fixture, not delivery proof, and that handlers must still deduplicate by event ID.
- Clarified the relationship between the parsed `payload` and signed `rawPayload` fields.
- Scoped all three endpoints to the platform that owns the API token, documented the `VIEW` permission and sandbox-only availability, and documented cross-platform event IDs as not found.
- Added the webhook event ID path example and aligned pagination and 404 wording with sibling endpoints.
- Updated the webhook docs to use Grid public key terminology, note that each platform has its own key, and require URL encoding for the event ID.
- Kept the endpoint paths, Webhooks tag, TEST body, public key, and signature fixture unchanged.

Implementation commit: `60236b3a`

### Signature verification

I re-ran the same OpenSSL verification command recorded in review round 1 against the unchanged exact body, public key, and DER signature.

Output:

```text
Verified OK
```

### Checks

`make build` exited 0 and regenerated both bundled specifications.

Output tail:

```text
Created a bundle for openapi/openapi.yaml at openapi.yaml.
Created a bundle for openapi/openapi.yaml at mintlify/openapi.yaml.
```

`make lint` exited 0. Redocly validated the API description with the same four existing warnings, and Spectral completed without errors.

Output tail:

```text
Woohoo! Your API description is valid.
You have 4 warnings.
13 problems are explicitly ignored.
Created a bundle for openapi/openapi.yaml at mintlify/openapi.yaml.
```

`bolt-adversarial-review` was attempted before push. The configured reviewer exited 1 without producing a verdict.

### Open points

- None for this review round.
