/**
 * Input validation utilities
 */

import { ethers } from 'ethers';

/**
 * Validate Ethereum address
 */
export function isValidAddress(address: string): boolean {
  try {
    return ethers.utils.isAddress(address);
  } catch {
    return false;
  }
}

/**
 * Validate and checksum address
 */
export function validateAndChecksumAddress(address: string): string {
  if (!isValidAddress(address)) {
    throw new Error(`Invalid Ethereum address: ${address}`);
  }
  return ethers.utils.getAddress(address);
}

/**
 * Validate private key format
 */
export function isValidPrivateKey(privateKey: string): boolean {
  try {
    const cleaned = privateKey.startsWith('0x') ? privateKey.slice(2) : privateKey;
    return /^[0-9a-fA-F]{64}$/.test(cleaned);
  } catch {
    return false;
  }
}

/**
 * Validate token amount
 */
export function isValidAmount(amount: string | number): boolean {
  try {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return !isNaN(num) && num >= 0 && isFinite(num);
  } catch {
    return false;
  }
}

/**
 * Validate URL format
 */
export function isValidURL(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate IPFS CID
 */
export function isValidIPFSCID(cid: string): boolean {
  // Basic CID v0 and v1 validation
  return /^Qm[1-9A-HJ-NP-Za-km-z]{44,}$/.test(cid) || /^[a-z2-7]{59}$/.test(cid);
}

/**
 * Validate metadata structure
 */
export interface NFTMetadata {
  name: string;
  description: string;
  image: string;
  attributes?: Record<string, any>;
}

export function validateNFTMetadata(metadata: any): metadata is NFTMetadata {
  return (
    typeof metadata === 'object' &&
    typeof metadata.name === 'string' &&
    metadata.name.length > 0 &&
    typeof metadata.description === 'string' &&
    typeof metadata.image === 'string' &&
    metadata.image.length > 0
  );
}

/**
 * Sanitize string input (prevent injection)
 */
export function sanitizeString(input: string): string {
  return input
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim();
}

/**
 * Validate and sanitize prompt for AI
 */
export function sanitizePrompt(prompt: string, maxLength: number = 4000): string {
  const sanitized = sanitizeString(prompt);

  if (sanitized.length === 0) {
    throw new Error('Prompt cannot be empty');
  }

  if (sanitized.length > maxLength) {
    return sanitized.slice(0, maxLength);
  }

  return sanitized;
}

/**
 * Validate network chain ID
 */
export function isValidMoonbeamChainId(chainId: number): boolean {
  // Moonbeam: 1284, Moonriver: 1285, Moonbase: 1287
  return [1284, 1285, 1287].includes(chainId);
}

/**
 * Validate gas limit
 */
export function isValidGasLimit(gasLimit: number): boolean {
  return gasLimit >= 21000 && gasLimit <= 15000000;
}

/**
 * Validate token ID
 */
export function isValidTokenId(tokenId: number | string): boolean {
  try {
    const id = typeof tokenId === 'string' ? parseInt(tokenId) : tokenId;
    return !isNaN(id) && id >= 0 && Number.isInteger(id);
  } catch {
    return false;
  }
}
