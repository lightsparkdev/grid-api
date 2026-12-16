import type { CurrencySelection } from './code-generator';
import { currencies, railDisplayName } from '@/data/currencies';
import { getSettlementRail } from '@/data/settlement-rails';

export type ActionColor = 'fiat' | 'btc' | 'stable';

export interface ActionCard {
  text: string;
  color: ActionColor;
  gradientFrom?: ActionColor;
}

export interface FlowNode {
  id: string;
  type: 'endpoint' | 'switch';
  label: string;
  sublabel?: string;
  flag?: string;
  cryptoIcon?: string;
  isInternal: boolean;
  actionCards: ActionCard[];
}

export interface ConnectorLabel {
  text: string;
}

export interface FlowPath {
  nodes: FlowNode[];
  connectorLabels: ConnectorLabel[];
}

function getCountryName(countryCode?: string): string {
  const map: Record<string, string> = {
    us: 'US', eu: 'EU', gb: 'UK', br: 'BR', mx: 'MX', ng: 'NG',
    ca: 'CA', sg: 'SG', in: 'IN', ph: 'PH', sn: 'SN', cm: 'CM',
    gh: 'GH', ke: 'KE', za: 'ZA', bw: 'BW', tz: 'TZ', ug: 'UG',
    mw: 'MW', zm: 'ZM', cn: 'CN', hk: 'HK', id: 'ID', kr: 'KR',
    my: 'MY', th: 'TH', vn: 'VN', lk: 'LK', cr: 'CR', cd: 'CD',
  };
  return countryCode ? map[countryCode] || countryCode.toUpperCase() : '';
}

const STABLES = new Set(['USDC', 'USDT', 'EURC', 'USDL', 'OUSD']);

function colorForCurrency(code: string, type: 'fiat' | 'crypto'): ActionColor {
  if (type === 'fiat') return 'fiat';
  if (STABLES.has(code)) return 'stable';
  return 'btc';
}

function getEndpointLabel(sel: CurrencySelection): string {
  if (sel.isInternal) {
    return `Grid ${sel.code} Account`;
  }
  if (sel.type === 'fiat') {
    return `${getCountryName(sel.countryCode)} Bank Account`;
  }
  return sel.network ? `${sel.network} Wallet` : `${sel.name} Wallet`;
}

function getEndpointSublabel(sel: CurrencySelection): string {
  return sel.isInternal ? 'Internal account' : 'External account';
}

/**
 * Whether the flow bridges two Grid Switches (cross-currency across fiat
 * regions) — the only case where the settlement rail is visible.
 */
export function needsTwoSwitches(
  source: CurrencySelection,
  destination: CurrencySelection,
  sourceRegion?: string | null,
  destRegion?: string | null,
): boolean {
  const srcFiat = source.type === 'fiat' ? source.code : (sourceRegion ?? null);
  const dstFiat = destination.type === 'fiat' ? destination.code : (destRegion ?? null);
  return (
    source.code !== destination.code &&
    srcFiat != null &&
    dstFiat != null &&
    srcFiat !== dstFiat
  );
}

