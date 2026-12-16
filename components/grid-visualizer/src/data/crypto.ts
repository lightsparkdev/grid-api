export interface CryptoAccountType {
  type: string;
  label: string;
  network: string;
}

export interface ExamplePerson {
  fullName: string;
  nationality: string;
}

export interface CryptoAsset {
  symbol: string;
  name: string;
  accountTypes: CryptoAccountType[];
  examplePerson: ExamplePerson;
}

export const cryptoAssets: CryptoAsset[] = [
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    accountTypes: [
      { type: 'SPARK_WALLET', label: 'Wallet', network: 'Spark' },
      { type: 'LIGHTNING', label: 'Lightning', network: 'Lightning' },
    ],
    examplePerson: { fullName: 'Satoshi Tanaka', nationality: 'JP' },
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    accountTypes: [
      { type: 'SOLANA_WALLET', label: 'Wallet', network: 'Solana' },
      { type: 'POLYGON_WALLET', label: 'Wallet', network: 'Polygon' },
      { type: 'BASE_WALLET', label: 'Wallet', network: 'Base' },
      { type: 'ETHEREUM_WALLET', label: 'Wallet', network: 'Ethereum' },
      { type: 'ARBITRUM_WALLET', label: 'Wallet', network: 'Arbitrum' },
      { type: 'OPTIMISM_WALLET', label: 'Wallet', network: 'Optimism' },
      { type: 'AVALANCHE_WALLET', label: 'Wallet', network: 'Avalanche C-Chain' },
      { type: 'TEMPO_WALLET', label: 'Wallet', network: 'Tempo' },
    ],
    examplePerson: { fullName: 'Alex Rivera', nationality: 'US' },
  },
  {
    symbol: 'USDT',
    name: 'Tether',
    accountTypes: [
      { type: 'TRON_WALLET', label: 'Wallet', network: 'Tron' },
      { type: 'ETHEREUM_WALLET', label: 'Wallet', network: 'Ethereum' },
      { type: 'PLASMA_WALLET', label: 'Wallet', network: 'Plasma' },
      { type: 'ARBITRUM_WALLET', label: 'Wallet', network: 'Arbitrum' },
      { type: 'SOLANA_WALLET', label: 'Wallet', network: 'Solana' },
      { type: 'POLYGON_WALLET', label: 'Wallet', network: 'Polygon' },
    ],
    examplePerson: { fullName: 'Sam Chen', nationality: 'US' },
  },
  {
    symbol: 'EURC',
    name: 'Euro Coin',
    accountTypes: [
      { type: 'ETHEREUM_WALLET', label: 'Wallet', network: 'Ethereum' },
      { type: 'SOLANA_WALLET', label: 'Wallet', network: 'Solana' },
    ],
    examplePerson: { fullName: 'Anna Müller', nationality: 'DE' },
  },
  {
    symbol: 'USDL',
    name: 'Bitcoin USD',
    accountTypes: [
      { type: 'SPARK_WALLET', label: 'Wallet', network: 'Spark' },
    ],
    examplePerson: { fullName: 'Jordan Lee', nationality: 'US' },
  },
  {
    symbol: 'OUSD',
    name: 'Open USD',
    accountTypes: [
      { type: 'TEMPO_WALLET', label: 'Wallet', network: 'Tempo' },
    ],
    examplePerson: { fullName: 'Riley Park', nationality: 'US' },
  },
];
