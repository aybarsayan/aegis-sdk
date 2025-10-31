/**
 * @fileoverview Game Economy Manager for Aegis SDK
 * Manages in-game tokens, balancing, and economic analytics
 */

import { ethers } from 'ethers';

export interface EconomyConfig {
  contractAddress: string;
  provider: ethers.providers.Provider;
  signer?: ethers.Signer;
}

export interface EconomicMetrics {
  circulatingSupply: ethers.BigNumber;
  maxSupply: ethers.BigNumber;
  utilizationRate: number;
  velocityRate: number;
  dropRateMultiplier: number;
  craftingCostMultiplier: number;
  inflationRate: number;
}

export interface PlayerEconomicStats {
  level: number;
  totalEarned: ethers.BigNumber;
  totalSpent: ethers.BigNumber;
  currentBalance: ethers.BigNumber;
}

export interface ItemEconomicData {
  itemId: number;
  dropRate: number;
  craftingCost: ethers.BigNumber;
  effectiveDropRate: number;
  effectiveCraftingCost: ethers.BigNumber;
}

/**
 * Economy Manager class
 */
export class EconomyManager {
  private contract: ethers.Contract;
  private provider: ethers.providers.Provider;
  private signer?: ethers.Signer;

  // AegisGameEconomy contract ABI
  private readonly ECONOMY_ABI = [
    'function totalSupply() external view returns (uint256)',
    'function balanceOf(address account) external view returns (uint256)',
    'function economicConfig() external view returns (tuple(uint256 dropRateMultiplier, uint256 craftingCostMultiplier, uint256 inflationRate, uint256 maxSupply, bool dynamicBalancingEnabled))',
    'function itemDropRates(uint256 itemId) external view returns (uint256)',
    'function craftingCosts(uint256 itemId) external view returns (uint256)',
    'function playerLevel(address player) external view returns (uint256)',
    'function totalEarned(address player) external view returns (uint256)',
    'function totalSpent(address player) external view returns (uint256)',
    'function getEffectiveDropRate(uint256 itemId) external view returns (uint256)',
    'function getEffectiveCraftingCost(uint256 itemId) external view returns (uint256)',
    'function getPlayerStats(address player) external view returns (uint256 level, uint256 earned, uint256 spent, uint256 balance)',
    'function getEconomyHealth() external view returns (uint256 circulatingSupply, uint256 utilizationRate, uint256 velocityRate)',
    'function mintReward(address to, uint256 amount, string memory reason) external',
    'function burnTokens(address from, uint256 amount, string memory reason) external',
    'function updateEconomicConfig(uint256 dropRateMultiplier, uint256 craftingCostMultiplier, uint256 inflationRate) external',
    'function setItemDropRate(uint256 itemId, uint256 dropRate) external',
    'function setCraftingCost(uint256 itemId, uint256 cost) external',
    'function applyAIBalancing(uint256 newDropRateMultiplier, uint256 newCraftingCostMultiplier) external',
    'event EconomicConfigUpdated(uint256 dropRateMultiplier, uint256 craftingCostMultiplier, uint256 inflationRate)',
    'event ItemDropRateUpdated(uint256 indexed itemId, uint256 newRate)',
    'event CraftingCostUpdated(uint256 indexed itemId, uint256 newCost)',
    'event TokensMinted(address indexed to, uint256 amount, string reason)',
    'event TokensBurned(address indexed from, uint256 amount, string reason)',
  ];

  constructor(config: EconomyConfig) {
    this.provider = config.provider;
    this.signer = config.signer;

    this.contract = new ethers.Contract(
      config.contractAddress,
      this.ECONOMY_ABI,
      config.signer || config.provider
    );
  }

  /**
   * Get token balance for an address
   * @param address - Wallet address
   * @returns Token balance
   */
  async getBalance(address: string): Promise<ethers.BigNumber> {
    return this.contract.balanceOf(address);
  }

  /**
   * Get total circulating supply
   * @returns Total supply
   */
  async getTotalSupply(): Promise<ethers.BigNumber> {
    return this.contract.totalSupply();
  }

