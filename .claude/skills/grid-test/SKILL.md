---
name: grid-test
description: >
  This skill should be used when the user asks to "test Grid", "run USDC tests", "run USDT tests",
  "test deposits", "test withdrawals", "test Solana flows", "test Base flows", "test Polygon flows",
  "test Ethereum flows", "test ETH L1", "test Tron flows", "test USDT on Tron", "test USDT on Ethereum",
  "test USDT on eth", "test USDT on eth L1", "test USDC on Ethereum", "test Plasma flows",
  "test USDT on Plasma", "test plasma", "test Arbitrum flows", "test arbitrum", "test USDC on Arbitrum",
  "test USDT on Arbitrum", "test arb", "test Optimism flows", "test optimism", "test USDC on Optimism",
  "test OP", "test Avalanche flows", "test avalanche", "test USDC on Avalanche", "test avax",
  "test Tempo flows", "test tempo", "test USDC on Tempo", "test OUSD", "test OUSD on Tempo", "run OUSD tests", "run e2e tests",
  "test sandbox", "test USDC to USD", "test USDT to USD", "test USDC to MXN", "test USDT to MXN",
  "run all Grid tests", "test transfer out", "test realtime funding", "test quote flows",
  "test deposits and withdrawals", "run sandbox tests", "test USDC sandbox", "test USDT sandbox",
  "test Grid API", "run e2e USDC test", "run e2e USDT test", "test USDC on [chain]",
  "test USDT on [chain]", or wants to verify Grid's stablecoin deposit/withdrawal/quote pipeline
  (USDC on Solana/Base/Polygon/Ethereum/Arbitrum/Optimism/Avalanche/Tempo, USDT on Ethereum/Arbitrum/Plasma/Tron,
  OUSD on Tempo).
  Even if the user mentions just one chain, one asset, one test, or one corridor, this skill applies.
  This replaces both grid-solana-usdc-sandbox and grid-base-usdc-test.
allowed-tools:
  - Bash
  - Read
  - Grep
  - Glob
  - WebFetch
---

# Grid API Test Suite

End-to-end tests for stablecoin flows: USDC on Solana, Base, Polygon, Ethereum L1, Arbitrum, Optimism, Avalanche C-Chain, and Tempo, USDT on Ethereum L1, Arbitrum, Plasma, and Tron, and OUSD on Tempo. Covers deposits, withdrawals, and cross-currency quotes using real testnet (or mainnet) funds.

A **target** is a chain paired with a stablecoin — `ethereum-usdc` and `ethereum-usdt` are separate targets that share a chain, helper script, private key, and wallet address. The tests themselves are asset-agnostic, parameterized over the target's `STABLE_ASSET` / `STABLE_CURRENCY`.

## Step 1: Parse the User's Prompt

Determine what to run from the user's request:

**Targets** (default: all available — see step 4 for which have keys):
- `solana-usdc`, `base-usdc`, `polygon-usdc`, `ethereum-usdc`, `ethereum-usdt`, `arbitrum-usdc`, `arbitrum-usdt`, `optimism-usdc`, `avalanche-usdc`, `tempo-usdc`, `tempo-ousd`, `plasma-usdt`, `tron-usdt`, or `all`
- A bare chain name selects every target on that chain: "test ethereum" → `ethereum-usdc` + `ethereum-usdt`; "test arbitrum" / "test arb" → `arbitrum-usdc` + `arbitrum-usdt`; "test optimism" / "test OP" → `optimism-usdc`; "test avalanche" / "test avax" → `avalanche-usdc`; "test tempo" → `tempo-usdc` + `tempo-ousd`; "test plasma" → `plasma-usdt`
- A bare asset name selects every target for that asset: "run USDT tests" → `ethereum-usdt` + `arbitrum-usdt` + `plasma-usdt` + `tron-usdt`; "run OUSD tests" → `tempo-ousd`
- Chain + asset selects one: "test USDT on eth" → `ethereum-usdt`
- Multiple targets: "test solana and base", "test USDT on plasma and tron"

**Tests** (default: all):
- By number: "run test 4 on solana"
- By name: "test deposits on base", "test USDC to MXN", "test transfer out"
- By category: "test all quote flows", "test RT funded flows", "test account-funded flows"

**Test name → number mapping:**

| # | Short Name | Keywords |
|---|-----------|----------|
| 1 | account-creation | customer, account, setup |
| 2 | deposit | deposit, fund, send USDC to Grid |
| 3 | transfer-out | withdraw, transfer out, send to wallet |
| 4 | usdc-to-usd-internal-rt | USDC→USD internal, RT funded internal |
| 5 | usdc-to-usd-bank-rt | USDC→USD bank, RT funded ACH, external bank |
| 6 | usdc-to-mxn-rt | USDC→MXN RT, SPEI, CLABE, Mexico RT |
| 7 | usd-to-usdc | USD→USDC, buy USDC, account funded wallet |
| 8 | usdc-to-usd-internal-acct | USDC→USD account funded, convert USDC balance |
| 9 | usdc-to-mxn-acct | USDC→MXN account funded, SPEI account funded |
| 10 | usdc-to-uma-rt | USDC→UMA RT, UMA realtime, send to UMA |
| 11 | usd-to-uma-acct | USD→UMA account funded, UMA payout |