export function buildFlowPath(
  source: CurrencySelection,
  destination: CurrencySelection,
  sourceRegion?: string | null,
  destRegion?: string | null,
  sourceRail?: string | null,
  destRail?: string | null,
  settlementRail?: string | null,
): FlowPath {
  const nodes: FlowNode[] = [];

  const sendColor = colorForCurrency(source.code, source.type);
  const receiveColor = colorForCurrency(destination.code, destination.type);
  const settle = getSettlementRail(settlementRail);
  const settleColor = colorForCurrency(settle.asset, 'crypto');

  // Source endpoint
  nodes.push({
    id: 'source',
    type: 'endpoint',
    label: getEndpointLabel(source),
    sublabel: getEndpointSublabel(source),
    flag: source.type === 'fiat' ? source.countryCode : undefined,
    cryptoIcon: source.type === 'crypto' ? `/crypto/${source.code.toLowerCase()}.svg` : undefined,
    isInternal: source.isInternal,
    actionCards: [{
      text: source.isInternal
        ? `Debit ${source.code} balance`
        : `Fund via ${source.accountLabel}`,
      color: sendColor,
    }],
  });

  // Resolve region info for crypto endpoints
  const srcRegionCode = source.type === 'crypto' && sourceRegion ? sourceRegion : null;
  const srcRegionCC = srcRegionCode
    ? currencies.find((c) => c.code === srcRegionCode)?.countryCode
    : undefined;
  const dstRegionCode = destination.type === 'crypto' && destRegion ? destRegion : null;
  const dstRegionCC = dstRegionCode
    ? currencies.find((c) => c.code === dstRegionCode)?.countryCode
    : undefined;

  // Determine the effective fiat code on each side (from currency or region)
  const srcFiat = source.type === 'fiat' ? source.code : srcRegionCode;
  const srcFiatCC = source.type === 'fiat' ? source.countryCode : srcRegionCC;
  const dstFiat = destination.type === 'fiat' ? destination.code : dstRegionCode;
  const dstFiatCC = destination.type === 'fiat' ? destination.countryCode : dstRegionCC;

  // Two switches needed when the fiat sides differ (cross-currency bridge
  // over the selected settlement rail — BTC/Lightning by default)
  const twoSwitches = needsTwoSwitches(source, destination, sourceRegion, destRegion);

  if (twoSwitches) {
    // Source-side switch. When the source already holds the bridge asset there
    // is no conversion: external wallets deposit into the switch, while internal
    // balances need no receiving card at all (the endpoint card and connector
    // already describe the debit from the Grid balance).
    const sourceConvertAction: ActionCard | null = source.code === settle.asset
      ? (source.isInternal
          ? null
          : { text: `Accept ${settle.asset} deposit`, color: settleColor })
      : {
          text: `Convert ${source.code} to ${settle.asset}`,
          color: settleColor,
          gradientFrom: sendColor,
        };

    const sendAction: ActionCard = {
      text: `Send ${settle.asset} via ${settle.network}`,
      color: settleColor,
    };

    nodes.push({
      id: 'switch1',
      type: 'switch',
      label: `${srcFiat} Grid Switch`,
      flag: srcFiatCC,
      isInternal: true,
      actionCards: sourceConvertAction
        ? [sourceConvertAction, sendAction]
        : [sendAction],
    });

    // Destination-side switch. When the destination already holds the bridge
    // asset, use internal-balance wording for internal accounts (matching how
    // internal destinations render elsewhere) and wallet wording for external.
    const destConvertAction: ActionCard = destination.code === settle.asset
      ? {
          text: destination.isInternal
            ? `Credit ${settle.asset} balance`
            : `Deliver ${settle.asset} to wallet`,
          color: settleColor,
        }
      : {
          text: `Convert ${settle.asset} to ${destination.code}`,
          color: receiveColor,
          gradientFrom: settleColor,
        };

    const destDeliverAction: ActionCard | null =
      destination.code === settle.asset
        ? null // settlement-asset delivery is already covered above
        : {
            text: destination.isInternal
              ? `Credit ${destination.code} balance`
              : `Deliver via ${destination.accountLabel}`,
            color: receiveColor,
          };

    nodes.push({
      id: 'switch2',
      type: 'switch',
      label: `${dstFiat} Grid Switch`,
      flag: dstFiatCC,
      isInternal: true,
      actionCards: destDeliverAction
        ? [destConvertAction, destDeliverAction]
        : [destConvertAction],
    });
  } else if (source.code !== destination.code) {
    // Single switch — same fiat region on both sides, or one side is fiat
    let switchLabel: string;
    let switchFlag: string | undefined;

    if (srcFiat) {
      switchLabel = `${srcFiat} Grid Switch`;
      switchFlag = srcFiatCC;
    } else if (dstFiat) {
      switchLabel = `${dstFiat} Grid Switch`;
      switchFlag = dstFiatCC;
    } else {
      switchLabel = 'Grid Switch';
    }

    const actions: ActionCard[] = [];
    actions.push({
      text: `Convert ${source.code} to ${destination.code}`,
      color: receiveColor,
      gradientFrom: sendColor,
    });
    if (!destination.isInternal) {
      actions.push({
        text: `Deliver via ${destination.accountLabel}`,
        color: receiveColor,
      });
    }

    nodes.push({
      id: 'switch1',
      type: 'switch',
      label: switchLabel,
      flag: switchFlag,
      isInternal: true,
      actionCards: actions,
    });
  }

  // Destination endpoint
  nodes.push({
    id: 'dest',
    type: 'endpoint',
    label: getEndpointLabel(destination),
    sublabel: getEndpointSublabel(destination),
    flag: destination.type === 'fiat' ? destination.countryCode : undefined,
    cryptoIcon: destination.type === 'crypto' ? `/crypto/${destination.code.toLowerCase()}.svg` : undefined,
    isInternal: destination.isInternal,
    actionCards: [{
      text: destination.isInternal
        ? `Credit ${destination.code} balance`
        : `Receive ${destination.code}`,
      color: receiveColor,
    }],
  });

  // Build connector labels
  const connectorLabels: ConnectorLabel[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const curr = nodes[i];
    const next = nodes[i + 1];
    let text: string;

    if (curr.type === 'endpoint' && !curr.isInternal && next.type === 'switch') {
      const srcFiatData = source.type === 'fiat' ? currencies.find((c) => c.code === source.code) : null;
      const srcRailValue = sourceRail
        ?? (srcFiatData ? (srcFiatData.instantRails[0] ?? srcFiatData.allRails[0]) : null);
      const srcRail = srcRailValue
        ? railDisplayName(srcRailValue)
        : (source.network ?? source.accountLabel);
      text = `Funds in via ${srcRail}`;
    } else if (curr.type === 'switch' && next.type === 'endpoint' && !next.isInternal) {
      const dstFiatData = destination.type === 'fiat' ? currencies.find((c) => c.code === destination.code) : null;
      const dstRailValue = destRail
        ?? (dstFiatData ? (dstFiatData.instantRails[0] ?? dstFiatData.allRails[0]) : null);
      const dstRail = dstRailValue
        ? railDisplayName(dstRailValue)
        : (destination.network ?? destination.accountLabel);
      text = `Funds out via ${dstRail}`;
    } else if (curr.type === 'switch' && next.type === 'switch') {
      // Switch → switch: settlement bridge (always real-time)
      text = `Real-time via ${settle.networkLabel}`;
    } else if (curr.type === 'endpoint' && curr.isInternal && next.type === 'switch') {
      text = `From Grid ${source.code} balance`;
    } else if (curr.type === 'switch' && next.type === 'endpoint' && next.isInternal) {
      text = `To Grid ${destination.code} balance`;
    } else if (curr.type === 'endpoint' && next.type === 'endpoint') {
      // Direct transfer (same currency, no switch)
      text = `${source.code} transfer`;
    } else {
      text = 'Transfer';
    }

    connectorLabels.push({ text });
  }

  return { nodes, connectorLabels };
}
