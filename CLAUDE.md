# CLAUDE.md

Documentation-only repo (no application code): OpenAPI spec (YAML) + Mintlify docs (MDX).
Grid is an API for global payments across fiat, stablecoins, and Bitcoin.

## This repo is public

Anyone can read everything pushed here, including branches that never merge, draft and closed PRs, PR descriptions, review comments, and earlier versions of edited comments.

Keep these out of files, commit messages, PR descriptions, and comments:

- Names of customers, prospects, or partners that the public docs do not already name
- How compliance, risk, or fraud checks work internally
- Backend implementation details, such as source file paths, class names, and database tables
- Links to internal tools, documents, or hosts
- Design docs, investigations, and plans for backend work. Put these in the private repo that owns the work.

Describe a change by what it does to the public API. If a reviewer needs internal context, link the private PR by number.

Only push code that belongs in this repo.

## Where the spec comes from

The OpenAPI source in `openapi/`, the bundled `openapi.yaml` and `mintlify/openapi.yaml`, `.openapi-publish.json` and `.stainless/` are generated from the internal backend implementation repository and published here by an automated job, so they change without a hand-written PR in this repo. The `Spec Source` check fails any other PR that touches them; make spec changes in the backend repository instead.

The docs, Mintlify pages, changelog, samples, skills and CLI are maintained here. They can lag a published spec change; bring them up to date in their own PR.

## Critical Rules

- **Do not edit `openapi/`, `openapi.yaml` or `mintlify/openapi.yaml` here** — they are published from the backend repository (see above)
- Run `make lint` before committing
- **Mintlify CLI must be version 4.2.284** — newer versions (e.g., 4.2.312) have a bug where API reference pages render blank. Install with `npm install -g mintlify@4.2.284 --force`
- **Requires Node.js v20 or v22** — Mintlify does not support Node 25+. If needed: `export PATH="/opt/homebrew/opt/node@22/bin:$PATH"`
- Use snippets from `mintlify/snippets/` instead of duplicating content across use cases
- Follow writing standards in `mintlify/CLAUDE.md` for all documentation content
- MDX files require frontmatter with `title` and `description`
- React hooks (`useState`, `useEffect`, etc.) work in MDX. If the acorn parser throws, it's usually a JS expression issue (e.g., template literals in JSX curlies), not the hook itself.

## Commands

```bash
make install        # Install dependencies
make build          # Bundle OpenAPI spec (openapi/ → openapi.yaml + mintlify/openapi.yaml)
make lint           # Lint OpenAPI + markdown + run mint openapi-check
make lint-openapi   # Lint OpenAPI only
make lint-markdown  # Lint markdown only
make mint           # Serve docs locally (cd mintlify && mint dev)
make og             # Regenerate docs OG images and each page's og:image (scripts/og-images.mjs, settings in scripts/og/config.json)
```

## File Structure

```
openapi/                    # Source OpenAPI YAML (edit here)
  openapi.yaml              #   Root spec with $ref references
  paths/                    #   Endpoint definitions by domain
  components/schemas/       #   Reusable schema definitions
  webhooks/                 #   Webhook event definitions
openapi.yaml                # Generated bundle (don't edit)
mintlify/                   # Mintlify documentation (MDX)
  docs.json                 #   Navigation and theme config
  snippets/                 #   Shared MDX snippets (use these to avoid duplication)
  styles/base.css           #   CSS overrides
.redocly.yaml               # Redocly bundler/linter config
```

## OpenAPI

Bundled and linted with Redocly (`@redocly/cli`), configured in `.redocly.yaml`. Lint rules enforce operation descriptions, operation IDs, and security definitions.

## Helper scripts (`scripts/`)

For the **USDL embedded wallet → USD bank offramp** flow, see [`scripts/README.md`](./scripts/README.md). It walks through onboarding, on-ramp, and off-ramp with copy-pasteable curl, and points at the only operations that can't be done with curl alone:

- HPKE bundle decrypt (for legacy flows that used uncompressed client keys; modern flows use compressed `clientPublicKey` where the client keeps the private key as the session signing key)
- Turnkey API stamp construction (the `Grid-Wallet-Signature` header on `POST /quotes/{id}/execute`)

Both are wrapped by [`scripts/embedded-wallet-sign.js`](./scripts/embedded-wallet-sign.js) (uses `@turnkey/crypto` + `@turnkey/api-key-stamper`). One-time setup: `cd scripts && npm install`.

**Important gotcha**: the USDL embedded wallet's Turnkey sub-org and Spark network wallet aren't fully bootstrapped when a customer is created. **Verify the auto-created `EMAIL_OTP` auth credential on the USDL account before the first quote**, so the on-ramp can use the provisioned Spark wallet. This is documented in `scripts/README.md` step 1.4.

Read `scripts/README.md` whenever the task involves Turnkey signing, offramp, or `Grid-Wallet-Signature`.

## CSS Overrides (mintlify/styles/base.css)

- Tailwind utility classes (e.g., `mb-3.5`) are hard to override even with `!important` — use negative margins on sibling elements as a workaround
- Test selectors with `border: 2px solid red !important` to confirm they match before debugging property conflicts
- Mobile nav is in `#mobile-nav`; modals/portals are in `#headlessui-portal-root`

## Troubleshooting: Blank API Reference Pages

1. Restart dev server: `pkill -f "mint.*dev" && cd mintlify && mint dev`
2. Verify CLI version is 4.2.284
3. Run `cd mintlify && mint openapi-check openapi.yaml`
