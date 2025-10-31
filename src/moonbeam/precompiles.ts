/**
 * Moonbeam Precompiled Contracts
 *
 * Moonbeam provides several precompiled contracts that expose Substrate functionality
 * through Ethereum-compatible interfaces.
 *
 * Reference: https://docs.moonbeam.network/builders/pallets-precompiles/precompiles/
 */

import { ethers } from 'ethers';

/**
 * Precompile addresses on Moonbeam networks
 */
export const PRECOMPILE_ADDRESSES = {
  // Staking Precompile
  STAKING: '0x0000000000000000000000000000000000000800',

  // Crowdloan Rewards Precompile
  CROWDLOAN_REWARDS: '0x0000000000000000000000000000000000000801',

  // ERC-20 Interface for XC-20s
  ERC20_XC20: '0x0000000000000000000000000000000000000802',

  // Democracy Precompile
  DEMOCRACY: '0x0000000000000000000000000000000000000803',

  // XTokens Precompile (for XCM transfers)
  XTOKENS: '0x0000000000000000000000000000000000000804',

  // Relay Encoder Precompile
  RELAY_ENCODER: '0x0000000000000000000000000000000000000805',

  // XCM Transactor Precompile
  XCM_TRANSACTOR: '0x0000000000000000000000000000000000000806',

  // Author Mapping Precompile
  AUTHOR_MAPPING: '0x0000000000000000000000000000000000000807',

  // Batch Precompile
  BATCH: '0x0000000000000000000000000000000000000808',

  // Randomness Precompile
  RANDOMNESS: '0x0000000000000000000000000000000000000809',

  // Call Permit Precompile
  CALL_PERMIT: '0x000000000000000000000000000000000000080a',

  // Proxy Precompile
  PROXY: '0x000000000000000000000000000000000000080b',

  // XCM Utils Precompile
  XCM_UTILS: '0x000000000000000000000000000000000000080c',

  // Conviction Voting Precompile
  CONVICTION_VOTING: '0x0000000000000000000000000000000000000812',

  // Referenda Precompile
  REFERENDA: '0x0000000000000000000000000000000000000813',

  // Preimage Precompile
  PREIMAGE: '0x0000000000000000000000000000000000000814',

  // Identity Precompile
  IDENTITY: '0x0000000000000000000000000000000000000818',
};

/**
 * Parachain Staking Precompile
 */
export class StakingPrecompile {
  private contract: ethers.Contract;

  private static readonly ABI = [
    // View functions
    'function isDelegator(address delegator) view returns (bool)',
    'function isCandidate(address candidate) view returns (bool)',
    'function isSelectedCandidate(address candidate) view returns (bool)',
    'function delegatorDelegationCount(address delegator) view returns (uint256)',
    'function candidateDelegationCount(address candidate) view returns (uint256)',

    // Delegation functions
    'function delegate(address candidate, uint256 amount, uint256 candidateDelegationCount, uint256 delegatorDelegationCount)',
    'function scheduleDelegatorBondMore(address candidate, uint256 more)',
    'function scheduleDelegatorBondLess(address candidate, uint256 less)',
    'function scheduleRevokeDelegation(address candidate)',
    'function executeDelegationRequest(address delegator, address candidate)',
    'function cancelDelegationRequest(address candidate)',

    // Candidate functions
    'function joinCandidates(uint256 amount, uint256 candidateCount)',
    'function scheduleCandidateBondMore(uint256 more)',
    'function scheduleCandidateBondLess(uint256 less)',
    'function executeCandidateBondRequest(address candidate)',
    'function cancelCandidateBondRequest()',
    'function scheduleLeaveCandidates(uint256 candidateCount)',
    'function executeLeaveCandidates(address candidate, uint256 candidateDelegationCount)',
    'function cancelLeaveCandidates(uint256 candidateCount)',

    // Events
    'event Delegation(address indexed delegator, uint256 lockedAmount, address indexed candidate, uint256 delegatorPosition, bool autoCompound)',
    'event DelegatorLeft(address indexed delegator, uint256 unstakedAmount)',
  ];

