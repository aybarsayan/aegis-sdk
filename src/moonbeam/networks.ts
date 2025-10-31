/**
 * Moonbeam Network Configurations
 *
 * Network-specific settings and RPC endpoints
 */

export interface MoonbeamNetwork {
  name: string;
  chainId: number;
  rpcUrls: string[];
  wsUrls: string[];
  explorerUrl: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  isTestnet: boolean;
  faucet?: string;
}

/**
 * Moonbeam network configurations
 */
export const MOONBEAM_NETWORKS: Record<string, MoonbeamNetwork> = {
  moonbeam: {
    name: 'Moonbeam',
    chainId: 1284,
    rpcUrls: [
      'https://rpc.api.moonbeam.network',
      'https://moonbeam.public.blastapi.io',
      'https://moonbeam-rpc.dwellir.com',
      'https://moonbeam.unitedbloc.com',
    ],
    wsUrls: [
      'wss://wss.api.moonbeam.network',
      'wss://moonbeam.public.blastapi.io',
    ],
    explorerUrl: 'https://moonscan.io',
    nativeCurrency: {
      name: 'Glimmer',
      symbol: 'GLMR',
      decimals: 18,
    },
    isTestnet: false,
  },
  moonriver: {
    name: 'Moonriver',
    chainId: 1285,
    rpcUrls: [
      'https://rpc.api.moonriver.moonbeam.network',
      'https://moonriver.public.blastapi.io',
      'https://moonriver-rpc.dwellir.com',
    ],
    wsUrls: [
      'wss://wss.api.moonriver.moonbeam.network',
      'wss://moonriver.public.blastapi.io',
    ],
    explorerUrl: 'https://moonriver.moonscan.io',
    nativeCurrency: {
      name: 'Moonriver',
      symbol: 'MOVR',
      decimals: 18,
    },
    isTestnet: false,
  },
  moonbase: {
    name: 'Moonbase Alpha',
    chainId: 1287,
    rpcUrls: [
      'https://rpc.api.moonbase.moonbeam.network',
      'https://moonbase-alpha.public.blastapi.io',
    ],
    wsUrls: [
      'wss://wss.api.moonbase.moonbeam.network',
      'wss://moonbase-alpha.public.blastapi.io',
    ],
    explorerUrl: 'https://moonbase.moonscan.io',
    nativeCurrency: {
      name: 'Dev',
      symbol: 'DEV',
      decimals: 18,
    },
    isTestnet: true,
    faucet: 'https://faucet.moonbeam.network',
  },
};

/**
 * Get RPC URL for a network
 */
export function getMoonbeamRPC(
  network: 'moonbeam' | 'moonriver' | 'moonbase',
  preferredIndex: number = 0
): string {
  const config = MOONBEAM_NETWORKS[network];
  if (!config) {
    throw new Error(`Unknown network: ${network}`);
  }

  const index = Math.min(preferredIndex, config.rpcUrls.length - 1);
  return config.rpcUrls[index];
}

/**
 * Get WebSocket URL for a network
 */
export function getMoonbeamWS(
  network: 'moonbeam' | 'moonriver' | 'moonbase',
  preferredIndex: number = 0
): string {
  const config = MOONBEAM_NETWORKS[network];
  if (!config) {
    throw new Error(`Unknown network: ${network}`);
  }

  const index = Math.min(preferredIndex, config.wsUrls.length - 1);
  return config.wsUrls[index];
}

/**
 * Get network configuration by chain ID
 */
export function getNetworkByChainId(
  chainId: number
): MoonbeamNetwork | undefined {
  return Object.values(MOONBEAM_NETWORKS).find((n) => n.chainId === chainId);
}

/**
 * Check if chain ID is a Moonbeam network
 */
export function isMoonbeamNetwork(chainId: number): boolean {
  return [1284, 1285, 1287].includes(chainId);
}

/**
 * Get explorer URL for an address
 */
export function getExplorerAddressUrl(
  network: 'moonbeam' | 'moonriver' | 'moonbase',
  address: string
): string {
  const config = MOONBEAM_NETWORKS[network];
  return `${config.explorerUrl}/address/${address}`;
}

/**
 * Get explorer URL for a transaction
 */
export function getExplorerTxUrl(
  network: 'moonbeam' | 'moonriver' | 'moonbase',
  txHash: string
): string {
  const config = MOONBEAM_NETWORKS[network];
  return `${config.explorerUrl}/tx/${txHash}`;
}

/**
 * Get explorer URL for a block
 */
export function getExplorerBlockUrl(
  network: 'moonbeam' | 'moonriver' | 'moonbase',
  blockNumber: number
): string {
  const config = MOONBEAM_NETWORKS[network];
  return `${config.explorerUrl}/block/${blockNumber}`;
}

export default MOONBEAM_NETWORKS;