**Category shortcuts:**
- "quote flows" or "quotes" → tests 4-11
- "RT funded" or "realtime" → tests 4-6, 10
- "account funded" → tests 7-9, 11
- "transfers" → tests 2-3
- "UMA" → tests 10-11

## Step 2: Load Credentials

```bash
export GRID_API_TOKEN_ID=$(jq -r .apiTokenId ~/.grid-credentials)
export GRID_API_CLIENT_SECRET=$(jq -r .apiClientSecret ~/.grid-credentials)
export GRID_BASE_URL=$(jq -r '.baseUrl // "https://api.lightspark.com/grid/2025-10-13"' ~/.grid-credentials)
```

## Step 3: Detect Environment

### Sandbox vs non-sandbox

```bash
curl -s -u "$GRID_API_TOKEN_ID:$GRID_API_CLIENT_SECRET" \
  -X POST -H "Content-Type: application/json" \
  -d '{"amount": 1}' \
  "$GRID_BASE_URL/sandbox/internal-accounts/dummy/fund"
```

- Response contains `"not a sandbox platform"` → `IS_SANDBOX=false`
- Response contains `"not found"` or other non-platform error → `IS_SANDBOX=true`

Use `amount: 1` (not 0) — a zero amount returns a validation error on both sandbox and non-sandbox, masking the real detection.

Report the detected mode to the user.

### Testnet vs mainnet

Check `GRID_BASE_URL` and credential keys to determine network:
- If `IS_SANDBOX=true` or URL contains dev/staging → testnet networks
- If production URL + `IS_SANDBOX=false` → mainnet networks

## Step 4: Set Up Each Selected Target

For each target the user wants to test, set the target-specific variables and verify prerequisites.

### Target Configuration Lookup

**Network-independent variables:**

| Target | `WALLET_TYPE` | `STABLE_ASSET` | `STABLE_CURRENCY` | `HELPER_SCRIPT` | `GAS_CMD` | `GAS_TOKEN` | `GAS_MIN` | `TRANSFER_OUT_AMT` | `PIP_DEPS` |
|---|---|---|---|---|---|---|---|---|---|
| `solana-usdc` | `SOLANA_WALLET` | `usdc` | `USDC` | `scripts/solana_helper.py` | `sol-balance` | SOL | 0.1 | 100000 | `solders solana base58` |
| `base-usdc` | `BASE_WALLET` | `usdc` | `USDC` | `scripts/base_helper.py` | `eth-balance` | ETH | 0.001 | 200000 | `web3` |
| `polygon-usdc` | `POLYGON_WALLET` | `usdc` | `USDC` | `scripts/polygon_helper.py` | `pol-balance` | POL | 0.1 | 200000 | `web3` |
| `ethereum-usdc` | `ETHEREUM_WALLET` | `usdc` | `USDC` | `scripts/ethereum_helper.py` | `eth-balance` | ETH | 0.01 | 200000 | `web3` |
| `ethereum-usdt` | `ETHEREUM_WALLET` | `usdt` | `USDT` | `scripts/ethereum_helper.py` | `eth-balance` | ETH | 0.01 | 200000 | `web3` |
| `arbitrum-usdc` | `ARBITRUM_WALLET` | `usdc` | `USDC` | `scripts/arbitrum_helper.py` | `eth-balance` | ETH | 0.001 | 200000 | `web3` |
| `arbitrum-usdt` | `ARBITRUM_WALLET` | `usdt` | `USDT` | `scripts/arbitrum_helper.py` | `eth-balance` | ETH | 0.001 | 200000 | `web3` |
| `optimism-usdc` | `OPTIMISM_WALLET` | `usdc` | `USDC` | `scripts/optimism_helper.py` | `eth-balance` | ETH | 0.001 | 200000 | `web3` |
| `avalanche-usdc` | `AVALANCHE_WALLET` | `usdc` | `USDC` | `scripts/avalanche_helper.py` | `avax-balance` | AVAX | 0.05 | 200000 | `web3` |
| `tempo-usdc` | `TEMPO_WALLET` | `usdc` | `USDC` | `scripts/tempo_helper.py` | `fee-balance --asset usdc` | pathUSD (testnet) / USDC.e (mainnet) | 0.01 | 200000 | `web3` |
| `tempo-ousd` | `TEMPO_WALLET` | `ousd` | `OUSD` | `scripts/tempo_helper.py` | `fee-balance --asset ousd` | OUSD | 0.01 | 200000 | `web3` |
| `plasma-usdt` | `PLASMA_WALLET` | `usdt` | `USDT` | `scripts/plasma_helper.py` | `xpl-balance` | XPL | 0.01 | 200000 | `web3` |
| `tron-usdt` | `TRON_WALLET` | `usdt` | `USDT` | `scripts/tron_helper.py` | `trx-balance` | TRX | 50 | 200000 | `tronpy` |

