/**
 * Moonbeam SDK - Main Export
 *
 * Comprehensive SDK for Moonbeam blockchain development
 * Includes XC-20, Precompiles, Gas Oracle, and more
 */

// XC-20 Token Support
export {
  XC20Manager,
  createXC20Manager,
  calculateXC20Address,
  getAssetIdFromAddress,
  batchTransferXC20,
  getMultipleBalances,
  XC20_ASSETS,
} from './xc20';
export type { XC20Asset } from './xc20';

// Moonbeam Precompiles
export {
  MoonbeamPrecompiles,
  StakingPrecompile,
  BatchPrecompile,
  XTokensPrecompile,
  RandomnessPrecompile,
  PRECOMPILE_ADDRESSES,
} from './precompiles';

// Gas Oracle
export {
  MoonbeamGasOracle,
  createGasOracle,
} from './gas-oracle';
export type {
  GasPriceRecommendation,
  EIP1559Params,
  GasEstimation,
} from './gas-oracle';

// Network configurations
export { MOONBEAM_NETWORKS, getMoonbeamRPC } from './networks';
export type { MoonbeamNetwork } from './networks';

// Utilities
export * from './utils';

/**
 * Moonbeam SDK Version
 */
export const VERSION = '1.0.0';

/**
 * Supported Networks
 */
export const SUPPORTED_NETWORKS = ['moonbeam', 'moonriver', 'moonbase'] as const;
export type SupportedNetwork = typeof SUPPORTED_NETWORKS[number];
