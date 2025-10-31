/**
 * Moonbeam Gas Price Oracle
 *
 * Provides gas price recommendations specific to Moonbeam networks,
 * considering network congestion and priority fees.
 */

import { ethers } from 'ethers';

/**
 * Gas price recommendation levels
 */
export interface GasPriceRecommendation {
  slow: ethers.BigNumber; // Low priority
  standard: ethers.BigNumber; // Normal priority
  fast: ethers.BigNumber; // High priority
  instant: ethers.BigNumber; // Immediate inclusion
  baseFee?: ethers.BigNumber; // EIP-1559 base fee
  maxPriorityFee?: ethers.BigNumber; // EIP-1559 priority fee
}

/**
 * EIP-1559 transaction parameters
 */
export interface EIP1559Params {
  maxFeePerGas: ethers.BigNumber;
  maxPriorityFeePerGas: ethers.BigNumber;
  baseFee: ethers.BigNumber;
}

/**
 * Gas estimation result
 */
export interface GasEstimation {
  gasLimit: ethers.BigNumber;
  gasPrice: ethers.BigNumber;
  estimatedCost: ethers.BigNumber;
  estimatedCostFormatted: string;
}

/**
 * Moonbeam Gas Oracle
 */
export class MoonbeamGasOracle {
  private provider: ethers.providers.Provider;
  private network: 'moonbeam' | 'moonriver' | 'moonbase';

  // Network-specific multipliers for gas price recommendations
  private static readonly MULTIPLIERS = {
    slow: 0.8,
    standard: 1.0,
    fast: 1.2,
    instant: 1.5,
  };

  // Minimum gas prices (in Gwei) for each network
  private static readonly MIN_GAS_PRICES = {
    moonbeam: 100, // 100 Gwei
    moonriver: 1, // 1 Gwei
    moonbase: 1, // 1 Gwei (testnet)
  };

  // Priority fee recommendations (in Gwei)
  private static readonly PRIORITY_FEES = {
    moonbeam: {
      slow: 1,
      standard: 2,
      fast: 3,
      instant: 5,
    },
    moonriver: {
      slow: 0.5,
      standard: 1,
      fast: 2,
      instant: 3,
    },
    moonbase: {
      slow: 0.1,
      standard: 0.5,
      fast: 1,
      instant: 2,
    },
  };

  constructor(
    provider: ethers.providers.Provider,
    network: 'moonbeam' | 'moonriver' | 'moonbase'
  ) {
    this.provider = provider;
    this.network = network;
  }

  /**
   * Get current gas price from the network
   */
  async getCurrentGasPrice(): Promise<ethers.BigNumber> {
    const gasPrice = await this.provider.getGasPrice();

    // Ensure minimum gas price
    const minGasPrice = ethers.utils.parseUnits(
      MoonbeamGasOracle.MIN_GAS_PRICES[this.network].toString(),
      'gwei'
    );

    return gasPrice.lt(minGasPrice) ? minGasPrice : gasPrice;
  }

  /**
   * Get gas price recommendations
   */
  async getGasPriceRecommendations(): Promise<GasPriceRecommendation> {
    const currentGasPrice = await this.getCurrentGasPrice();

    return {
      slow: currentGasPrice
        .mul(Math.floor(MoonbeamGasOracle.MULTIPLIERS.slow * 100))
        .div(100),
      standard: currentGasPrice,
      fast: currentGasPrice
        .mul(Math.floor(MoonbeamGasOracle.MULTIPLIERS.fast * 100))
        .div(100),
      instant: currentGasPrice
        .mul(Math.floor(MoonbeamGasOracle.MULTIPLIERS.instant * 100))
        .div(100),
    };
  }

  /**
   * Get EIP-1559 parameters
   */
  async getEIP1559Params(
    priority: 'slow' | 'standard' | 'fast' | 'instant' = 'standard'
  ): Promise<EIP1559Params> {
    const feeData = await this.provider.getFeeData();

    if (!feeData.maxFeePerGas || !feeData.maxPriorityFeePerGas) {
      throw new Error('EIP-1559 not supported on this network');
    }

    const baseFee = feeData.lastBaseFeePerGas || ethers.BigNumber.from(0);

    // Get recommended priority fee for the network
    const priorityFeeGwei =
      MoonbeamGasOracle.PRIORITY_FEES[this.network][priority];
    const maxPriorityFeePerGas = ethers.utils.parseUnits(
      priorityFeeGwei.toString(),
      'gwei'
    );

    // Calculate maxFeePerGas: baseFee * 2 + priorityFee
    const maxFeePerGas = baseFee.mul(2).add(maxPriorityFeePerGas);

    return {
      maxFeePerGas,
      maxPriorityFeePerGas,
      baseFee,
    };
  }

  /**
   * Estimate gas for a transaction
   */
  async estimateGas(
    transaction: ethers.providers.TransactionRequest
  ): Promise<GasEstimation> {
    const [gasLimit, gasPrice] = await Promise.all([
      this.provider.estimateGas(transaction),
      this.getCurrentGasPrice(),
    ]);

    // Add 20% buffer to gas limit for safety
    const bufferedGasLimit = gasLimit.mul(120).div(100);

    const estimatedCost = bufferedGasLimit.mul(gasPrice);

    return {
      gasLimit: bufferedGasLimit,
      gasPrice,
      estimatedCost,
      estimatedCostFormatted: ethers.utils.formatEther(estimatedCost),
    };
  }

