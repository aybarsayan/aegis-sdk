/**
 * @fileoverview AI module exports for Aegis SDK
 */

export * from './AIProvider';
export * from './ChainlinkFunctions';

import { createAIProvider, AIProviderConfig, AIPromptRequest } from './AIProvider';
import { ChainlinkFunctionsClient, ChainlinkFunctionsConfig } from './ChainlinkFunctions';
import { ethers } from 'ethers';

/**
 * Main AI integration class for Aegis SDK
 */
export class AegisAI {
  private aiProvider: ReturnType<typeof createAIProvider>;
  private chainlinkClient?: ChainlinkFunctionsClient;

  constructor(
    aiConfig: AIProviderConfig,
    chainlinkConfig?: ChainlinkFunctionsConfig,
    provider?: ethers.providers.Provider,
    signer?: ethers.Signer
  ) {
    this.aiProvider = createAIProvider(aiConfig);

    if (chainlinkConfig && provider && signer) {
      this.chainlinkClient = new ChainlinkFunctionsClient(
        provider,
        signer,
        chainlinkConfig
      );
    }
  }

  /**
   * Generate AI response off-chain
   * @param request - AI prompt request
   * @returns AI response
   */
  async generate(request: AIPromptRequest) {
    return this.aiProvider.generate(request);
  }

  /**
   * Request on-chain AI update via Chainlink Functions
   * @param tokenId - NFT token ID
   * @param prompt - AI prompt
   * @returns Request ID and transaction hash
   */
  async requestOnChainUpdate(
    tokenId: number,
    prompt: string,
    model?: string
  ): Promise<{ requestId: string; transactionHash: string }> {
    if (!this.chainlinkClient) {
      throw new Error('Chainlink Functions not configured');
    }

    const config = this.aiProvider['config'] as AIProviderConfig;

    return this.chainlinkClient.requestAIUpdate(
      tokenId,
      prompt,
      config.provider,
      model || config.model || 'gpt-4-turbo-preview',
      config.apiKey
    );
  }

  /**
   * Wait for on-chain response
   * @param requestId - Request ID
   * @param timeoutMs - Timeout in milliseconds
   * @returns Response data
   */
  async waitForOnChainResponse(requestId: string, timeoutMs?: number) {
    if (!this.chainlinkClient) {
      throw new Error('Chainlink Functions not configured');
    }

    return this.chainlinkClient.waitForResponse(requestId, timeoutMs);
  }
}
