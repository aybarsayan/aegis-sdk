/**
 * Polkadot.js API Integration for Moonbeam
 *
 * Provides Substrate-level access to Moonbeam parachain state
 * alongside Ethereum-compatible interface
 */

import { ApiPromise, WsProvider } from '@polkadot/api';
import { ethers } from 'ethers';
import { getMoonbeamWS } from './networks';

/**
 * Dual provider for both Ethereum and Substrate APIs
 */
export class MoonbeamDualProvider {
  private ethProvider: ethers.providers.Provider;
  private substrateApi?: ApiPromise;
  private network: 'moonbeam' | 'moonriver' | 'moonbase';
  private wsUrl: string;

  constructor(
    ethProvider: ethers.providers.Provider,
    network: 'moonbeam' | 'moonriver' | 'moonbase'
  ) {
    this.ethProvider = ethProvider;
    this.network = network;
    this.wsUrl = getMoonbeamWS(network);
  }

  /**
   * Connect to Substrate API
   */
  async connectSubstrate(): Promise<void> {
    if (this.substrateApi) {
      return; // Already connected
    }

    const wsProvider = new WsProvider(this.wsUrl);
    this.substrateApi = await ApiPromise.create({ provider: wsProvider });

    await this.substrateApi.isReady;
  }

  /**
   * Get Substrate API instance
   */
  async getSubstrateApi(): Promise<ApiPromise> {
    if (!this.substrateApi) {
      await this.connectSubstrate();
    }
    return this.substrateApi!;
  }

  /**
   * Get Ethereum provider
   */
  getEthProvider(): ethers.providers.Provider {
    return this.ethProvider;
  }

  /**
   * Disconnect both providers
   */
  async disconnect(): Promise<void> {
    if (this.substrateApi) {
      await this.substrateApi.disconnect();
      this.substrateApi = undefined;
    }
  }

  /**
   * Get parachain info
   */
  async getParachainInfo(): Promise<{
    parachainId: number;
    relayChain: string;
  }> {
    const api = await this.getSubstrateApi();
    const parachainId = await api.query.parachainInfo.parachainId();

    return {
      parachainId: parachainId.toNumber(),
      relayChain: this.network === 'moonbeam' ? 'Polkadot' : 'Kusama',
    };
  }

  /**
   * Get author (block producer) information
   */
  async getAuthor(blockHash?: string): Promise<{
    ethereum: string; // H160
    substrate: string; // H256
  }> {
    const api = await this.getSubstrateApi();
    const hash = blockHash
      ? api.createType('Hash', blockHash)
      : await api.rpc.chain.getBlockHash();

    const author = await api.query.authorMapping.mappingWithDeposit(hash);

    if (author.isSome) {
      const mapping = author.unwrap();
      return {
        ethereum: mapping.account.toString(),
        substrate: mapping.deposit.toString(),
      };
    }

    throw new Error('No author mapping found');
  }

  /**
   * Get staking info for account
   */
  async getStakingInfo(account: string): Promise<{
    isDelegator: boolean;
    delegations: Array<{
      owner: string;
      amount: string;
    }>;
    totalStaked: string;
  }> {
    const api = await this.getSubstrateApi();

    // Query delegator state
    const delegatorState = await api.query.parachainStaking.delegatorState(account);

    if (delegatorState.isNone) {
      return {
        isDelegator: false,
        delegations: [],
        totalStaked: '0',
      };
    }

    const state = delegatorState.unwrap();
    const delegations = state.delegations.map((d: any) => ({
      owner: d.owner.toString(),
      amount: d.amount.toString(),
    }));

    const totalStaked = delegations.reduce(
      (sum, d) => sum + BigInt(d.amount),
      BigInt(0)
    );

    return {
      isDelegator: true,
      delegations,
      totalStaked: totalStaked.toString(),
    };
  }

  /**
   * Get collator pool (all active collators)
   */
  async getCollatorPool(): Promise<
    Array<{
      account: string;
      totalStake: string;
      delegatorCount: number;
      isActive: boolean;
    }>
  > {
    const api = await this.getSubstrateApi();

    const selectedCandidates = await api.query.parachainStaking.selectedCandidates();
    const candidatePool = await api.query.parachainStaking.candidatePool();

    const collators = await Promise.all(
      candidatePool.map(async (candidate: any) => {
        const account = candidate.owner.toString();
        const state = await api.query.parachainStaking.candidateInfo(account);

        if (state.isSome) {
          const info = state.unwrap();
          return {
            account,
            totalStake: info.totalCounted.toString(),
            delegatorCount: info.delegationCount.toNumber(),
            isActive: selectedCandidates.some(
              (c: any) => c.toString() === account
            ),
          };
        }

        return null;
      })
    );

    return collators.filter((c) => c !== null) as any;
  }