  constructor(provider: ethers.providers.Provider | ethers.Signer) {
    this.contract = new ethers.Contract(
      PRECOMPILE_ADDRESSES.STAKING,
      StakingPrecompile.ABI,
      provider
    );
  }

  /**
   * Check if address is a delegator
   */
  async isDelegator(address: string): Promise<boolean> {
    return await this.contract.isDelegator(address);
  }

  /**
   * Check if address is a candidate (collator)
   */
  async isCandidate(address: string): Promise<boolean> {
    return await this.contract.isCandidate(address);
  }

  /**
   * Delegate tokens to a collator
   */
  async delegate(
    candidate: string,
    amount: ethers.BigNumberish,
    candidateDelegationCount: number,
    delegatorDelegationCount: number
  ): Promise<ethers.ContractTransaction> {
    return await this.contract.delegate(
      candidate,
      amount,
      candidateDelegationCount,
      delegatorDelegationCount
    );
  }

  /**
   * Schedule to increase delegation
   */
  async scheduleDelegatorBondMore(
    candidate: string,
    more: ethers.BigNumberish
  ): Promise<ethers.ContractTransaction> {
    return await this.contract.scheduleDelegatorBondMore(candidate, more);
  }

  /**
   * Schedule to decrease delegation
   */
  async scheduleDelegatorBondLess(
    candidate: string,
    less: ethers.BigNumberish
  ): Promise<ethers.ContractTransaction> {
    return await this.contract.scheduleDelegatorBondLess(candidate, less);
  }

  /**
   * Schedule delegation revocation
   */
  async scheduleRevokeDelegation(
    candidate: string
  ): Promise<ethers.ContractTransaction> {
    return await this.contract.scheduleRevokeDelegation(candidate);
  }
}

/**
 * Batch Precompile - Execute multiple calls in a single transaction
 */
export class BatchPrecompile {
  private contract: ethers.Contract;

  private static readonly ABI = [
    'function batchSome(address[] to, uint256[] value, bytes[] callData, uint64[] gasLimit)',
    'function batchSomeUntilFailure(address[] to, uint256[] value, bytes[] callData, uint64[] gasLimit)',
    'function batchAll(address[] to, uint256[] value, bytes[] callData, uint64[] gasLimit)',
  ];

  constructor(provider: ethers.providers.Provider | ethers.Signer) {
    this.contract = new ethers.Contract(
      PRECOMPILE_ADDRESSES.BATCH,
      BatchPrecompile.ABI,
      provider
    );
  }

  /**
   * Execute batch of transactions (continues on failure)
   */
  async batchSome(
    calls: Array<{
      to: string;
      value?: ethers.BigNumberish;
      callData: string;
      gasLimit: number;
    }>
  ): Promise<ethers.ContractTransaction> {
    const to = calls.map((c) => c.to);
    const value = calls.map((c) => c.value || 0);
    const callData = calls.map((c) => c.callData);
    const gasLimit = calls.map((c) => c.gasLimit);

    return await this.contract.batchSome(to, value, callData, gasLimit);
  }

  /**
   * Execute batch of transactions (stops on first failure)
   */
  async batchSomeUntilFailure(
    calls: Array<{
      to: string;
      value?: ethers.BigNumberish;
      callData: string;
      gasLimit: number;
    }>
  ): Promise<ethers.ContractTransaction> {
    const to = calls.map((c) => c.to);
    const value = calls.map((c) => c.value || 0);
    const callData = calls.map((c) => c.callData);
    const gasLimit = calls.map((c) => c.gasLimit);

    return await this.contract.batchSomeUntilFailure(to, value, callData, gasLimit);
  }

