/**
 * @fileoverview Chainlink Functions wrapper for Aegis SDK
 * Simplifies integration with Chainlink Functions for on-chain AI updates
 */

import { ethers } from 'ethers';

export interface ChainlinkFunctionsConfig {
  routerAddress: string;
  donId: string;
  subscriptionId: number;
  gasLimit: number;
  secretsLocation?: number; // 0 = inline, 1 = remote
}

export interface FunctionRequest {
  source: string; // JavaScript code to execute
  secrets?: Record<string, string>; // Encrypted secrets (API keys, etc.)
  args?: string[]; // Arguments to pass to the function
  bytesArgs?: string[]; // Bytes arguments
}

export interface FunctionResponse {
  requestId: string;
  transmitter: string;
  response: string;
  error: string;
}

/**
 * Chainlink Functions client for Aegis SDK
 */
export class ChainlinkFunctionsClient {
  private provider: ethers.providers.Provider;
  private signer: ethers.Signer;
  private config: ChainlinkFunctionsConfig;
  private routerContract: ethers.Contract;

  // Chainlink Functions Router ABI (simplified)
  private readonly ROUTER_ABI = [
    'function sendRequest(uint64 subscriptionId, bytes calldata data, uint16 dataVersion, uint32 callbackGasLimit, bytes32 donId) external returns (bytes32)',
    'event RequestSent(bytes32 indexed id)',
    'event RequestFulfilled(bytes32 indexed id)',
  ];

  constructor(
    provider: ethers.providers.Provider,
    signer: ethers.Signer,
    config: ChainlinkFunctionsConfig
  ) {
    this.provider = provider;
    this.signer = signer;
    this.config = config;
    this.routerContract = new ethers.Contract(
      config.routerAddress,
      this.ROUTER_ABI,
      signer
    );
  }

  /**
   * Build a Chainlink Functions request for AI completion
   * @param prompt - The prompt to send to the AI
   * @param provider - AI provider (openai, anthropic, gemini)
   * @param model - AI model to use
   * @param apiKey - API key (will be encrypted)
   * @returns JavaScript source code for Chainlink Functions
   */
  buildAIRequestSource(
    prompt: string,
    provider: 'openai' | 'anthropic' | 'gemini',
    model: string,
    apiKeySlot: number = 0
  ): string {
    const sources: Record<string, string> = {
      openai: `
        const apiKey = secrets.apiKey;
        const prompt = args[0];
        const model = args[1] || 'gpt-4-turbo-preview';

        const response = await Functions.makeHttpRequest({
          url: 'https://api.openai.com/v1/chat/completions',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': \`Bearer \${apiKey}\`
          },
          data: {
            model: model,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 1000
          }
        });

        if (response.error) {
          throw new Error(\`API Error: \${response.error}\`);
        }

        const result = response.data.choices[0].message.content;
        return Functions.encodeString(result);
      `,
      anthropic: `
        const apiKey = secrets.apiKey;
        const prompt = args[0];
        const model = args[1] || 'claude-3-sonnet-20240229';

        const response = await Functions.makeHttpRequest({
          url: 'https://api.anthropic.com/v1/messages',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01'
          },
          data: {
            model: model,
            max_tokens: 1000,
            messages: [{ role: 'user', content: prompt }]
          }
        });

        if (response.error) {
          throw new Error(\`API Error: \${response.error}\`);
        }

        const result = response.data.content[0].text;
        return Functions.encodeString(result);
      `,
      gemini: `
        const apiKey = secrets.apiKey;
        const prompt = args[0];
        const model = args[1] || 'gemini-pro';

        const response = await Functions.makeHttpRequest({
          url: \`https://generativelanguage.googleapis.com/v1/models/\${model}:generateContent?key=\${apiKey}\`,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          data: {
            contents: [{ parts: [{ text: prompt }] }]
          }
        });

        if (response.error) {
          throw new Error(\`API Error: \${response.error}\`);
        }

        const result = response.data.candidates[0].content.parts[0].text;
        return Functions.encodeString(result);
      `,
    };

    return sources[provider];
  }