**Network-dependent variables** (pick the column pair matching the mode detected in Step 3):

| Target | `CRYPTO_NETWORK` (testnet) | `CRYPTO_NETWORK` (mainnet) | `CRED_KEY` (testnet) | `CRED_KEY` (mainnet) |
|---|---|---|---|---|
| `solana-usdc` | `SOLANA_DEVNET` | `SOLANA_MAINNET` | `solanaDevnetPrivateKey` | `solanaMainnetPrivateKey` |
| `base-usdc` | `BASE_TESTNET` | `BASE_MAINNET` | `baseTestnetPrivateKey` | `baseMainnetPrivateKey` |
| `polygon-usdc` | `POLYGON_TESTNET` | `POLYGON_MAINNET` | `polygonTestnetPrivateKey` | `polygonMainnetPrivateKey` |
| `ethereum-usdc` | `ETHEREUM_TESTNET` | `ETHEREUM_MAINNET` | `ethereumTestnetPrivateKey` | `ethereumMainnetPrivateKey` |
| `ethereum-usdt` | `ETHEREUM_TESTNET` | `ETHEREUM_MAINNET` | `ethereumTestnetPrivateKey` | `ethereumMainnetPrivateKey` |
| `arbitrum-usdc` | `ARBITRUM_TESTNET` | `ARBITRUM_MAINNET` | `arbitrumTestnetPrivateKey` | `arbitrumMainnetPrivateKey` |
| `arbitrum-usdt` | `ARBITRUM_TESTNET` | `ARBITRUM_MAINNET` | `arbitrumTestnetPrivateKey` | `arbitrumMainnetPrivateKey` |
| `optimism-usdc` | `OPTIMISM_TESTNET` | `OPTIMISM_MAINNET` | `optimismTestnetPrivateKey` | `optimismMainnetPrivateKey` |
| `avalanche-usdc` | `AVALANCHE_TESTNET` | `AVALANCHE_MAINNET` | `avalancheTestnetPrivateKey` | `avalancheMainnetPrivateKey` |
| `tempo-usdc` | `TEMPO_TESTNET` | `TEMPO_MAINNET` | `tempoTestnetPrivateKey` | `tempoMainnetPrivateKey` |
| `tempo-ousd` | `TEMPO_TESTNET` | `TEMPO_MAINNET` | `tempoTestnetPrivateKey` | `tempoMainnetPrivateKey` |
| `plasma-usdt` | `PLASMA` | `PLASMA` | `plasmaTestnetPrivateKey` | `plasmaMainnetPrivateKey` |
| `tron-usdt` | `TRON_TESTNET` | `TRON_MAINNET` | `tronTestnetPrivateKey` | `tronMainnetPrivateKey` |

`STABLE_ASSET` is the lowercase asset name used in helper subcommands (`$STABLE_ASSET-balance`, `send-$STABLE_ASSET`). `STABLE_CURRENCY` is the uppercase Grid currency code used in API request bodies. Each helper script resolves the right token contract from its own subcommand name, so `ethereum-usdc` and `ethereum-usdt` (likewise `tempo-usdc` and `tempo-ousd`) differ only in `STABLE_ASSET` / `STABLE_CURRENCY`.

**On the `_TESTNET` / `_MAINNET` suffixes:** the spec's `CryptoNetwork` enum contains only bare names (`ETHEREUM`, `SOLANA`, `PLASMA`, …) and says the platform's environment decides testnet vs mainnet. The suffixed values above are accepted as aliases — `ETHEREUM` and `ETHEREUM_TESTNET` resolve to the same network — so they are kept for continuity with earlier runs. `plasma-usdt` uses the bare `PLASMA` in both columns because no suffixed variant has been confirmed to work.

**`plasma-usdt` readiness (as of 2026-08-03):** the backend implementation is complete on `webdev` `main` (commit `68b5932440`, 2026-07-31, "Enable USDT on Plasma customer-facing"), but production had not picked it up yet. Against a pre-Plasma build, external-account creation fails with `MISSING_MANDATORY_USER_INFO: Beneficiary information is required for fiat accounts` — `PlasmaWalletExternalAccountInfo` is absent from that build's `CryptoExternalAccountInfo` union, so the request is classified as fiat.

Plasma is additionally gated behind `GK.USDT_PLASMA_ENABLED`, per platform. Use the error to tell the three states apart:

| Response | Meaning |
|---|---|
| `MISSING_MANDATORY_USER_INFO: Beneficiary information is required for fiat accounts` | Deployed build predates Plasma support |
| `INVALID_INPUT: USDT on Plasma is not enabled for this platform.` (external-account create) or `INVALID_INPUT: USDT on Plasma is not enabled.` (quotes) | Build is current; gatekeeper is off for this platform |
| `201` with an account id | Ready — run the target |

Note that Plasma carries USDT only; a USDC Plasma account is rejected by design. Probe before running:

```bash
curl -s -u "$GRID_API_TOKEN_ID:$GRID_API_CLIENT_SECRET" \
  -X POST -H "Content-Type: application/json" \
  -d "{\"customerId\":\"$CUSTOMER_ID\",\"currency\":\"USDT\",\"cryptoNetwork\":\"PLASMA\",\"accountInfo\":{\"accountType\":\"PLASMA_WALLET\",\"address\":\"$WALLET_ADDRESS\"}}" \
  "$GRID_BASE_URL/customers/external-accounts"
```

Skip the target on either error, reporting which of the two states above it matched. Everything else about the target is wired and runs unchanged once the deploy lands and the gatekeeper is on.

**`arbitrum-usdc` / `arbitrum-usdt` readiness (as of 2026-09-12):** backend support merged to `webdev` `main` on 2026-09-12 (commit `064092bb54`, #34525, "Add Arbitrum (USDC + USDT) as a Fireblocks settlement network"). Every customer-facing path is gated per platform by `GK.USDC_USDT_ARBITRUM_ENABLED`. Probe the same way as Plasma, once per asset:

| Response | Meaning |
|---|---|
| `MISSING_MANDATORY_USER_INFO: Beneficiary information is required for fiat accounts` | Deployed build predates Arbitrum support |
| `INVALID_INPUT: USDC/USDT on Arbitrum is not enabled for this platform.` (external-account create) or `INVALID_INPUT: USDC/USDT on Arbitrum is not enabled.` (quotes) | Build is current; gatekeeper is off for this platform |
| `201` with an account id | Ready — run the target |

```bash
curl -s -u "$GRID_API_TOKEN_ID:$GRID_API_CLIENT_SECRET" \
  -X POST -H "Content-Type: application/json" \
  -d "{\"customerId\":\"$CUSTOMER_ID\",\"currency\":\"$STABLE_CURRENCY\",\"cryptoNetwork\":\"$CRYPTO_NETWORK\",\"accountInfo\":{\"accountType\":\"ARBITRUM_WALLET\",\"address\":\"$WALLET_ADDRESS\"}}" \
  "$GRID_BASE_URL/customers/external-accounts"
```

The gatekeeper covers both assets, so one failed probe skips both Arbitrum targets.

**`optimism-usdc` / `avalanche-usdc` readiness (as of 2026-11-11):** both chains carry USDC only, and each is gated per platform by its own gatekeeper. They shipped separately, so probe each one.

| | Avalanche C-Chain | Optimism |
|---|---|---|
| Backend | Merged to `webdev` `main`: #40980 (`926cee2164b`) | **Not merged** as of 2026-11-11: #40982 |
| Sandbox deposit monitoring (Alchemy) | Merged: #40987 (`5744b609e98`) | **Not merged**: #40986 |
| Gatekeeper | `GK.USDC_AVALANCHE_ENABLED` | `GK.USDC_OPTIMISM_ENABLED` |

Probe each target before running it:

| Response | Meaning |
|---|---|
| `MISSING_MANDATORY_USER_INFO: Beneficiary information is required for fiat accounts` | Deployed build predates the grid-api client regen that added these wallet types (#40979) |
| `INVALID_INPUT: Unsupported wallet type AvalancheWalletExternalAccountInfo` (or `Optimism…`) | Build has the regen but not that chain's backend PR |
| `INVALID_INPUT: USDC on Avalanche is not enabled for this platform.` (or `Optimism`) on external-account create, or `INVALID_INPUT: USDC on Avalanche is not enabled.` on quotes | Build is current; gatekeeper is off for this platform |
| `201` with an account id | Ready — run the target |

```bash
curl -s -u "$GRID_API_TOKEN_ID:$GRID_API_CLIENT_SECRET" \
  -X POST -H "Content-Type: application/json" \
  -d "{\"customerId\":\"$CUSTOMER_ID\",\"currency\":\"USDC\",\"cryptoNetwork\":\"$CRYPTO_NETWORK\",\"accountInfo\":{\"accountType\":\"$WALLET_TYPE\",\"address\":\"$WALLET_ADDRESS\"}}" \
  "$GRID_BASE_URL/customers/external-accounts"
```

On a sandbox platform, a `201` here does not prove deposits work. The sandbox credits USDC deposits from that chain's Alchemy webhook, so until the sandbox PR deploys, Test 2 and the realtime-funded tests (4-6, 10) time out waiting for a deposit that Grid never sees. If the probe passes but Test 2 times out on a confirmed send, check the sandbox PR's deploy status before you debug anything else.

**`tempo-usdc` / `tempo-ousd` readiness (as of 2026-12-01):** backend support merged to `webdev` `main` on 2026-11-25: USDC in #42127 (`5384cac077a`), which also added the sandbox Alchemy webhook, and OUSD in #42155 (`a90d8a431d3`). Two gatekeepers apply. `GK.TEMPO_ENABLED` turns on Tempo for a platform, and OUSD also needs `GK.OUSD_TEMPO_ENABLED`. So `tempo-usdc` can pass while `tempo-ousd` is still gated off. Probe each target:

| Response | Meaning |
|---|---|
| `MISSING_MANDATORY_USER_INFO: Beneficiary information is required for fiat accounts` | Deployed build predates the grid-api client regen that added `TEMPO_WALLET` (#42126) |
| `INVALID_INPUT: Unsupported wallet type TempoWalletExternalAccountInfo` | Build has the regen but not the Tempo backend PR |
| `INVALID_INPUT: USDC on Tempo is not enabled for this platform.` (or `OUSD`) on external-account create, or `INVALID_INPUT: USDC on Tempo is not enabled.` on quotes | Build is current; a gatekeeper is off for this platform |
| `201` with an account id | Ready — run the target |

```bash
curl -s -u "$GRID_API_TOKEN_ID:$GRID_API_CLIENT_SECRET" \
  -X POST -H "Content-Type: application/json" \
  -d "{\"customerId\":\"$CUSTOMER_ID\",\"currency\":\"$STABLE_CURRENCY\",\"cryptoNetwork\":\"$CRYPTO_NETWORK\",\"accountInfo\":{\"accountType\":\"TEMPO_WALLET\",\"address\":\"$WALLET_ADDRESS\"}}" \
  "$GRID_BASE_URL/customers/external-accounts"
```

On a non-sandbox platform, Grid sponsors every Tempo transfer from its Fireblocks gas-station vault. Until `FIREBLOCKS_GAS_STATION_VAULT_ID` is set for that environment, paycore provisions no Tempo deposit address and refuses Tempo quotes and withdrawals, even with both gates on. If the probe passes but Test 1 finds no `TEMPO_WALLET` funding instruction, check that config first.

**Tempo has no native gas token.** Fees are paid in a USD-denominated TIP-20 stablecoin, and `eth_getBalance` returns a `4242…` placeholder. Never use it for the gas check. The helper sends plain EIP-1559 transfers, and the chain picks the fee token. `fee-balance --asset` reports the token it will charge and that token's balance:

| Target | Testnet fee token | Mainnet fee token |
|---|---|---|
| `tempo-usdc` | pathUSD. Moderato's USDC.e reports currency `USDC`, not `USD`, so it can't pay its own fees. | USDC.e |
| `tempo-ousd` | OUSD | OUSD |

A preference set on Tempo's FeeManager (`0xfeec…0000`) overrides both columns, and `fee-balance` reports it when one is set. Measured cost on Moderato is ~$0.0003 for a first transfer to a new address (~530k gas, because it creates the recipient's balance slot) and ~$0.00002 after that. `GAS_MIN` of 0.01 covers a full run many times over.

### Per-target prerequisites

For each selected target, run these checks. Skip a target (with a warning) if its private key is missing.

1. **Verify private key exists:**
   ```bash
   jq -r ".$CRED_KEY // empty" ~/.grid-credentials
   ```
   If empty, warn the user and skip this target. Targets sharing a chain share a key — a missing `ethereumTestnetPrivateKey` skips both `ethereum-usdc` and `ethereum-usdt`, and a missing `arbitrumTestnetPrivateKey` or `tempoTestnetPrivateKey` skips both targets on that chain.

2. **Install dependencies:**
   ```bash
   pip3 install $PIP_DEPS 2>&1 | tail -5
   ```

3. **Define helper function** (pass `--mainnet` if running on mainnet):
   ```bash
   # Testnet:
   chain_helper() { python3 /absolute/path/to/.claude/skills/grid-test/$HELPER_SCRIPT "$@"; }
   # Mainnet:
   chain_helper() { python3 /absolute/path/to/.claude/skills/grid-test/$HELPER_SCRIPT --mainnet "$@"; }
   ```

   Use a shell function (not a variable) so that arguments are word-split correctly. Then call as `chain_helper send-$STABLE_ASSET --to ...`. All helper scripts accept `--mainnet` to switch RPC endpoints, chain IDs, token contract addresses, and credential keys automatically.

4. **Check gas balance:**
   ```bash
   chain_helper $GAS_CMD
   ```
   **Do not estimate gas cost from `eth_gasPrice` on Plasma.** The RPC quotes a base fee far below
   what transactions actually pay — an observed mainnet USDT transfer was quoted 0.008 gwei but
   settled at an `effectiveGasPrice` of 1.0 gwei, 125x higher. Estimating from the quote overstates
   the remaining runway by the same factor and can lead you to call a nearly-empty wallet "ample".
   Measure from a receipt's `gasUsed * effectiveGasPrice` instead. Observed mainnet cost per USDT
   transfer: **~0.000061 XPL** (60912 gas @ 1.0 gwei), so `GAS_MIN` of 0.01 XPL is ~164 transfers —
   deliberately conservative, since a full 11-test run makes several on-chain sends.

   If below `GAS_MIN`, warn the user with instructions for obtaining testnet gas:
   - Solana: `chain_helper airdrop-sol --amount 1000000000`
   - Base: https://www.alchemy.com/faucets/base-sepolia
   - Polygon: https://faucet.polygon.technology/
   - Ethereum: https://www.alchemy.com/faucets/ethereum-sepolia
   - Arbitrum: https://www.alchemy.com/faucets/arbitrum-sepolia (Arbitrum Sepolia ETH)
   - Optimism: https://www.alchemy.com/faucets/optimism-sepolia (OP Sepolia ETH)
   - Avalanche: https://core.app/tools/testnet-faucet/ (Fuji AVAX — select C-Chain)
   - Tempo: `chain_helper faucet` (mints pathUSD and OUSD, among others, through Moderato's `tempo_fundAddress` RPC)
   - Plasma: https://faucet.plasma.to/ (Plasma testnet XPL faucet)
   - Tron: https://shasta.tronex.io/ (Shasta testnet TRX faucet)

5. **Check stablecoin balance:**
   ```bash
   chain_helper $STABLE_ASSET-balance
   ```
   If `amount` < 1.0, warn the user. Testnet stablecoin sources:
   - `solana-usdc`: Solana devnet USDC faucet
   - `base-usdc`: https://faucet.circle.com/ (select Base Sepolia)
   - `polygon-usdc`: https://faucet.circle.com/ (select Polygon Amoy)
   - `ethereum-usdc`: https://faucet.circle.com/ (select Ethereum Sepolia)
   - `ethereum-usdt`: no public faucet. Acquire Sepolia USDT (ERC-20 contract `0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0`, 6 decimals) by transferring from an existing test wallet or swapping on a Sepolia DEX.
   - `arbitrum-usdc`: https://faucet.circle.com/ (select Arbitrum Sepolia)
   - `arbitrum-usdt`: no public faucet. Acquire Arbitrum Sepolia USDT (ERC-20 contract `0xc6d73dc581a37fece4fa24f6e0dfb2fea406d534`, 6 decimals) by transferring from an existing test wallet.
   - `optimism-usdc`: https://faucet.circle.com/ (select OP Sepolia)
   - `avalanche-usdc`: https://faucet.circle.com/ (select Avalanche Fuji)
   - `tempo-usdc`: no public faucet. Tempo's USDC is Stargate-bridged USDC.e, so Circle's faucet doesn't apply and `chain_helper faucet` doesn't mint it. Acquire Moderato USDC.e (TIP-20 contract `0x20c0000000000000000000009e8d7eb59b783726`, 6 decimals) by transferring from an existing test wallet.
   - `tempo-ousd`: `chain_helper faucet` mints 1,000,000 OUSD per call
   - `plasma-usdt`: https://faucet.plasma.to/ (Plasma testnet faucet — dispenses XPL; for testnet USDT0, contract `0x502012b361AebCE43b26Ec812B74D9a51dB4D412`, transfer from an existing test wallet if the faucet does not dispense it)
   - `tron-usdt`: https://shasta.tronex.io/ (Shasta testnet faucet — request TRX, then swap or fund via the TRC-20 USDT contract `TG3XXyExBkPp9nzdajDZsozEu4BkaSJozs`)

6. **Get wallet address:**
   ```bash
   chain_helper wallet-address
   ```
   Save as `WALLET_ADDRESS` for this target. Targets sharing a chain also share a wallet address.

## Step 5: Run Tests

Read `references/test-catalog.md` for detailed test steps. Each test is parameterized by target variables set in Step 4. Run tests sequentially within each target (later tests depend on state from earlier ones).

**Dependency note:** If the user requests a specific test (e.g., test 4), also run its dependencies:
- Tests 2-11 depend on Test 1 (customer + account creation)
- Tests 3, 8, 9 depend on Test 2 (needs the target's stablecoin in the internal account)
- Tests 7, 11 need USD balance — either sandbox fund endpoint or a prior stablecoin→USD conversion (Test 4 or 8)
- Tests 10-11 need a valid UMA receiver address (defaults to `$test@sandbox.grid.uma.money`, overridable via `UMA_RECEIVER` env var)

If running a subset, create the customer (Test 1) silently as setup, then run only the requested tests.

**Multi-target execution:** Run each target fully before moving to the next. Set `CHAIN_PREFIX` per target for unique customer IDs:
- `solana-usdc`: `CHAIN_PREFIX="solana-usdc-test"`
- `base-usdc`: `CHAIN_PREFIX="base-usdc-test"`
- `polygon-usdc`: `CHAIN_PREFIX="polygon-usdc-test"`
- `ethereum-usdc`: `CHAIN_PREFIX="ethereum-usdc-test"`
- `ethereum-usdt`: `CHAIN_PREFIX="ethereum-usdt-test"`
- `arbitrum-usdc`: `CHAIN_PREFIX="arbitrum-usdc-test"`
- `arbitrum-usdt`: `CHAIN_PREFIX="arbitrum-usdt-test"`
- `optimism-usdc`: `CHAIN_PREFIX="optimism-usdc-test"`
- `avalanche-usdc`: `CHAIN_PREFIX="avalanche-usdc-test"`
- `tempo-usdc`: `CHAIN_PREFIX="tempo-usdc-test"`
- `tempo-ousd`: `CHAIN_PREFIX="tempo-ousd-test"`
- `plasma-usdt`: `CHAIN_PREFIX="plasma-usdt-test"`
- `tron-usdt`: `CHAIN_PREFIX="tron-usdt-test"`

Each target gets its own customer, so `ethereum-usdc` and `ethereum-usdt` (likewise the two Arbitrum and the two Tempo targets) never share internal-account state. They do share one on-chain wallet, so run them sequentially — concurrent sends from the same address collide on the nonce.

## Step 6: Results Summary

After all tests complete, print a results table per target:

```
## solana-usdc Results
| # | Test Case                                         | Status | Details |
|---|---------------------------------------------------|--------|---------|
| 1  | Customer + Stablecoin Account Creation            | PASS   | ...     |
| 2  | Fund Internal Account (deposit)                   | PASS   | ...     |
| 3  | Transfer Out (→ wallet)                           | PASS   | ...     |
| 4  | Stablecoin → USD (RT funded → internal)           | PASS   | ...     |
| 5  | Stablecoin → USD (RT funded → external bank)      | PASS   | ...     |
| 6  | Stablecoin → MXN (RT funded → CLABE)              | PASS   | ...     |
| 7  | USD → Stablecoin (Account funded → wallet)        | PASS   | ...     |
| 8  | Stablecoin → USD (Account funded → internal)      | PASS   | ...     |
| 9  | Stablecoin → MXN (Account funded → CLABE)         | PASS   | ...     |
| 10 | Stablecoin → USD (RT funded → UMA)                | PASS   | ...     |
| 11 | USD → USD (Account funded → UMA)                  | PASS   | ...     |

("Stablecoin" is the target's `STABLE_CURRENCY` — substitute USDC, USDT, or OUSD in the actual output.)

## ethereum-usdt Results
...

## tron-usdt Results
...
```

Include in Details: amounts, transaction IDs, error messages, or timing.

If multiple targets were tested, add an aggregate summary:

```
## Summary
| Target        | Passed | Failed | Skipped |
|---------------|--------|--------|---------|
| solana-usdc   | 11/11  | 0      | 0       |
| base-usdc     | 10/11  | 1      | 0       |
| polygon-usdc  | 0/11   | 0      | 11      |
| ethereum-usdc | 11/11  | 0      | 0       |
| ethereum-usdt | 11/11  | 0      | 0       |
| arbitrum-usdc | 11/11  | 0      | 0       |
| arbitrum-usdt | 11/11  | 0      | 0       |
| optimism-usdc | 11/11  | 0      | 0       |
| avalanche-usdc| 11/11  | 0      | 0       |
| tempo-usdc    | 11/11  | 0      | 0       |
| tempo-ousd    | 11/11  | 0      | 0       |
| plasma-usdt   | 11/11  | 0      | 0       |
| tron-usdt     | 11/11  | 0      | 0       |
```

## Error Handling

- If a test fails, record the failure and continue to the next test.
- If a polling loop times out, record FAIL with "timeout after 120s" and the last observed state.
- If `send-$STABLE_ASSET` fails, check gas balance (may need airdrop/faucet) and the target's stablecoin balance.
- If a quote returns an error about `totalSendingAmount` being too small or too large, adjust `lockedCurrencyAmount` and retry once.
- Common API errors:
  - `USER_NOT_FOUND`: sandbox VASP may not have the required user
  - `INSUFFICIENT_BALANCE`: internal account doesn't have enough funds
  - `QUOTE_EXPIRED`: quote expired before funding — retry with faster execution

## Amounts Reference

All tests use small amounts to conserve testnet funds. Amounts are denominated in the target's stablecoin at 6 decimals — every supported stablecoin uses 6 decimals on every supported chain, so the raw numbers below hold for all targets.

| Test | Amount | Notes |
|------|--------|-------|
| 2 (deposit) | 0.50 stablecoin (500000) | |
| 3 (transfer-out) | `solana-usdc`: 0.10 (100000), all others: 0.20 (200000) | EVM chains must exceed ~100100 custody fee; Tron mirrors the EVM minimum |
| 4-5 (Stablecoin→USD RT) | $0.10 locked receiving (10 cents) | |
| 6 (Stablecoin→MXN RT) | 11.00 MXN locked receiving (1100 centavos, ~$0.55) | Some envs enforce 1100 minimum |
| 7 (USD→Stablecoin) | $0.50 sending (50 cents) | Requires sandbox or prior USD balance |
| 8 (Stablecoin→USD acct) | 0.05 stablecoin sending (50000) | Requires stablecoin from test 2 |
| 9 (Stablecoin→MXN acct) | 0.05 stablecoin sending (50000) | Requires stablecoin from test 2 |
| 10 (Stablecoin→UMA RT) | $0.10 locked receiving (10 cents) | Requires valid UMA receiver |
| 11 (USD→UMA acct) | $0.10 sending (10 cents) | Requires USD balance + valid UMA receiver |

**Total per target: ~1.3-1.5 stablecoin units + gas fees.** Running `ethereum-usdc` and `ethereum-usdt` together therefore needs ~1.5 USDC *and* ~1.5 USDT in the same wallet, plus enough ETH for both runs.

## Credential Schema

`~/.grid-credentials` JSON file:

```json
{
  "apiTokenId": "...",
  "apiClientSecret": "...",
  "baseUrl": "https://api.lightspark.com/grid/2025-10-13",
  "solanaDevnetPrivateKey": "base58-encoded-64-byte-keypair",
  "solanaMainnetPrivateKey": "base58-encoded-64-byte-keypair",
  "baseTestnetPrivateKey": "hex-private-key-with-or-without-0x",
  "baseMainnetPrivateKey": "hex-private-key-with-or-without-0x",
  "polygonTestnetPrivateKey": "hex-private-key-with-or-without-0x",
  "polygonMainnetPrivateKey": "hex-private-key-with-or-without-0x",
  "ethereumTestnetPrivateKey": "hex-private-key-with-or-without-0x",
  "ethereumMainnetPrivateKey": "hex-private-key-with-or-without-0x",
  "arbitrumTestnetPrivateKey": "hex-private-key-with-or-without-0x",
  "arbitrumMainnetPrivateKey": "hex-private-key-with-or-without-0x",
  "optimismTestnetPrivateKey": "hex-private-key-with-or-without-0x",
  "optimismMainnetPrivateKey": "hex-private-key-with-or-without-0x",
  "avalancheTestnetPrivateKey": "hex-private-key-with-or-without-0x",
  "avalancheMainnetPrivateKey": "hex-private-key-with-or-without-0x",
  "tempoTestnetPrivateKey": "hex-private-key-with-or-without-0x",
  "tempoMainnetPrivateKey": "hex-private-key-with-or-without-0x",
  "plasmaTestnetPrivateKey": "hex-private-key-with-or-without-0x",
  "plasmaMainnetPrivateKey": "hex-private-key-with-or-without-0x",
  "tronTestnetPrivateKey": "hex-private-key-with-or-without-0x",
  "tronMainnetPrivateKey": "hex-private-key-with-or-without-0x"
}
```

Only the keys for targets you want to test are required. The skill auto-skips targets without keys. One key covers every target on its chain — `ethereumTestnetPrivateKey` serves both `ethereum-usdc` and `ethereum-usdt`.

## Token Contracts

Each helper hardcodes the token contracts it sends and reads. For reference:

| Target | Testnet contract | Mainnet contract |
|---|---|---|
| `ethereum-usdc` | `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` (Sepolia) | `0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48` |
| `ethereum-usdt` | `0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0` (Sepolia) | `0xdAC17F958D2ee523a2206206994597C13D831ec7` |
| `arbitrum-usdc` | `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d` (Arbitrum Sepolia) | `0xaf88d065e77c8cC2239327C5EDb3A432268e5831` |
| `arbitrum-usdt` | `0xc6d73dc581a37fece4fa24f6e0dfb2fea406d534` (Arbitrum Sepolia) | `0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9` |
| `optimism-usdc` | `0x5fd84259d66Cd46123540766Be93DFE6D43130D7` (OP Sepolia) | `0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85` |
| `avalanche-usdc` | `0x5425890298aed601595a70AB815c96711a31Bc65` (Fuji) | `0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E` |
| `tempo-usdc` | `0x20c0000000000000000000009e8d7eb59b783726` (Moderato) | `0x20c000000000000000000000b9537d11c60e8b50` |
| `tempo-ousd` | `0x20c0000000000000000000006a37da5c996874be` (Moderato) | `0x20c0000000000000000000006a37da5c996874be` |
| `plasma-usdt` | `0x502012b361AebCE43b26Ec812B74D9a51dB4D412` | `0xb8ce59fc3717ada4c02eadf9682a9e934f625ebb` |
| `tron-usdt` | `TG3XXyExBkPp9nzdajDZsozEu4BkaSJozs` (Shasta) | `TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t` |

Both Plasma contracts report `symbol()` as `USDT0` (Plasma's USD₮0 branding) with 6 decimals. Grid treats them as `USDT` — `STABLE_CURRENCY` stays `USDT` in all API bodies. The same applies to Arbitrum One's mainnet USDT contract, which reports `symbol()` as `USD₮0`; the Arbitrum Sepolia contract reports plain `USDT`.

Both Tempo USDC contracts report `symbol()` as `USDC.e` (Stargate-bridged USDC, 6 decimals). Grid treats them as `USDC`. The sandbox webhook maps the bridged symbol back before crediting. OUSD (Open USD) uses one contract address on both networks.

If a deposit never lands despite a confirmed on-chain send, the most likely cause is a contract mismatch — Grid indexes a different token contract than the helper sent to. Verify against Grid's configured contract for that network before debugging further.
