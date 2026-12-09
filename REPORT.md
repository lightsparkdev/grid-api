# Documentation accuracy round 2 report

Pull request: https://github.com/lightsparkdev/grid-api/pull/1557

## Items

1. **Fixed.** Replaced `CLABE`, `PIX`, and `UPI` with request-shaped `MXN_ACCOUNT`, `BRL_ACCOUNT`, and `INR_ACCOUNT` examples. Added each required beneficiary. The BRL example also includes required `pixKey`, `pixKeyType`, and `taxId`. No other instances of those incorrect `accountType` values remain under `mintlify/` or `.claude/skills/grid-api/`.
   - Sources: `openapi/components/schemas/external_accounts/CustomerExternalAccountCreateRequest.yaml:1-38`, `openapi/components/schemas/common/MxnAccountInfoBase.yaml:1-16`, `openapi/components/schemas/common/BrlAccountInfoBase.yaml:1-31`, `openapi/components/schemas/common/InrAccountInfoBase.yaml:1-22`, and `openapi/components/schemas/external_accounts/{Mxn,Brl,Inr}ExternalAccountCreateInfo.yaml:1-19`.

2. **Fixed.** Made all three test webhook bodies contain only `id`, `type`, and `timestamp`, with `type` set to `TEST`.
   - Sources: `openapi/components/schemas/webhooks/BaseWebhook.yaml:1-23` and `openapi/components/schemas/webhooks/TestWebhookRequest.yaml:1-8`.

3. **Fixed.** Changed the skill reference from sandbox-only to sandbox and production.
   - Source: `openapi/paths/sandbox/webhooks_test.yaml:1-6`.

4. **Fixed.** Replaced the built-in CLI claim with authenticated `curl` requests. The MCP section was not changed.
   - Sources: `.claude/skills/grid-api/SKILL.md:24-27` and `.claude/skills/grid-api/SKILL.md:106-113`.

5. **Fixed.** Aligned the quickstart with its individual customer request, changed the internal-account request to `GET /customers/internal-accounts`, removed unsupported `bankName` from the MXN account, removed an invalid JSON comment, and verified every request path and field on the page. Corrected `exchangeRate` to `0.05776487663280116` USD per MXN because `(500.00 USD - 2.50 USD) / 8,612.50 MXN` equals that rate.
   - Sources: `openapi/openapi.yaml:303-304`, `openapi/openapi.yaml:355-356`, `openapi/openapi.yaml:363-364`, `openapi/openapi.yaml:405-408`, and `openapi/openapi.yaml:449-450` for paths; `openapi/components/schemas/external_accounts/CustomerExternalAccountCreateRequest.yaml:1-38` and `openapi/components/schemas/common/MxnAccountInfoBase.yaml:1-16` for the MXN request; `openapi/components/schemas/quotes/Quote.yaml:51-83` for amounts, rate direction, and fees.

6. **Fixed.** Added a short link to the sandbox KYC suffix rules.
   - Source: `mintlify/snippets/sandbox-verification.mdx:5-21`, which is rendered by `/api-reference/sandbox-testing`.

7. **Fixed.** Documented `PATCH /config` with `webhookEndpoint` as an alternative to dashboard configuration.
   - Sources: `openapi/paths/platform/config.yaml:28-60` and `openapi/components/schemas/config/PlatformConfigUpdateRequest.yaml:1-10`.

8. **Fixed.** Updated both real-time funding notes to name MXN, BRL, COP, ARS, Lightning, and Bitcoin L1 instructions.
   - Source: `openapi/components/schemas/common/PaymentInstructions.yaml:15-31`.

No item was left alone. No spec ambiguity or required spec change was found.

## Checks

### `make lint`

Exit code: 0. Output tail:

```text
validating openapi.yaml...
openapi.yaml: validated in 1192ms
Woohoo! Your API description is valid.
You have 4 warnings.
13 problems are explicitly ignored.
bundling openapi/openapi.yaml...
Created a bundle for openapi/openapi.yaml at mintlify/openapi.yaml 639ms.
```

The warnings are pre-existing OpenAPI warnings, including two non-kebab-case sandbox card paths and two webhook examples with an unsupported `bankName` property. No warning points to a changed file.

### `mint validate`

The repository's installed Mintlify CLI did not expose `validate`, so the documented version was run with Node 22 as `mise exec node@22 -- npx -y mintlify@4.2.284 validate`.

Exit code: 0. Output tail:

```text
validating build...
success build validation passed
```

### `mint broken-links`

Run with the documented version as `mise exec node@22 -- npx -y mintlify@4.2.284 broken-links`.

Exit code: 1. Output tail:

```text
found 37 broken links in 11 files
snippets/global-accounts/managing-sessions.mdx
  client-keys#1-generate-a-client-key-pair
  authentication#the-signed-retry-pattern
  authentication#handling-a-still-processing-response
snippets/global-accounts/walkthrough.mdx
  authentication#when-the-wallet-is-created
  client-keys#1-generate-a-client-key-pair
  client-keys#encrypt-the-otp-code-email_otp-only
  client-keys#2-sign-a-payloadtosign
```

All 37 failures are pre-existing. The new `/api-reference/sandbox-testing` link is not among them. The changed `building-with-ai.mdx` file already contained the reported `/llms.txt` and `/llms-full.txt` failures; those lines were not changed.

## Review round 1

- Restored USDC, BTC, RTP, and FedNow in both real-time funding notes, and added MXN, BRL, COP, ARS, Lightning, and Bitcoin L1.
- Rounded the quickstart exchange rate to `0.05776488` in all three JSON examples. The prose also gives the approximate inverse rate of 17.31 MXN per USD.
- Confirmed that `49750 / 861250` rounds to `0.05776488` at eight decimal places.
- `mise exec node@22 -- npx -y mintlify@4.2.284 validate` exited 0 with `success build validation passed`.