  /**
   * Execute batch of transactions (reverts if any fails)
   */
  async batchAll(
    calls: Array<{
      to: string;
      value?: ethers.BigNumberish;
      callData: string;
      gasLimit: number;
    }>
  ): Promise<ethers.ContractTransaction> {
    const to = calls.map((c) => c.to);
    const value = calls.map((c) => c.value || 0);
    const callData = calls.map((c) => c.callData);
    const gasLimit = calls.map((c) => c.gasLimit);

    return await this.contract.batchAll(to, value, callData, gasLimit);
  }
}

/**
 * XTokens Precompile - Transfer XC-20 tokens cross-chain via XCM
 */
export class XTokensPrecompile {
  private contract: ethers.Contract;

  private static readonly ABI = [
    'function transfer(address currencyAddress, uint256 amount, tuple(uint8 parents, bytes[] interior) destination, uint64 weight)',
    'function transferMultiasset(tuple(uint8 parents, bytes[] interior) asset, uint256 amount, tuple(uint8 parents, bytes[] interior) destination, uint64 weight)',
  ];

  constructor(provider: ethers.providers.Provider | ethers.Signer) {
    this.contract = new ethers.Contract(
      PRECOMPILE_ADDRESSES.XTOKENS,
      XTokensPrecompile.ABI,
      provider
    );
  }

  /**
   * Transfer XC-20 token to another parachain
   */
  async transfer(
    currencyAddress: string,
    amount: ethers.BigNumberish,
    destination: { parents: number; interior: string[] },
    weight: number
  ): Promise<ethers.ContractTransaction> {
    return await this.contract.transfer(
      currencyAddress,
      amount,
      destination,
      weight
    );
  }
}

/**
 * Randomness Precompile - Access on-chain randomness
 */
export class RandomnessPrecompile {
  private contract: ethers.Contract;

  private static readonly ABI = [
    'function requestRandomness(address refundAddress, uint256 fee, uint64 gasLimit, bytes32 salt, uint8 numWords) returns (uint256)',
    'function fulfillRequest(uint256 requestId) view returns (bytes32[] randomWords)',
  ];

  constructor(provider: ethers.providers.Provider | ethers.Signer) {
    this.contract = new ethers.Contract(
      PRECOMPILE_ADDRESSES.RANDOMNESS,
      RandomnessPrecompile.ABI,
      provider
    );
  }

  /**
   * Request random numbers
   */
  async requestRandomness(
    refundAddress: string,
    fee: ethers.BigNumberish,
    gasLimit: number,
    salt: string,
    numWords: number
  ): Promise<ethers.ContractTransaction> {
    return await this.contract.requestRandomness(
      refundAddress,
      fee,
      gasLimit,
      salt,
      numWords
    );
  }

  /**
   * Get fulfilled random numbers
   */
  async fulfillRequest(requestId: ethers.BigNumberish): Promise<string[]> {
    return await this.contract.fulfillRequest(requestId);
  }
}

/**
 * Precompile Manager - Unified interface for all precompiles
 */
export class MoonbeamPrecompiles {
  public staking: StakingPrecompile;
  public batch: BatchPrecompile;
  public xtokens: XTokensPrecompile;
  public randomness: RandomnessPrecompile;

  constructor(provider: ethers.providers.Provider | ethers.Signer) {
    this.staking = new StakingPrecompile(provider);
    this.batch = new BatchPrecompile(provider);
    this.xtokens = new XTokensPrecompile(provider);
    this.randomness = new RandomnessPrecompile(provider);
  }

  /**
   * Get precompile address by name
   */
  static getAddress(name: keyof typeof PRECOMPILE_ADDRESSES): string {
    return PRECOMPILE_ADDRESSES[name];
  }

  /**
   * Check if address is a precompile
   */
  static isPrecompile(address: string): boolean {
    const normalized = address.toLowerCase();
    return Object.values(PRECOMPILE_ADDRESSES).some(
      (addr) => addr.toLowerCase() === normalized
    );
  }
}

export default MoonbeamPrecompiles;
