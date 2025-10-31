/**
 * @fileoverview Dynamic NFT Manager for Aegis SDK
 * Manages dynamic NFT creation, updates, and evolution
 */

import { ethers } from 'ethers';

export interface DNFTMetadata {
  name: string;
  description: string;
  image: string;
  attributes: Array<{
    trait_type: string;
    value: string | number;
  }>;
  animation_url?: string;
  external_url?: string;
}

export interface DNFTConfig {
  contractAddress: string;
  provider: ethers.providers.Provider;
  signer?: ethers.Signer;
}

export interface EvolutionCondition {
  type: 'experience' | 'time' | 'achievement' | 'custom';
  threshold: number;
  currentValue: number;
  met: boolean;
}

/**
 * Dynamic NFT Manager class
 */
export class DNFTManager {
  private contract: ethers.Contract;
  private provider: ethers.providers.Provider;
  private signer?: ethers.Signer;

  // AegisDNFT contract ABI (simplified)
  private readonly DNFT_ABI = [
    'function safeMint(address to, string memory uri) public returns (uint256)',
    'function setTokenAttribute(uint256 tokenId, string memory attributeName, string memory attributeValue) external',
    'function getTokenAttribute(uint256 tokenId, string memory attributeName) external view returns (string memory)',
    'function addExperience(uint256 tokenId, uint256 amount) external',
    'function getExperience(uint256 tokenId) external view returns (uint256)',
    'function getEvolutionLevel(uint256 tokenId) external view returns (uint256)',
    'function updateTokenURI(uint256 tokenId, string memory newURI) external',
    'function tokenURI(uint256 tokenId) external view returns (string memory)',
    'function ownerOf(uint256 tokenId) external view returns (address)',
    'event AttributeUpdated(uint256 indexed tokenId, string attributeName, string attributeValue)',
    'event EvolutionTriggered(uint256 indexed tokenId, uint256 newLevel)',
    'event ExperienceGained(uint256 indexed tokenId, uint256 amount, uint256 totalExperience)',
  ];

  constructor(config: DNFTConfig) {
    this.provider = config.provider;
    this.signer = config.signer;

    this.contract = new ethers.Contract(
      config.contractAddress,
      this.DNFT_ABI,
      config.signer || config.provider
    );
  }

  /**
   * Mint a new dynamic NFT
   * @param to - Recipient address
   * @param metadata - NFT metadata
   * @param storageProvider - Storage provider (ipfs, arweave, storagehub)
   * @returns Token ID and transaction hash
   */
  async mint(
    to: string,
    metadata: DNFTMetadata,
    storageProvider: 'ipfs' | 'arweave' | 'storagehub' = 'ipfs'
  ): Promise<{ tokenId: number; transactionHash: string; metadataURI: string }> {
    if (!this.signer) {
      throw new Error('Signer required for minting');
    }

    // Upload metadata to storage
    const metadataURI = await this.uploadMetadata(metadata, storageProvider);

    // Mint the NFT
    const tx = await this.contract.safeMint(to, metadataURI);
    const receipt = await tx.wait();

    // Extract token ID from Transfer event
    const transferEvent = receipt.events?.find(
      (e: any) => e.event === 'Transfer'
    );
    const tokenId = transferEvent?.args?.tokenId?.toNumber();

    return {
      tokenId,
      transactionHash: receipt.transactionHash,
      metadataURI,
    };
  }

