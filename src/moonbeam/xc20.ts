/**
 * Moonbeam XC-20 Token Integration
 *
 * XC-20s are Substrate-based assets that are ERC-20 compatible.
 * They have both a Substrate asset ID and an ERC-20 interface.
 */

import { ethers } from 'ethers';

/**
 * XC-20 Asset Information
 */
export interface XC20Asset {
  assetId: string; // Substrate asset ID
  address: string; // ERC-20 address (0xFFFFFFF...)
  symbol: string;
  name: string;
  decimals: number;
  minBalance?: string;
}

/**
 * Well-known XC-20 assets on Moonbeam networks
 */
export const XC20_ASSETS = {
  moonbeam: {
    // xcDOT (Polkadot)
    xcDOT: {
      assetId: '42259045809535163221576417993425387648',
      address: '0xFfFFfFff1FcaCBd218EDc0EbA20Fc2308C778080',
      symbol: 'xcDOT',
      name: 'Cross-chain DOT',
      decimals: 10,
    },
    // xcACA (Acala)
    xcACA: {
      assetId: '224077081838586484055667086558292981199',
      address: '0xffffFFffa922Fef94566104a6e5A35a4fCDDAA9f',
      symbol: 'xcACA',
      name: 'Cross-chain ACA',
      decimals: 12,
    },
    // xcUSDT (Tether)
    xcUSDT: {
      assetId: '311091173110107856861649819128533077277',
      address: '0xFFFFFFFF7D2B0B761Af01Ca8e25242976ac0aD7D',
      symbol: 'xcUSDT',
      name: 'Cross-chain USDT',
      decimals: 6,
    },
  },
  moonriver: {
    // xcKSM (Kusama)
    xcKSM: {
      assetId: '42259045809535163221576417993425387648',
      address: '0xFfFFfFff1FcaCBd218EDc0EbA20Fc2308C778080',
      symbol: 'xcKSM',
      name: 'Cross-chain KSM',
      decimals: 12,
    },
    // xcKAR (Karura)
    xcKAR: {
      assetId: '108037632009355969774175619782325722643',
      address: '0xFfFFfFff08220AD2E6e157f26eD8bD22A336A0A5',
      symbol: 'xcKAR',
      name: 'Cross-chain KAR',
      decimals: 12,
    },
  },
  moonbase: {
    // xcUNIT (Test token)
    xcUNIT: {
      assetId: '42259045809535163221576417993425387648',
      address: '0xFfFFfFff1FcaCBd218EDc0EbA20Fc2308C778080',
      symbol: 'xcUNIT',
      name: 'Cross-chain UNIT',
      decimals: 12,
    },
  },
};

/**
 * Calculate XC-20 address from asset ID
 *
 * XC-20 addresses are derived from their asset ID:
 * 0xFFFFFFFF + last 8 bytes of asset ID
 */
export function calculateXC20Address(assetId: string | bigint): string {
  const id = typeof assetId === 'string' ? BigInt(assetId) : assetId;

  // Convert to hex and pad to 16 bytes (32 hex chars)
  const idHex = id.toString(16).padStart(32, '0');

  // Take last 8 bytes (16 hex chars)
  const suffix = idHex.slice(-16);

  // Prefix with 0xFFFFFFFF
  return `0xFFFFFFFF${suffix}`;
}

/**
 * Get asset ID from XC-20 address
 */
export function getAssetIdFromAddress(address: string): string {
  if (!address.toLowerCase().startsWith('0xffffffff')) {
    throw new Error('Not a valid XC-20 address');
  }

  // Get the suffix (last 16 hex chars after 0xFFFFFFFF)
  const suffix = address.slice(10); // Skip '0xFFFFFFFF'

  // Convert to BigInt
  const assetId = BigInt('0x' + suffix);

  return assetId.toString();
}

/**
 * XC-20 Token Manager
 */
export class XC20Manager {
  private provider: ethers.providers.Provider;
  private network: 'moonbeam' | 'moonriver' | 'moonbase';

  // ERC-20 ABI for XC-20 tokens
  private static readonly ERC20_ABI = [
    'function name() view returns (string)',
    'function symbol() view returns (string)',
    'function decimals() view returns (uint8)',
    'function totalSupply() view returns (uint256)',
    'function balanceOf(address) view returns (uint256)',
    'function transfer(address to, uint256 amount) returns (bool)',
    'function allowance(address owner, address spender) view returns (uint256)',
    'function approve(address spender, uint256 amount) returns (bool)',
    'function transferFrom(address from, address to, uint256 amount) returns (bool)',
  ];

  constructor(
    provider: ethers.providers.Provider,
    network: 'moonbeam' | 'moonriver' | 'moonbase'
  ) {
    this.provider = provider;
    this.network = network;
  }

