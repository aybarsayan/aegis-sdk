/**
 * Encoding and decoding utilities for Web3 interactions
 */

import { ethers } from 'ethers';

/**
 * Encode function call data
 */
export function encodeFunctionCall(
  functionSignature: string,
  params: any[]
): string {
  const iface = new ethers.utils.Interface([functionSignature]);
  const functionName = functionSignature.split('(')[0].split(' ').pop()!;
  return iface.encodeFunctionData(functionName, params);
}

/**
 * Decode function result
 */
export function decodeFunctionResult(
  functionSignature: string,
  data: string
): ethers.utils.Result {
  const iface = new ethers.utils.Interface([functionSignature]);
  const functionName = functionSignature.split('(')[0].split(' ').pop()!;
  return iface.decodeFunctionResult(functionName, data);
}

/**
 * Encode uint256 parameter
 */
export function encodeUint256(value: number | string): string {
  return ethers.utils.defaultAbiCoder.encode(['uint256'], [value]);
}

/**
 * Decode uint256 parameter
 */
export function decodeUint256(data: string): ethers.BigNumber {
  const [value] = ethers.utils.defaultAbiCoder.decode(['uint256'], data);
  return value;
}

/**
 * Encode address parameter
 */
export function encodeAddress(address: string): string {
  return ethers.utils.defaultAbiCoder.encode(['address'], [address]);
}

/**
 * Decode address parameter
 */
export function decodeAddress(data: string): string {
  const [address] = ethers.utils.defaultAbiCoder.decode(['address'], data);
  return address;
}

/**
 * Encode string parameter
 */
export function encodeString(value: string): string {
  return ethers.utils.defaultAbiCoder.encode(['string'], [value]);
}

/**
 * Decode string parameter
 */
export function decodeString(data: string): string {
  const [value] = ethers.utils.defaultAbiCoder.decode(['string'], data);
  return value;
}

/**
 * Convert Wei to Ether string
 */
export function weiToEther(wei: ethers.BigNumberish): string {
  return ethers.utils.formatEther(wei);
}

/**
 * Convert Ether to Wei
 */
export function etherToWei(ether: string | number): ethers.BigNumber {
  return ethers.utils.parseEther(ether.toString());
}

/**
 * Convert Gwei to Wei
 */
export function gweiToWei(gwei: string | number): ethers.BigNumber {
  return ethers.utils.parseUnits(gwei.toString(), 'gwei');
}

/**
 * Convert Wei to Gwei string
 */
export function weiToGwei(wei: ethers.BigNumberish): string {
  return ethers.utils.formatUnits(wei, 'gwei');
}

/**
 * Encode packed (for hashing)
 */
export function encodePacked(types: string[], values: any[]): string {
  return ethers.utils.solidityPack(types, values);
}

/**
 * Keccak256 hash
 */
export function keccak256(data: string): string {
  return ethers.utils.keccak256(data);
}

/**
 * Keccak256 hash of string
 */
export function keccak256String(text: string): string {
  return ethers.utils.keccak256(ethers.utils.toUtf8Bytes(text));
}

/**
 * Convert bytes to hex string
 */
export function bytesToHex(bytes: Uint8Array): string {
  return ethers.utils.hexlify(bytes);
}

/**
 * Convert hex string to bytes
 */
export function hexToBytes(hex: string): Uint8Array {
  return ethers.utils.arrayify(hex);
}

/**
 * Encode metadata to JSON string
 */
export function encodeMetadata(metadata: object): string {
  return JSON.stringify(metadata, null, 2);
}

/**
 * Decode metadata from JSON string
 */
export function decodeMetadata<T = any>(json: string): T {
  return JSON.parse(json);
}

/**
 * Create function selector (first 4 bytes of keccak256)
 */
export function getFunctionSelector(signature: string): string {
  const hash = keccak256String(signature);
  return hash.slice(0, 10); // '0x' + 8 chars
}

/**
 * Pad address to 32 bytes (for topics)
 */
export function padAddress(address: string): string {
  const cleaned = address.replace('0x', '');
  return '0x' + cleaned.padStart(64, '0');
}

/**
 * Parse event log
 */
export function parseEventLog(
  eventSignature: string,
  topics: string[],
  data: string
): ethers.utils.LogDescription {
  const iface = new ethers.utils.Interface([eventSignature]);
  return iface.parseLog({ topics, data });
}
