/**
 * @fileoverview Aegis SDK - AI-Powered Web3 Game Development Kit for Moonbeam
 * @version 1.0.0
 * @author Aybars Ayan
 */

// Core modules
export * from './ai';
export * from './dnft';
export * from './economy';
export * from './analytics';

// Moonbeam-specific modules
export * from './moonbeam';

// Main SDK class
import { ethers } from 'ethers';
import { AegisAI, AIProviderConfig, ChainlinkFunctionsConfig } from './ai';
import { DNFTManager, DNFTConfig } from './dnft';
import { EconomyManager, EconomyConfig } from './economy';
import { AnalyticsManager } from './analytics';

export interface AegisSDKConfig {
  provider: ethers.providers.Provider;
  signer?: ethers.Signer;
  contracts: {
    dnft?: string;
    economy?: string;
  };
  ai?: {
    provider: AIProviderConfig;
    chainlink?: ChainlinkFunctionsConfig;
  };
}

/**
 * Main Aegis SDK class
 * Provides unified access to all SDK modules
 */
export class AegisSDK {
  public provider: ethers.providers.Provider;
  public signer?: ethers.Signer;
  public ai?: AegisAI;
  public dnft?: DNFTManager;
  public economy?: EconomyManager;
  public analytics: AnalyticsManager;

  constructor(config: AegisSDKConfig) {
    this.provider = config.provider;
    this.signer = config.signer;

    // Initialize AI module if configured
    if (config.ai) {
      this.ai = new AegisAI(
        config.ai.provider,
        config.ai.chainlink,
        config.provider,
        config.signer
      );
    }

    // Initialize dNFT module if contract address provided
    if (config.contracts.dnft) {
      this.dnft = new DNFTManager({
        contractAddress: config.contracts.dnft,
        provider: config.provider,
        signer: config.signer,
      });
    }

    // Initialize economy module if contract address provided
    if (config.contracts.economy) {
      this.economy = new EconomyManager({
        contractAddress: config.contracts.economy,
        provider: config.provider,
        signer: config.signer,
      });
    }

    // Always initialize analytics
    this.analytics = new AnalyticsManager(config.provider);

    // Register contracts for analytics
    if (config.contracts.dnft) {
      this.analytics.registerContract('dnft', config.contracts.dnft, []);
    }
    if (config.contracts.economy) {
      this.analytics.registerContract('economy', config.contracts.economy, []);
    }
  }

  /**
   * Connect a signer to the SDK
   * @param signer - Ethers signer
   */
  connectSigner(signer: ethers.Signer): void {
    this.signer = signer;

    // Reconnect modules with new signer
    if (this.dnft) {
      this.dnft = new DNFTManager({
        contractAddress: this.dnft['contract'].address,
        provider: this.provider,
        signer: signer,
      });
    }

    if (this.economy) {
      this.economy = new EconomyManager({
        contractAddress: this.economy['contract'].address,
        provider: this.provider,
        signer: signer,
      });
    }
  }

  /**
   * Get the current network information
   * @returns Network information
   */
  async getNetwork(): Promise<ethers.providers.Network> {
    return this.provider.getNetwork();
  }

  /**
   * Check if connected to Moonbeam network
   * @returns True if connected to Moonbeam
   */
  async isMoonbeam(): Promise<boolean> {
    const network = await this.getNetwork();
    // Moonbeam mainnet: 1284, Moonriver: 1285, Moonbase Alpha: 1287
    return [1284, 1285, 1287].includes(network.chainId);
  }

  /**
   * Get SDK version
   * @returns Version string
   */
  static getVersion(): string {
    return '1.0.0';
  }
}

/**
 * Create an Aegis SDK instance with default Moonbeam configuration
 * @param privateKey - Private key or mnemonic
 * @param network - Network name (moonbeam, moonriver, moonbase)
 * @param contracts - Contract addresses
 * @returns Aegis SDK instance
 */
export async function createAegisSDK(
  privateKey: string,
  network: 'moonbeam' | 'moonriver' | 'moonbase' = 'moonbase',
  contracts: { dnft?: string; economy?: string } = {}
): Promise<AegisSDK> {
  const rpcUrls = {
    moonbeam: 'https://rpc.api.moonbeam.network',
    moonriver: 'https://rpc.api.moonriver.moonbeam.network',
    moonbase: 'https://rpc.api.moonbase.moonbeam.network',
  };

  const provider = new ethers.providers.JsonRpcProvider(rpcUrls[network]);
  const signer = new ethers.Wallet(privateKey, provider);

  return new AegisSDK({
    provider,
    signer,
    contracts,
  });
}

// Export default
export default AegisSDK;
