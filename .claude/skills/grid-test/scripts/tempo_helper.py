#!/usr/bin/env python3
"""Tempo CLI for Grid USDC and OUSD testing.

Supports both Tempo Moderato testnet (default) and Tempo mainnet (--mainnet flag).

Subcommands:
  wallet-address                    Print public address of loaded key
  fee-balance --asset [--address]   Print the token that pays fees for sending --asset, and its balance
  usdc-balance [--address]          Print USDC.e balance (raw + human-readable)
  ousd-balance [--address]          Print OUSD balance (raw + human-readable)
  send-usdc --to --amount           Send USDC.e (amount in raw units, 6 decimals)
  send-ousd --to --amount           Send OUSD (amount in raw units, 6 decimals)
  faucet [--address]                Testnet only: mint pathUSD, AlphaUSD, BetaUSD, ThetaUSD and OUSD
"""

import argparse
import json
import os
import sys
import time

try:
    from web3 import Web3
    from eth_account import Account
except ImportError as e:
    print(json.dumps({"error": "Missing dependencies. Install with: pip3 install web3", "detail": str(e)}))
    sys.exit(1)

# Contracts match sparkcore/sparklib/money/evm.py, which is what Grid indexes.
NETWORKS = {
    "testnet": {
        "rpc": "https://rpc.moderato.tempo.xyz",
        "chain_id": 42431,
        "tokens": {
            "usdc": "0x20c0000000000000000000009e8d7eb59b783726",
            "ousd": "0x20c0000000000000000000006a37da5c996874be",
        },
        "cred_key": "tempoTestnetPrivateKey",
        "name": "Tempo Moderato",
        "explorer": "https://explore.testnet.tempo.xyz/tx/",
        "has_faucet": True,
    },
    "mainnet": {
        "rpc": "https://rpc.tempo.xyz",
        "chain_id": 4217,
        "tokens": {
            "usdc": "0x20c000000000000000000000b9537d11c60e8b50",
            "ousd": "0x20c0000000000000000000006a37da5c996874be",
        },
        "cred_key": "tempoMainnetPrivateKey",
        "name": "Tempo",
        "explorer": "https://explore.tempo.xyz/tx/",
        "has_faucet": False,
    },
}

PATH_USD = "0x20c0000000000000000000000000000000000000"
FEE_MANAGER = "0xfeec000000000000000000000000000000000000"
ZERO_ADDRESS = "0x0000000000000000000000000000000000000000"
TOKEN_DECIMALS = 6
# Gas is priced in 1e-18 USD and fee tokens have 6 decimals.
GAS_PRICE_UNITS_PER_TOKEN_UNIT = 10**12

