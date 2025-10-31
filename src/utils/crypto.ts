/**
 * Cryptographic utilities
 */

import { ethers } from 'ethers';

/**
 * Generate random private key
 */
export function generatePrivateKey(): string {
  const wallet = ethers.Wallet.createRandom();
  return wallet.privateKey;
}

/**
 * Derive address from private key
 */
export function privateKeyToAddress(privateKey: string): string {
  const wallet = new ethers.Wallet(privateKey);
  return wallet.address;
}

/**
 * Sign message with private key
 */
export async function signMessage(privateKey: string, message: string): Promise<string> {
  const wallet = new ethers.Wallet(privateKey);
  return await wallet.signMessage(message);
}

/**
 * Verify message signature
 */
export function verifyMessage(message: string, signature: string): string {
  return ethers.utils.verifyMessage(message, signature);
}

/**
 * Hash message (EIP-191)
 */
export function hashMessage(message: string): string {
  return ethers.utils.hashMessage(message);
}

/**
 * Generate random bytes
 */
export function randomBytes(length: number): Uint8Array {
  return ethers.utils.randomBytes(length);
}

/**
 * Generate random hex string
 */
export function randomHex(length: number): string {
  return ethers.utils.hexlify(randomBytes(length));
}

/**
 * Encrypt data (simple XOR - NOT for production secrets)
 * For production, use proper encryption libraries
 */
export function simpleEncrypt(data: string, key: string): string {
  const keyHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes(key));
  const keyBytes = ethers.utils.arrayify(keyHash);

  const dataBytes = ethers.utils.toUtf8Bytes(data);
  const encrypted = new Uint8Array(dataBytes.length);

  for (let i = 0; i < dataBytes.length; i++) {
    encrypted[i] = dataBytes[i] ^ keyBytes[i % keyBytes.length];
  }

  return ethers.utils.hexlify(encrypted);
}

/**
 * Decrypt data (simple XOR - NOT for production secrets)
 */
export function simpleDecrypt(encryptedHex: string, key: string): string {
  const keyHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes(key));
  const keyBytes = ethers.utils.arrayify(keyHash);

  const encryptedBytes = ethers.utils.arrayify(encryptedHex);
  const decrypted = new Uint8Array(encryptedBytes.length);

  for (let i = 0; i < encryptedBytes.length; i++) {
    decrypted[i] = encryptedBytes[i] ^ keyBytes[i % keyBytes.length];
  }

  return ethers.utils.toUtf8String(decrypted);
}

/**
 * Generate deterministic salt from inputs
 */
export function generateSalt(inputs: string[]): string {
  const packed = ethers.utils.solidityPack(
    inputs.map(() => 'string'),
    inputs
  );
  return ethers.utils.keccak256(packed);
}

/**
 * Create typed data hash (EIP-712)
 */
export function hashTypedData(
  domain: ethers.TypedDataDomain,
  types: Record<string, ethers.TypedDataField[]>,
  value: Record<string, any>
): string {
  return ethers.utils._TypedDataEncoder.hash(domain, types, value);
}

/**
 * Sign typed data (EIP-712)
 */
export async function signTypedData(
  privateKey: string,
  domain: ethers.TypedDataDomain,
  types: Record<string, ethers.TypedDataField[]>,
  value: Record<string, any>
): Promise<string> {
  const wallet = new ethers.Wallet(privateKey);
  return await wallet._signTypedData(domain, types, value);
}

/**
 * Recover address from typed data signature
 */
export function recoverTypedData(
  domain: ethers.TypedDataDomain,
  types: Record<string, ethers.TypedDataField[]>,
  value: Record<string, any>,
  signature: string
): string {
  return ethers.utils.verifyTypedData(domain, types, value, signature);
}

/**
 * Generate UUID v4
 */
export function generateUUID(): string {
  const bytes = randomBytes(16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // Version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variant

  const hex = ethers.utils.hexlify(bytes).slice(2);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}