  /**
   * Get current round information
   */
  async getCurrentRound(): Promise<{
    current: number;
    first: number;
    length: number;
  }> {
    const api = await this.getSubstrateApi();
    const round = await api.query.parachainStaking.round();

    return {
      current: round.current.toNumber(),
      first: round.first.toNumber(),
      length: round.length.toNumber(),
    };
  }

  /**
   * Get democracy proposals
   */
  async getDemocracyProposals(): Promise<
    Array<{
      index: number;
      proposer: string;
      deposit: string;
      hash: string;
    }>
  > {
    const api = await this.getSubstrateApi();
    const proposals = await api.query.democracy.publicProps();

    return proposals.map((prop: any) => ({
      index: prop[0].toNumber(),
      proposer: prop[1].toString(),
      deposit: prop[2].toString(),
      hash: prop[3].toString(),
    }));
  }

  /**
   * Get referendum info
   */
  async getReferendumInfo(index: number): Promise<{
    ongoing?: {
      end: number;
      proposalHash: string;
      threshold: string;
      delay: number;
    };
    finished?: {
      approved: boolean;
      end: number;
    };
  }> {
    const api = await this.getSubstrateApi();
    const info = await api.query.democracy.referendumInfoOf(index);

    if (info.isNone) {
      throw new Error(`Referendum ${index} not found`);
    }

    const referendum = info.unwrap();

    if (referendum.isOngoing) {
      const ongoing = referendum.asOngoing;
      return {
        ongoing: {
          end: ongoing.end.toNumber(),
          proposalHash: ongoing.proposalHash.toString(),
          threshold: ongoing.threshold.toString(),
          delay: ongoing.delay.toNumber(),
        },
      };
    }

    if (referendum.isFinished) {
      const finished = referendum.asFinished;
      return {
        finished: {
          approved: finished.approved.isTrue,
          end: finished.end.toNumber(),
        },
      };
    }

    throw new Error('Unknown referendum state');
  }

  /**
   * Subscribe to new blocks (Substrate side)
   */
  async subscribeNewBlocks(
    callback: (blockNumber: number, blockHash: string) => void
  ): Promise<() => void> {
    const api = await this.getSubstrateApi();

    const unsubscribe = await api.rpc.chain.subscribeNewHeads((header) => {
      callback(header.number.toNumber(), header.hash.toString());
    });

    return unsubscribe;
  }

  /**
   * Get XCM messages sent from this parachain
   */
  async getXCMMessagesSent(
    blockHash?: string
  ): Promise<
    Array<{
      destination: string;
      message: any;
    }>
  > {
    const api = await this.getSubstrateApi();
    const hash = blockHash
      ? api.createType('Hash', blockHash)
      : await api.rpc.chain.getBlockHash();

    const events = await api.query.system.events.at(hash);

    const xcmMessages: Array<{ destination: string; message: any }> = [];

    events.forEach((record) => {
      const { event } = record;

      if (api.events.xcmpQueue.XcmpMessageSent.is(event)) {
        const [messageHash] = event.data;
        xcmMessages.push({
          destination: 'xcmp',
          message: messageHash.toString(),
        });
      }

      if (api.events.dmpQueue.ExecutedDownward) {
        if (api.events.dmpQueue.ExecutedDownward.is(event)) {
          const [messageId, outcome] = event.data;
          xcmMessages.push({
            destination: 'dmp',
            message: { id: messageId.toString(), outcome: outcome.toString() },
          });
        }
      }
    });

    return xcmMessages;
  }

  /**
   * Get account's identity
   */
  async getIdentity(account: string): Promise<{
    display?: string;
    legal?: string;
    web?: string;
    twitter?: string;
    email?: string;
  } | null> {
    const api = await this.getSubstrateApi();
    const identity = await api.query.identity.identityOf(account);

    if (identity.isNone) {
      return null;
    }

    const info = identity.unwrap()[0].info;

    return {
      display: info.display.isRaw ? info.display.asRaw.toUtf8() : undefined,
      legal: info.legal.isRaw ? info.legal.asRaw.toUtf8() : undefined,
      web: info.web.isRaw ? info.web.asRaw.toUtf8() : undefined,
      twitter: info.twitter.isRaw ? info.twitter.asRaw.toUtf8() : undefined,
      email: info.email.isRaw ? info.email.asRaw.toUtf8() : undefined,
    };
  }

  /**
   * Get runtime version
   */
  async getRuntimeVersion(): Promise<{
    specName: string;
    specVersion: number;
    implVersion: number;
  }> {
    const api = await this.getSubstrateApi();
    const version = api.runtimeVersion;

    return {
      specName: version.specName.toString(),
      specVersion: version.specVersion.toNumber(),
      implVersion: version.implVersion.toNumber(),
    };
  }
}

/**
 * Create dual provider instance
 */
export function createDualProvider(
  ethProvider: ethers.providers.Provider,
  network: 'moonbeam' | 'moonriver' | 'moonbase'
): MoonbeamDualProvider {
  return new MoonbeamDualProvider(ethProvider, network);
}

export default MoonbeamDualProvider;