  /**
   * Get NFT metadata from URI
   * @param tokenId - Token ID
   * @returns Metadata object
   */
  async getMetadata(tokenId: number): Promise<DNFTMetadata> {
    const uri = await this.contract.tokenURI(tokenId);
    const response = await fetch(this.resolveIPFSUrl(uri));

    if (!response.ok) {
      throw new Error(`Failed to fetch metadata: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get token attribute
   * @param tokenId - Token ID
   * @param attributeName - Attribute name
   * @returns Attribute value
   */
  async getAttribute(tokenId: number, attributeName: string): Promise<string> {
    return this.contract.getTokenAttribute(tokenId, attributeName);
  }

  /**
   * Get NFT owner
   * @param tokenId - Token ID
   * @returns Owner address
   */
  async getOwner(tokenId: number): Promise<string> {
    return this.contract.ownerOf(tokenId);
  }

  /**
   * Get experience points
   * @param tokenId - Token ID
   * @returns Experience points
   */
  async getExperience(tokenId: number): Promise<number> {
    const exp = await this.contract.getExperience(tokenId);
    return exp.toNumber();
  }

  /**
   * Get evolution level
   * @param tokenId - Token ID
   * @returns Evolution level
   */
  async getEvolutionLevel(tokenId: number): Promise<number> {
    const level = await this.contract.getEvolutionLevel(tokenId);
    return level.toNumber();
  }

  /**
   * Add experience to NFT (triggers evolution if threshold reached)
   * @param tokenId - Token ID
   * @param amount - Experience amount
   * @returns Transaction receipt
   */
  async addExperience(
    tokenId: number,
    amount: number
  ): Promise<ethers.ContractReceipt> {
    if (!this.signer) {
      throw new Error('Signer required for adding experience');
    }

    const tx = await this.contract.addExperience(tokenId, amount);
    return tx.wait();
  }

  /**
   * Update NFT metadata
   * @param tokenId - Token ID
   * @param newMetadata - New metadata
   * @param storageProvider - Storage provider
   * @returns Transaction hash and new URI
   */
  async updateMetadata(
    tokenId: number,
    newMetadata: DNFTMetadata,
    storageProvider: 'ipfs' | 'arweave' | 'storagehub' = 'ipfs'
  ): Promise<{ transactionHash: string; metadataURI: string }> {
    if (!this.signer) {
      throw new Error('Signer required for updating metadata');
    }

    // Upload new metadata
    const metadataURI = await this.uploadMetadata(newMetadata, storageProvider);

    // Update token URI on-chain
    const tx = await this.contract.updateTokenURI(tokenId, metadataURI);
    const receipt = await tx.wait();

    return {
      transactionHash: receipt.transactionHash,
      metadataURI,
    };
  }

  /**
   * Check evolution conditions
   * @param tokenId - Token ID
   * @returns Array of evolution conditions
   */
  async checkEvolutionConditions(
    tokenId: number
  ): Promise<EvolutionCondition[]> {
    const experience = await this.getExperience(tokenId);
    const level = await this.getEvolutionLevel(tokenId);
    const requiredXP = level * 100;

    return [
      {
        type: 'experience',
        threshold: requiredXP,
        currentValue: experience,
        met: experience >= requiredXP,
      },
    ];
  }

  /**
   * Listen for NFT events
   * @param tokenId - Token ID (optional, listen to all if not provided)
   * @param eventName - Event name
   * @param callback - Callback function
   */
  on(
    eventName: 'AttributeUpdated' | 'EvolutionTriggered' | 'ExperienceGained',
    callback: (...args: any[]) => void,
    tokenId?: number
  ): void {
    if (tokenId) {
      const filter = this.contract.filters[eventName](tokenId);
      this.contract.on(filter, callback);
    } else {
      this.contract.on(eventName, callback);
    }
  }

  /**
   * Remove event listener
   * @param eventName - Event name
   * @param callback - Callback function
   */
  off(
    eventName: 'AttributeUpdated' | 'EvolutionTriggered' | 'ExperienceGained',
    callback: (...args: any[]) => void
  ): void {
    this.contract.off(eventName, callback);
  }

  /**
   * Upload metadata to storage provider
   * @param metadata - Metadata object
   * @param provider - Storage provider
   * @returns Metadata URI
   */
  private async uploadMetadata(
    metadata: DNFTMetadata,
    provider: 'ipfs' | 'arweave' | 'storagehub'
  ): Promise<string> {
    // This is a simplified implementation
    // In production, you would use actual storage providers

    switch (provider) {
      case 'ipfs':
        return this.uploadToIPFS(metadata);
      case 'arweave':
        return this.uploadToArweave(metadata);
      case 'storagehub':
        return this.uploadToStorageHub(metadata);
      default:
        throw new Error(`Unsupported storage provider: ${provider}`);
    }
  }

  /**
   * Upload to IPFS (using a public gateway)
   * @param metadata - Metadata object
   * @returns IPFS URI
   */
  private async uploadToIPFS(metadata: DNFTMetadata): Promise<string> {
    // In production, use a proper IPFS client like ipfs-http-client or pinata
    // This is a placeholder implementation
    console.warn('IPFS upload not fully implemented - using mock URI');
    const mockCID = `Qm${Math.random().toString(36).substring(2, 15)}`;
    return `ipfs://${mockCID}`;
  }

  /**
   * Upload to Arweave
   * @param metadata - Metadata object
   * @returns Arweave URI
   */
  private async uploadToArweave(metadata: DNFTMetadata): Promise<string> {
    // In production, use Arweave client
    console.warn('Arweave upload not fully implemented - using mock URI');
    const mockTxId = Math.random().toString(36).substring(2, 15);
    return `ar://${mockTxId}`;
  }

  /**
   * Upload to Moonbeam StorageHub
   * @param metadata - Metadata object
   * @returns StorageHub URI
   */
  private async uploadToStorageHub(metadata: DNFTMetadata): Promise<string> {
    // In production, use StorageHub client when available
    console.warn('StorageHub upload not fully implemented - using mock URI');
    const mockId = Math.random().toString(36).substring(2, 15);
    return `storagehub://${mockId}`;
  }

  /**
   * Resolve IPFS URL to HTTP gateway URL
   * @param uri - IPFS URI
   * @returns HTTP URL
   */
  private resolveIPFSUrl(uri: string): string {
    if (uri.startsWith('ipfs://')) {
      return uri.replace('ipfs://', 'https://ipfs.io/ipfs/');
    }
    return uri;
  }

  /**
   * Create metadata for a new NFT
   * @param name - NFT name
   * @param description - NFT description
   * @param imageUrl - Image URL
   * @param attributes - NFT attributes
   * @returns Metadata object
   */
  static createMetadata(
    name: string,
    description: string,
    imageUrl: string,
    attributes: Array<{ trait_type: string; value: string | number }> = []
  ): DNFTMetadata {
    return {
      name,
      description,
      image: imageUrl,
      attributes,
    };
  }
}
