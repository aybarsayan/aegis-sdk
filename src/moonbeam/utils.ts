/**
 * Moonbeam Utility Functions
 */

import { ethers } from 'ethers';
import { MOONBEAM_NETWORKS } from './networks';

/**
 * Convert Substrate address to Ethereum address
 * Moonbeam uses Ethereum-style addresses, but this is useful for cross-chain
 */
export function substrateToEthereumAddress(substrateAddress: string): string {
  // This is a simplified version - actual conversion requires more complex logic
  // For Moonbeam, most operations use Ethereum addresses directly
  throw new Error('Substrate address conversion not yet implemented');
}

/**
 * Validate Moonbeam address
 */
export function isValidMoonbeamAddress(address: string): boolean {
  return ethers.utils.isAddress(address);
}

/**
 * Format GLMR/MOVR/DEV amount for display
 */
export function formatNativeToken(
  amount: ethers.BigNumberish,
  network: 'moonbeam' | 'moonriver' | 'moonbase',
  decimals: number = 4
): string {
  const config = MOONBEAM_NETWORKS[network];
  const formatted = ethers.utils.formatEther(amount);
  const truncated = parseFloat(formatted).toFixed(decimals);
  return `${truncated} ${config.nativeCurrency.symbol}`;
}

/**
 * Parse native token amount from string
 */
export function parseNativeToken(amount: string): ethers.BigNumber {
  return ethers.utils.parseEther(amount);
}

/**
 * Get minimum balance for account (existential deposit)
 * On Moonbeam, this is 0 (no existential deposit like Substrate chains)
 */
export function getMinimumBalance(): ethers.BigNumber {
  return ethers.BigNumber.from(0);
}

/**
 * Check if balance is sufficient (above minimum)
 */
export function hasSufficientBalance(
  balance: ethers.BigNumberish,
  required: ethers.BigNumberish
): boolean {
  return ethers.BigNumber.from(balance).gte(required);
}

/**
 * Calculate transaction value with buffer
 */
export function calculateValueWithBuffer(
  value: ethers.BigNumberish,
  bufferPercent: number = 5
): ethers.BigNumber {
  const bn = ethers.BigNumber.from(value);
  const buffer = bn.mul(bufferPercent).div(100);
  return bn.add(buffer);
}

/**
 * Format block number with comma separators
 */
export function formatBlockNumber(blockNumber: number): string {
  return blockNumber.toLocaleString();
}

/**
 * Calculate blocks per day (Moonbeam: ~12 second blocks)
 */
export function getBlocksPerDay(network: 'moonbeam' | 'moonriver' | 'moonbase'): number {
  // Moonbeam networks have ~12 second block times
  const secondsPerBlock = 12;
  const secondsPerDay = 86400;
  return Math.floor(secondsPerDay / secondsPerBlock);
}

/**
 * Estimate block number at future timestamp
 */
export async function estimateBlockAtTimestamp(
  provider: ethers.providers.Provider,
  timestamp: number
): Promise<number> {
  const currentBlock = await provider.getBlock('latest');
  const currentTimestamp = currentBlock.timestamp;

  if (timestamp <= currentTimestamp) {
    throw new Error('Timestamp must be in the future');
  }

  const secondsDiff = timestamp - currentTimestamp;
  const blocksDiff = Math.floor(secondsDiff / 12); // 12 second blocks

  return currentBlock.number + blocksDiff;
}

/**
 * Estimate timestamp at block number
 */
export async function estimateTimestampAtBlock(
  provider: ethers.providers.Provider,
  blockNumber: number
): Promise<number> {
  const currentBlock = await provider.getBlock('latest');

  if (blockNumber <= currentBlock.number) {
    // Block is in the past, get actual timestamp
    const block = await provider.getBlock(blockNumber);
    return block.timestamp;
  }

  const blocksDiff = blockNumber - currentBlock.number;
  const secondsDiff = blocksDiff * 12; // 12 second blocks

  return currentBlock.timestamp + secondsDiff;
}

/**
 * Retry function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      if (i < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError!;
}

/**
 * Wait for transaction confirmation with timeout
 */
export async function waitForTransaction(
  provider: ethers.providers.Provider,
  txHash: string,
  confirmations: number = 1,
  timeoutMs: number = 60000
): Promise<ethers.providers.TransactionReceipt> {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Transaction confirmation timeout')), timeoutMs)
  );

  const receipt = provider.waitForTransaction(txHash, confirmations);

  return Promise.race([receipt, timeout]);
}

/**
 * Get current round number (for staking)
 * Rounds are ~2 hours on Moonbeam (600 blocks)
 */
export async function getCurrentRound(
  provider: ethers.providers.Provider
): Promise<number> {
  const blockNumber = await provider.getBlockNumber();
  const blocksPerRound = 600; // Moonbeam rounds
  return Math.floor(blockNumber / blocksPerRound);
}

/**
 * Calculate APY from APR
 */
export function calculateAPY(apr: number, compoundFrequency: number = 365): number {
  return Math.pow(1 + apr / compoundFrequency, compoundFrequency) - 1;
}

/**
 * Format percentage
 */
export function formatPercentage(value: number, decimals: number = 2): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Sleep utility
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Chunk array into smaller arrays
 */
export function chunkArray<T>(array: T[], chunkSize: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += chunkSize) {
    chunks.push(array.slice(i, i + chunkSize));
  }
  return chunks;
}

/**
 * Validate transaction parameters
 */
export function validateTransaction(tx: ethers.providers.TransactionRequest): void {
  if (!tx.to && !tx.data) {
    throw new Error('Transaction must have either "to" or "data" field');
  }

  if (tx.value && ethers.BigNumber.from(tx.value).lt(0)) {
    throw new Error('Transaction value cannot be negative');
  }

  if (tx.gasLimit && ethers.BigNumber.from(tx.gasLimit).lt(21000)) {
    throw new Error('Gas limit too low (minimum 21000)');
  }
}

/**
 * Get network name from chain ID
 */
export function getNetworkName(chainId: number): string {
  switch (chainId) {
    case 1284:
      return 'moonbeam';
    case 1285:
      return 'moonriver';
    case 1287:
      return 'moonbase';
    default:
      return 'unknown';
  }
}

/**
 * Check if network is testnet
 */
export function isTestnet(network: string): boolean {
  return network === 'moonbase';
}

export default {
  isValidMoonbeamAddress,
  formatNativeToken,
  parseNativeToken,
  getMinimumBalance,
  hasSufficientBalance,
  calculateValueWithBuffer,
  formatBlockNumber,
  getBlocksPerDay,
  estimateBlockAtTimestamp,
  estimateTimestampAtBlock,
  retryWithBackoff,
  waitForTransaction,
  getCurrentRound,
  calculateAPY,
  formatPercentage,
  sleep,
  chunkArray,
  validateTransaction,
  getNetworkName,
  isTestnet,
};