TIP20_ABI = [
    {
        "inputs": [{"name": "owner", "type": "address"}],
        "name": "balanceOf",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [
            {"name": "to", "type": "address"},
            {"name": "amount", "type": "uint256"},
        ],
        "name": "transfer",
        "outputs": [{"name": "", "type": "bool"}],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [],
        "name": "symbol",
        "outputs": [{"name": "", "type": "string"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [],
        "name": "currency",
        "outputs": [{"name": "", "type": "string"}],
        "stateMutability": "view",
        "type": "function",
    },
]

FEE_MANAGER_ABI = [
    {
        "inputs": [{"name": "user", "type": "address"}],
        "name": "userTokens",
        "outputs": [{"name": "", "type": "address"}],
        "stateMutability": "view",
        "type": "function",
    },
]

NET = None  # set in main()


def load_account(creds_path=None):
    creds_path = creds_path or os.path.expanduser("~/.grid-credentials")
    with open(creds_path) as f:
        creds = json.load(f)
    private_key = creds.get(NET["cred_key"])
    if not private_key:
        print(json.dumps({"error": f"{NET['cred_key']} not found in ~/.grid-credentials"}))
        sys.exit(1)
    if not private_key.startswith("0x"):
        private_key = "0x" + private_key
    return Account.from_key(private_key)


def get_web3():
    w3 = Web3(Web3.HTTPProvider(NET["rpc"], request_kwargs={"timeout": 20}))
    if not w3.is_connected():
        print(json.dumps({"error": f"Failed to connect to {NET['name']} RPC", "rpc": NET["rpc"]}))
        sys.exit(1)
    return w3


def get_tip20(w3, address):
    return w3.eth.contract(address=Web3.to_checksum_address(address), abi=TIP20_ABI)


def resolve_address(args):
    if args.address:
        return Web3.to_checksum_address(args.address)
    return load_account().address


def resolve_fee_token(w3, sender, asset):
    """The token the chain charges when ``sender`` sends ``asset`` in a type-2
    transaction, mirroring Tempo's fee-token selection.

    A preference set on the FeeManager wins. Otherwise a TIP-20 transfer pays in
    the token being sent, as long as that token is USD-denominated. Moderato's
    USDC.e reports currency ``USDC``, so its fees fall through to pathUSD.
    """
    fee_manager = w3.eth.contract(address=Web3.to_checksum_address(FEE_MANAGER), abi=FEE_MANAGER_ABI)
    preferred = fee_manager.functions.userTokens(sender).call()
    if preferred != ZERO_ADDRESS:
        return Web3.to_checksum_address(preferred), "user preference"
    token = NET["tokens"][asset]
    if get_tip20(w3, token).functions.currency().call() == "USD":
        return Web3.to_checksum_address(token), "token being sent"
    return Web3.to_checksum_address(PATH_USD), "pathUSD fallback"


def token_balance_json(w3, token_address, owner):
    token = get_tip20(w3, token_address)
    raw = token.functions.balanceOf(owner).call()
    return {
        "address": owner,
        "symbol": token.functions.symbol().call(),
        "contract": token_address,
        "raw": raw,
        "amount": raw / (10 ** TOKEN_DECIMALS),
        "ui_amount": f"{raw / (10 ** TOKEN_DECIMALS):.6f}",
    }


def cmd_wallet_address(args):
    acct = load_account()
    print(json.dumps({"address": acct.address}))


def cmd_fee_balance(args):
    # eth_getBalance returns a 4242... placeholder on Tempo, which has no native
    # gas token, so the gas check reads the fee token's TIP-20 balance instead.
    w3 = get_web3()
    address = resolve_address(args)
    fee_token, reason = resolve_fee_token(w3, address, args.asset)
    result = token_balance_json(w3, fee_token, address)
    result["fee_token_reason"] = reason
    result["for_asset"] = args.asset.upper()
    print(json.dumps(result))


def cmd_token_balance(asset):
    def run(args):
        w3 = get_web3()
        address = resolve_address(args)
        result = token_balance_json(w3, NET["tokens"][asset], address)
        result["asset"] = asset.upper()
        print(json.dumps(result))
    return run


def cmd_send_token(asset):
    def run(args):
        acct = load_account()
        w3 = get_web3()
        token = get_tip20(w3, NET["tokens"][asset])
        recipient = Web3.to_checksum_address(args.to)
        amount = int(args.amount)
        fee_token, fee_reason = resolve_fee_token(w3, acct.address, asset)

        transfer = token.functions.transfer(recipient, amount)
        # A first transfer to a fresh address creates its balance slot, which
        # Tempo prices at ~530k gas against ~35k for an existing holder.
        gas_limit = int(transfer.estimate_gas({"from": acct.address}) * 1.5)
        base_fee = w3.eth.get_block("latest").get("baseFeePerGas") or w3.eth.gas_price

        tx = transfer.build_transaction({
            "chainId": NET["chain_id"],
            "from": acct.address,
            "nonce": w3.eth.get_transaction_count(acct.address),
            "gas": gas_limit,
            "maxFeePerGas": base_fee * 2,
            "maxPriorityFeePerGas": 0,
        })

        signed = acct.sign_transaction(tx)
        tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction)
        tx_hash_hex = "0x" + tx_hash.hex().removeprefix("0x")

        print(json.dumps({
            "status": "sent",
            "asset": asset.upper(),
            "tx_hash": tx_hash_hex,
            "fee_token": fee_token,
            "fee_token_reason": fee_reason,
            "message": "Waiting for confirmation...",
        }))

        for _ in range(60):
            time.sleep(1)
            try:
                receipt = w3.eth.get_transaction_receipt(tx_hash)
            except Exception:
                continue
            if receipt is None:
                continue
            fee_raw = receipt["gasUsed"] * receipt["effectiveGasPrice"] // GAS_PRICE_UNITS_PER_TOKEN_UNIT
            summary = {
                "asset": asset.upper(),
                "tx_hash": tx_hash_hex,
                "block": receipt["blockNumber"],
                "fee_token": receipt.get("feeToken", fee_token),
                "fee_raw": fee_raw,
                "explorer": NET["explorer"] + tx_hash_hex,
            }
            if receipt["status"] == 1:
                print(json.dumps({"status": "confirmed", **summary}))
                return
            print(json.dumps({"status": "failed", "receipt_status": receipt["status"], **summary}))
            sys.exit(1)

        print(json.dumps({"status": "timeout", "asset": asset.upper(), "tx_hash": tx_hash_hex, "message": "Transaction sent but confirmation timed out."}))
        sys.exit(1)
    return run


def cmd_faucet(args):
    if not NET["has_faucet"]:
        print(json.dumps({"error": f"{NET['name']} has no faucet"}))
        sys.exit(1)
    w3 = get_web3()
    address = resolve_address(args)
    response = w3.provider.make_request("tempo_fundAddress", [address])
    if "error" in response:
        print(json.dumps({"error": "Faucet request failed", "detail": response["error"]}))
        sys.exit(1)
    print(json.dumps({"address": address, "tx_hashes": response["result"]}))


def main():
    global NET

    parser = argparse.ArgumentParser(description="Tempo helper for Grid USDC/OUSD testing")
    parser.add_argument("--mainnet", action="store_true", help="Use Tempo mainnet instead of Tempo Moderato")
    sub = parser.add_subparsers(dest="command")
    sub.required = True

    sub.add_parser("wallet-address", help="Print public address of loaded key")

    fee_bal = sub.add_parser("fee-balance", help="Print the fee token for sending an asset, and its balance")
    fee_bal.add_argument("--asset", required=True, choices=("usdc", "ousd"), help="Asset whose sends the fee covers")
    fee_bal.add_argument("--address", help="Address to check (default: own wallet)")

    faucet = sub.add_parser("faucet", help="Testnet only: mint the faucet's stablecoins, including OUSD and pathUSD")
    faucet.add_argument("--address", help="Address to fund (default: own wallet)")

    dispatch = {
        "wallet-address": cmd_wallet_address,
        "fee-balance": cmd_fee_balance,
        "faucet": cmd_faucet,
    }

    for asset in ("usdc", "ousd"):
        upper = asset.upper()

        bal = sub.add_parser(f"{asset}-balance", help=f"Print {upper} balance")
        bal.add_argument("--address", help="Address to check (default: own wallet)")
        dispatch[f"{asset}-balance"] = cmd_token_balance(asset)

        send = sub.add_parser(f"send-{asset}", help=f"Send {upper}")
        send.add_argument("--to", required=True, help="Recipient address (0x...)")
        send.add_argument("--amount", required=True, help=f"Amount in raw {upper} units (6 decimals)")
        dispatch[f"send-{asset}"] = cmd_send_token(asset)

    args = parser.parse_args()
    NET = NETWORKS["mainnet"] if args.mainnet else NETWORKS["testnet"]
    dispatch[args.command](args)


if __name__ == "__main__":
    main()