  /**
   * Estimate gas with EIP-1559
   */
  async estimateGasEIP1559(
    transaction: ethers.providers.TransactionRequest,
    priority: 'slow' | 'standard' | 'fast' | 'instant' = 'standard'
  ): Promise<GasEstimation & EIP1559Params> {
    const gasLimit = await this.provider.estimateGas(transaction);
    const bufferedGasLimit = gasLimit.mul(120).div(100);

    const eip1559Params = await this.getEIP1559Params(priority);

    const estimatedCost = bufferedGasLimit.mul(eip1559Params.maxFeePerGas);

    return {
      gasLimit: bufferedGasLimit,
      gasPrice: eip1559Params.maxFeePerGas,
      estimatedCost,
      estimatedCostFormatted: ethers.utils.formatEther(estimatedCost),
      ...eip1559Params,
    };
  }

  /**
   * Get gas price in Gwei for display
   */
  async getGasPriceGwei(): Promise<string> {
    const gasPrice = await this.getCurrentGasPrice();
    return ethers.utils.formatUnits(gasPrice, 'gwei');
  }

  /**
   * Calculate transaction cost
   */
  calculateTransactionCost(
    gasLimit: ethers.BigNumberish,
    gasPrice: ethers.BigNumberish
  ): {
    cost: ethers.BigNumber;
    costFormatted: string;
    costGwei: string;
  } {
    const cost = ethers.BigNumber.from(gasLimit).mul(gasPrice);

    return {
      cost,
      costFormatted: ethers.utils.formatEther(cost),
      costGwei: ethers.utils.formatUnits(cost, 'gwei'),
    };
  }

  /**
   * Wait for gas price to drop below threshold
   */
  async waitForGasPrice(
    maxGasPriceGwei: number,
    checkIntervalMs: number = 30000,
    timeoutMs: number = 300000
  ): Promise<ethers.BigNumber> {
    const maxGasPrice = ethers.utils.parseUnits(maxGasPriceGwei.toString(), 'gwei');
    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs) {
      const currentGasPrice = await this.getCurrentGasPrice();

      if (currentGasPrice.lte(maxGasPrice)) {
        return currentGasPrice;
      }

      // Wait before checking again
      await new Promise((resolve) => setTimeout(resolve, checkIntervalMs));
    }

    throw new Error(
      `Gas price did not drop below ${maxGasPriceGwei} Gwei within timeout`
    );
  }

  /**
   * Get historical gas prices (last N blocks)
   */
  async getHistoricalGasPrices(
    blockCount: number = 10
  ): Promise<ethers.BigNumber[]> {
    const currentBlock = await this.provider.getBlockNumber();
    const prices: ethers.BigNumber[] = [];

    for (let i = 0; i < blockCount; i++) {
      const block = await this.provider.getBlock(currentBlock - i);
      if (block.baseFeePerGas) {
        prices.push(block.baseFeePerGas);
      }
    }

    return prices;
  }

  /**
   * Get average gas price from historical data
   */
  async getAverageGasPrice(blockCount: number = 10): Promise<ethers.BigNumber> {
    const prices = await this.getHistoricalGasPrices(blockCount);

    if (prices.length === 0) {
      return await this.getCurrentGasPrice();
    }

    const sum = prices.reduce((acc, price) => acc.add(price), ethers.BigNumber.from(0));
    return sum.div(prices.length);
  }

  /**
   * Predict optimal gas price based on network activity
   */
  async predictOptimalGasPrice(): Promise<{
    recommended: ethers.BigNumber;
    confidence: 'low' | 'medium' | 'high';
    reasons: string[];
  }> {
    const [currentGasPrice, averageGasPrice, recommendations] = await Promise.all([
      this.getCurrentGasPrice(),
      this.getAverageGasPrice(),
      this.getGasPriceRecommendations(),
    ]);

    const reasons: string[] = [];
    let confidence: 'low' | 'medium' | 'high' = 'medium';

    // Compare current to average
    if (currentGasPrice.gt(averageGasPrice.mul(120).div(100))) {
      reasons.push('Network is currently congested');
      confidence = 'low';
    } else if (currentGasPrice.lt(averageGasPrice.mul(80).div(100))) {
      reasons.push('Network is currently less congested');
      confidence = 'high';
    } else {
      reasons.push('Network congestion is stable');
    }

    return {
      recommended: recommendations.standard,
      confidence,
      reasons,
    };
  }

  /**
   * Format gas price for display
   */
  static formatGasPrice(gasPrice: ethers.BigNumberish): {
    wei: string;
    gwei: string;
    eth: string;
  } {
    const bn = ethers.BigNumber.from(gasPrice);
    return {
      wei: bn.toString(),
      gwei: ethers.utils.formatUnits(bn, 'gwei'),
      eth: ethers.utils.formatEther(bn),
    };
  }
}

/**
 * Helper function to create gas oracle instance
 */
export function createGasOracle(
  provider: ethers.providers.Provider,
  network: 'moonbeam' | 'moonriver' | 'moonbase'
): MoonbeamGasOracle {
  return new MoonbeamGasOracle(provider, network);
}

export default MoonbeamGasOracle;