  /**
   * Send a Chainlink Functions request
   * @param request - Function request parameters
   * @returns Transaction receipt and request ID
   */
  async sendRequest(request: FunctionRequest): Promise<{
    requestId: string;
    transactionHash: string;
  }> {
    try {
      // Encode the request data
      const encodedRequest = this.encodeRequest(request);

      // Send the request to Chainlink Functions Router
      const tx = await this.routerContract.sendRequest(
        this.config.subscriptionId,
        encodedRequest,
        0, // dataVersion
        this.config.gasLimit,
        ethers.utils.formatBytes32String(this.config.donId)
      );

      const receipt = await tx.wait();

      // Extract request ID from events
      const requestSentEvent = receipt.events?.find(
        (e: any) => e.event === 'RequestSent'
      );
      const requestId = requestSentEvent?.args?.id;

      return {
        requestId,
        transactionHash: receipt.transactionHash,
      };
    } catch (error) {
      throw new Error(`Failed to send Chainlink Functions request: ${error}`);
    }
  }

  /**
   * Create an AI update request for a dynamic NFT
   * @param tokenId - NFT token ID
   * @param prompt - AI prompt
   * @param provider - AI provider
   * @param model - AI model
   * @param apiKey - API key
   * @returns Request ID and transaction hash
   */
  async requestAIUpdate(
    tokenId: number,
    prompt: string,
    provider: 'openai' | 'anthropic' | 'gemini',
    model: string,
    apiKey: string
  ): Promise<{ requestId: string; transactionHash: string }> {
    const source = this.buildAIRequestSource(prompt, provider, model);

    const request: FunctionRequest = {
      source,
      secrets: { apiKey },
      args: [prompt, model, tokenId.toString()],
    };

    return this.sendRequest(request);
  }

  /**
   * Listen for request fulfillment
   * @param requestId - The request ID to listen for
   * @param timeoutMs - Timeout in milliseconds
   * @returns The response data
   */
  async waitForResponse(
    requestId: string,
    timeoutMs: number = 300000 // 5 minutes
  ): Promise<FunctionResponse> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.routerContract.removeAllListeners('RequestFulfilled');
        reject(new Error('Request timeout'));
      }, timeoutMs);

      this.routerContract.on('RequestFulfilled', (id, ...args) => {
        if (id === requestId) {
          clearTimeout(timeout);
          this.routerContract.removeAllListeners('RequestFulfilled');

          resolve({
            requestId: id,
            transmitter: args[0],
            response: args[1],
            error: args[2],
          });
        }
      });
    });
  }

  /**
   * Encode a function request into bytes
   * @param request - Function request
   * @returns Encoded request data
   */
  private encodeRequest(request: FunctionRequest): string {
    const abiCoder = new ethers.utils.AbiCoder();

    return abiCoder.encode(
      ['string', 'bytes', 'string[]', 'bytes[]', 'uint8'],
      [
        request.source,
        request.secrets
          ? ethers.utils.toUtf8Bytes(JSON.stringify(request.secrets))
          : '0x',
        request.args || [],
        request.bytesArgs || [],
        request.secrets ? this.config.secretsLocation || 0 : 0,
      ]
    );
  }

  /**
   * Decode a function response
   * @param response - Encoded response
   * @returns Decoded response string
   */
  decodeResponse(response: string): string {
    try {
      return ethers.utils.toUtf8String(response);
    } catch (error) {
      throw new Error(`Failed to decode response: ${error}`);
    }
  }
}

/**
 * Helper function to create a prompt for dynamic NFT updates
 * @param tokenId - NFT token ID
 * @param context - Context data (player stats, etc.)
 * @param updateType - Type of update (title, description, attributes, etc.)
 * @returns Formatted prompt
 */
export function createNFTUpdatePrompt(
  tokenId: number,
  context: Record<string, any>,
  updateType: 'title' | 'description' | 'attributes' | 'evolution'
): string {
  const prompts: Record<string, string> = {
    title: `Generate an epic and short title for a game character NFT (token ID: ${tokenId}) with the following stats: ${JSON.stringify(
      context
    )}. The title should reflect their achievements and playstyle. Return only the title, nothing else.`,
    description: `Create a compelling description for a game character NFT (token ID: ${tokenId}) based on these stats: ${JSON.stringify(
      context
    )}. The description should be 2-3 sentences and tell their story. Return only the description.`,
    attributes: `Analyze the performance data for NFT ${tokenId}: ${JSON.stringify(
      context
    )} and suggest 3-5 new attributes or traits that should be added to reflect their gameplay. Return as a JSON array of objects with 'name' and 'value' fields.`,
    evolution: `Based on the evolution data for NFT ${tokenId}: ${JSON.stringify(
      context
    )}, determine what this character should evolve into. Describe the new form in 1-2 sentences and suggest a new visual style. Return as JSON with 'newForm' and 'visualStyle' fields.`,
  };

  return prompts[updateType];
}