  /**
   * Get economic configuration
   * @returns Economic configuration
   */
  async getEconomicConfig(): Promise<{
    dropRateMultiplier: number;
    craftingCostMultiplier: number;
    inflationRate: number;
    maxSupply: ethers.BigNumber;
    dynamicBalancingEnabled: boolean;
  }> {
    const config = await this.contract.economicConfig();
    return {
      dropRateMultiplier: config.dropRateMultiplier.toNumber(),
      craftingCostMultiplier: config.craftingCostMultiplier.toNumber(),
      inflationRate: config.inflationRate.toNumber(),
      maxSupply: config.maxSupply,
      dynamicBalancingEnabled: config.dynamicBalancingEnabled,
    };
  }

  /**
   * Get economy health metrics
   * @returns Economic metrics
   */
  async getEconomyHealth(): Promise<EconomicMetrics> {
    const [circulatingSupply, utilizationRate, velocityRate] =
      await this.contract.getEconomyHealth();

    const config = await this.getEconomicConfig();

    return {
      circulatingSupply,
      maxSupply: config.maxSupply,
      utilizationRate: utilizationRate.toNumber() / 100, // Convert from basis points
      velocityRate: velocityRate.toNumber() / 100,
      dropRateMultiplier: config.dropRateMultiplier / 10000,
      craftingCostMultiplier: config.craftingCostMultiplier / 10000,
      inflationRate: config.inflationRate / 10000,
    };
  }

  /**
   * Get player economic statistics
   * @param playerAddress - Player wallet address
   * @returns Player stats
   */
  async getPlayerStats(playerAddress: string): Promise<PlayerEconomicStats> {
    const [level, earned, spent, balance] = await this.contract.getPlayerStats(
      playerAddress
    );

    return {
      level: level.toNumber(),
      totalEarned: earned,
      totalSpent: spent,
      currentBalance: balance,
    };
  }

  /**
   * Get item economic data
   * @param itemId - Item ID
   * @returns Item economic data
   */
  async getItemData(itemId: number): Promise<ItemEconomicData> {
    const [dropRate, craftingCost, effectiveDropRate, effectiveCraftingCost] =
      await Promise.all([
        this.contract.itemDropRates(itemId),
        this.contract.craftingCosts(itemId),
        this.contract.getEffectiveDropRate(itemId),
        this.contract.getEffectiveCraftingCost(itemId),
      ]);

    return {
      itemId,
      dropRate: dropRate.toNumber(),
      craftingCost,
      effectiveDropRate: effectiveDropRate.toNumber(),
      effectiveCraftingCost,
    };
  }

  /**
   * Mint reward tokens to a player
   * @param toAddress - Recipient address
   * @param amount - Amount to mint
   * @param reason - Reason for minting
   * @returns Transaction receipt
   */
  async mintReward(
    toAddress: string,
    amount: ethers.BigNumber,
    reason: string
  ): Promise<ethers.ContractReceipt> {
    if (!this.signer) {
      throw new Error('Signer required for minting rewards');
    }

    const tx = await this.contract.mintReward(toAddress, amount, reason);
    return tx.wait();
  }

  /**
   * Burn tokens (e.g., for crafting)
   * @param fromAddress - Address to burn from
   * @param amount - Amount to burn
   * @param reason - Reason for burning
   * @returns Transaction receipt
   */
  async burnTokens(
    fromAddress: string,
    amount: ethers.BigNumber,
    reason: string
  ): Promise<ethers.ContractReceipt> {
    if (!this.signer) {
      throw new Error('Signer required for burning tokens');
    }

    const tx = await this.contract.burnTokens(fromAddress, amount, reason);
    return tx.wait();
  }

  /**
   * Update economic configuration
   * @param dropRateMultiplier - New drop rate multiplier (basis points, 10000 = 100%)
   * @param craftingCostMultiplier - New crafting cost multiplier (basis points)
   * @param inflationRate - New inflation rate (basis points)
   * @returns Transaction receipt
   */
  async updateEconomicConfig(
    dropRateMultiplier: number,
    craftingCostMultiplier: number,
    inflationRate: number
  ): Promise<ethers.ContractReceipt> {
    if (!this.signer) {
      throw new Error('Signer required for updating config');
    }

    const tx = await this.contract.updateEconomicConfig(
      dropRateMultiplier,
      craftingCostMultiplier,
      inflationRate
    );
    return tx.wait();
  }