  /**
   * Get XC-20 token contract instance
   */
  getTokenContract(assetIdOrAddress: string): ethers.Contract {
    let address: string;

    // Check if it's already an address
    if (assetIdOrAddress.startsWith('0x')) {
      address = assetIdOrAddress;
    } else {
      // Calculate address from asset ID
      address = calculateXC20Address(assetIdOrAddress);
    }

    return new ethers.Contract(address, XC20Manager.ERC20_ABI, this.provider);
  }

  /**
   * Get token balance
   */
  async getBalance(
    tokenAddressOrId: string,
    account: string
  ): Promise<ethers.BigNumber> {
    const contract = this.getTokenContract(tokenAddressOrId);
    return await contract.balanceOf(account);
  }

  /**
   * Get token info
   */
  async getTokenInfo(tokenAddressOrId: string): Promise<{
    name: string;
    symbol: string;
    decimals: number;
    totalSupply: ethers.BigNumber;
  }> {
    const contract = this.getTokenContract(tokenAddressOrId);

    const [name, symbol, decimals, totalSupply] = await Promise.all([
      contract.name(),
      contract.symbol(),
      contract.decimals(),
      contract.totalSupply(),
    ]);

    return { name, symbol, decimals, totalSupply };
  }

  /**
   * Transfer XC-20 tokens
   */
  async transfer(
    tokenAddressOrId: string,
    to: string,
    amount: ethers.BigNumberish,
    signer: ethers.Signer
  ): Promise<ethers.ContractTransaction> {
    const contract = this.getTokenContract(tokenAddressOrId).connect(signer);
    return await contract.transfer(to, amount);
  }

  /**
   * Approve XC-20 token spending
   */
  async approve(
    tokenAddressOrId: string,
    spender: string,
    amount: ethers.BigNumberish,
    signer: ethers.Signer
  ): Promise<ethers.ContractTransaction> {
    const contract = this.getTokenContract(tokenAddressOrId).connect(signer);
    return await contract.approve(spender, amount);
  }

  /**
   * Get allowance
   */
  async getAllowance(
    tokenAddressOrId: string,
    owner: string,
    spender: string
  ): Promise<ethers.BigNumber> {
    const contract = this.getTokenContract(tokenAddressOrId);
    return await contract.allowance(owner, spender);
  }

  /**
   * Get all known XC-20 assets for current network
   */
  getKnownAssets(): Record<string, XC20Asset> {
    return XC20_ASSETS[this.network];
  }

  /**
   * Get specific known asset
   */
  getKnownAsset(symbol: string): XC20Asset | undefined {
    return XC20_ASSETS[this.network][symbol];
  }

  /**
   * Check if address is an XC-20 token
   */
  static isXC20Address(address: string): boolean {
    return address.toLowerCase().startsWith('0xffffffff');
  }

  /**
   * Format XC-20 amount for display
   */
  formatAmount(amount: ethers.BigNumberish, decimals: number): string {
    return ethers.utils.formatUnits(amount, decimals);
  }

  /**
   * Parse XC-20 amount from string
   */
  parseAmount(amount: string, decimals: number): ethers.BigNumber {
    return ethers.utils.parseUnits(amount, decimals);
  }

  /**
   * Get XC-20 token balance with formatted output
   */
  async getBalanceFormatted(
    tokenAddressOrId: string,
    account: string
  ): Promise<string> {
    const balance = await this.getBalance(tokenAddressOrId, account);
    const info = await this.getTokenInfo(tokenAddressOrId);
    return this.formatAmount(balance, info.decimals);
  }
}

/**
 * Helper function to create XC20Manager instance
 */
export function createXC20Manager(
  provider: ethers.providers.Provider,
  network: 'moonbeam' | 'moonriver' | 'moonbase'
): XC20Manager {
  return new XC20Manager(provider, network);
}

/**
 * Batch transfer multiple XC-20 tokens
 */
export async function batchTransferXC20(
  manager: XC20Manager,
  transfers: Array<{
    token: string;
    to: string;
    amount: ethers.BigNumberish;
  }>,
  signer: ethers.Signer
): Promise<ethers.ContractTransaction[]> {
  const txs: ethers.ContractTransaction[] = [];

  for (const transfer of transfers) {
    const tx = await manager.transfer(
      transfer.token,
      transfer.to,
      transfer.amount,
      signer
    );
    txs.push(tx);
  }

  return txs;
}

/**
 * Get multiple token balances
 */
export async function getMultipleBalances(
  manager: XC20Manager,
  tokens: string[],
  account: string
): Promise<Map<string, ethers.BigNumber>> {
  const balances = new Map<string, ethers.BigNumber>();

  await Promise.all(
    tokens.map(async (token) => {
      const balance = await manager.getBalance(token, account);
      balances.set(token, balance);
    })
  );

  return balances;
}

export default XC20Manager;