  /**
   * Set item drop rate
   * @param itemId - Item ID
   * @param dropRate - Drop rate (basis points, 10000 = 100%)
   * @returns Transaction receipt
   */
  async setItemDropRate(
    itemId: number,
    dropRate: number
  ): Promise<ethers.ContractReceipt> {
    if (!this.signer) {
      throw new Error('Signer required for setting drop rate');
    }

    const tx = await this.contract.setItemDropRate(itemId, dropRate);
    return tx.wait();
  }

  /**
   * Set item crafting cost
   * @param itemId - Item ID
   * @param cost - Crafting cost in tokens
   * @returns Transaction receipt
   */
  async setCraftingCost(
    itemId: number,
    cost: ethers.BigNumber
  ): Promise<ethers.ContractReceipt> {
    if (!this.signer) {
      throw new Error('Signer required for setting crafting cost');
    }

    const tx = await this.contract.setCraftingCost(itemId, cost);
    return tx.wait();
  }

  /**
   * Apply AI-driven economic balancing
   * @param newDropRateMultiplier - New drop rate multiplier
   * @param newCraftingCostMultiplier - New crafting cost multiplier
   * @returns Transaction receipt
   */
  async applyAIBalancing(
    newDropRateMultiplier: number,
    newCraftingCostMultiplier: number
  ): Promise<ethers.ContractReceipt> {
    if (!this.signer) {
      throw new Error('Signer required for applying AI balancing');
    }

    const tx = await this.contract.applyAIBalancing(
      newDropRateMultiplier,
      newCraftingCostMultiplier
    );
    return tx.wait();
  }

  /**
   * Analyze economy and suggest balancing adjustments
   * @returns Suggested adjustments
   */
  async analyzeAndSuggestBalancing(): Promise<{
    currentHealth: EconomicMetrics;
    suggestions: {
      dropRateMultiplier: number;
      craftingCostMultiplier: number;
      reasoning: string;
    };
  }> {
    const health = await this.getEconomyHealth();

    // Simple balancing algorithm
    let dropRateMultiplier = 10000; // 100%
    let craftingCostMultiplier = 10000; // 100%
    let reasoning = 'Economy is balanced';

    // If utilization is too high (>80%), reduce drop rates and increase crafting costs
    if (health.utilizationRate > 0.8) {
      dropRateMultiplier = 8000; // 80%
      craftingCostMultiplier = 12000; // 120%
      reasoning = 'High token utilization detected. Reducing drop rates and increasing crafting costs to control inflation.';
    }

    // If utilization is too low (<30%), increase drop rates and decrease crafting costs
    if (health.utilizationRate < 0.3) {
      dropRateMultiplier = 12000; // 120%
      craftingCostMultiplier = 8000; // 80%
      reasoning = 'Low token utilization detected. Increasing drop rates and reducing crafting costs to stimulate economy.';
    }

    return {
      currentHealth: health,
      suggestions: {
        dropRateMultiplier,
        craftingCostMultiplier,
        reasoning,
      },
    };
  }

  /**
   * Listen for economy events
   * @param eventName - Event name
   * @param callback - Callback function
   */
  on(
    eventName:
      | 'EconomicConfigUpdated'
      | 'ItemDropRateUpdated'
      | 'CraftingCostUpdated'
      | 'TokensMinted'
      | 'TokensBurned',
    callback: (...args: any[]) => void
  ): void {
    this.contract.on(eventName, callback);
  }

  /**
   * Remove event listener
   * @param eventName - Event name
   * @param callback - Callback function
   */
  off(
    eventName:
      | 'EconomicConfigUpdated'
      | 'ItemDropRateUpdated'
      | 'CraftingCostUpdated'
      | 'TokensMinted'
      | 'TokensBurned',
    callback: (...args: any[]) => void
  ): void {
    this.contract.off(eventName, callback);
  }

  /**
   * Format token amount for display
   * @param amount - Token amount in wei
   * @param decimals - Token decimals (default: 18)
   * @returns Formatted string
   */
  static formatTokenAmount(
    amount: ethers.BigNumber,
    decimals: number = 18
  ): string {
    return ethers.utils.formatUnits(amount, decimals);
  }

  /**
   * Parse token amount from string
   * @param amount - Token amount string
   * @param decimals - Token decimals (default: 18)
   * @returns BigNumber
   */
  static parseTokenAmount(
    amount: string,
    decimals: number = 18
  ): ethers.BigNumber {
    return ethers.utils.parseUnits(amount, decimals);
  }
}
