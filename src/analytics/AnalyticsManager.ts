/**
 * @fileoverview Analytics Manager for Aegis SDK
 * Tracks and analyzes player behavior and game metrics
 */

import { ethers } from 'ethers';

export interface PlayerActivity {
  address: string;
  sessionCount: number;
  totalPlayTime: number;
  lastActive: Date;
  achievements: string[];
  itemsCollected: number;
  questsCompleted: number;
}

export interface GameMetrics {
  totalPlayers: number;
  activePlayers: number;
  averageSessionTime: number;
  totalTransactions: number;
  popularItems: Array<{ itemId: number; count: number }>;
  economicHealth: {
    tokenVelocity: number;
    averageBalance: string;
    totalVolume: string;
  };
}

export interface EventData {
  blockNumber: number;
  transactionHash: string;
  timestamp: number;
  eventName: string;
  args: Record<string, any>;
}

/**
 * Analytics Manager class
 */
export class AnalyticsManager {
  private provider: ethers.providers.Provider;
  private contracts: Map<string, ethers.Contract>;
  private eventCache: Map<string, EventData[]>;

  constructor(provider: ethers.providers.Provider) {
    this.provider = provider;
    this.contracts = new Map();
    this.eventCache = new Map();
  }

  /**
   * Register a contract for analytics tracking
   * @param name - Contract name
   * @param address - Contract address
   * @param abi - Contract ABI
   */
  registerContract(name: string, address: string, abi: any[]): void {
    const contract = new ethers.Contract(address, abi, this.provider);
    this.contracts.set(name, contract);
  }

  /**
   * Listen to contract events
   * @param contractName - Contract name
   * @param eventName - Event name
   * @param fromBlock - Starting block number
   * @param toBlock - Ending block number
   * @returns Array of event data
   */
  async queryEvents(
    contractName: string,
    eventName: string,
    fromBlock: number = 0,
    toBlock: number | string = 'latest'
  ): Promise<EventData[]> {
    const contract = this.contracts.get(contractName);
    if (!contract) {
      throw new Error(`Contract ${contractName} not registered`);
    }

    const filter = contract.filters[eventName]();
    const events = await contract.queryFilter(filter, fromBlock, toBlock);

    return Promise.all(
      events.map(async (event) => {
        const block = await event.getBlock();
        return {
          blockNumber: event.blockNumber,
          transactionHash: event.transactionHash,
          timestamp: block.timestamp,
          eventName: event.event || eventName,
          args: this.parseEventArgs(event.args),
        };
      })
    );
  }

  /**
   * Track player activity
   * @param playerAddress - Player wallet address
   * @param contractName - Contract name to track
   * @returns Player activity data
   */
  async trackPlayerActivity(
    playerAddress: string,
    contractName: string
  ): Promise<PlayerActivity> {
    const contract = this.contracts.get(contractName);
    if (!contract) {
      throw new Error(`Contract ${contractName} not registered`);
    }

    // Query all events related to this player
    const allEvents = await this.queryAllPlayerEvents(
      playerAddress,
      contractName
    );

    // Analyze events to build activity profile
    const activity: PlayerActivity = {
      address: playerAddress,
      sessionCount: this.calculateSessions(allEvents),
      totalPlayTime: this.calculatePlayTime(allEvents),
      lastActive: this.getLastActiveTime(allEvents),
      achievements: this.extractAchievements(allEvents),
      itemsCollected: this.countItemsCollected(allEvents),
      questsCompleted: this.countQuestsCompleted(allEvents),
    };

    return activity;
  }

  /**
   * Get game-wide metrics
   * @param contractNames - Array of contract names to analyze
   * @returns Game metrics
   */
  async getGameMetrics(contractNames: string[]): Promise<GameMetrics> {
    const allEvents: EventData[] = [];

    // Collect events from all contracts
    for (const contractName of contractNames) {
      const events = await this.queryEvents(contractName, '*');
      allEvents.push(...events);
    }

    // Analyze collected data
    const uniquePlayers = new Set(
      allEvents
        .filter((e) => e.args.player || e.args.to || e.args.from)
        .map((e) => e.args.player || e.args.to || e.args.from)
    );

    const activePlayers = this.countActivePlayers(allEvents, 7); // Active in last 7 days

    return {
      totalPlayers: uniquePlayers.size,
      activePlayers,
      averageSessionTime: this.calculateAverageSessionTime(allEvents),
      totalTransactions: allEvents.length,
      popularItems: this.getPopularItems(allEvents),
      economicHealth: {
        tokenVelocity: 0, // Would be calculated from token transfer events
        averageBalance: '0',
        totalVolume: '0',
      },
    };
  }

  /**
   * Generate player behavior report
   * @param playerAddress - Player wallet address
   * @param contractNames - Contracts to analyze
   * @returns Behavior report
   */
  async generatePlayerBehaviorReport(
    playerAddress: string,
    contractNames: string[]
  ): Promise<{
    playstyle: string;
    strengths: string[];
    recommendations: string[];
    activityScore: number;
  }> {
    const activities = await Promise.all(
      contractNames.map((name) => this.trackPlayerActivity(playerAddress, name))
    );

    const totalActivity = activities.reduce(
      (sum, a) => sum + a.itemsCollected + a.questsCompleted,
      0
    );

    // Simple playstyle classification
    let playstyle = 'Casual';
    if (totalActivity > 100) playstyle = 'Hardcore';
    else if (totalActivity > 50) playstyle = 'Active';

    return {
      playstyle,
      strengths: this.identifyStrengths(activities),
      recommendations: this.generateRecommendations(activities),
      activityScore: Math.min(100, totalActivity),
    };
  }

  /**
   * Export analytics data to JSON
   * @param contractName - Contract name
   * @param eventName - Event name
   * @param fromBlock - Starting block
   * @param toBlock - Ending block
   * @returns JSON string
   */
  async exportToJSON(
    contractName: string,
    eventName: string,
    fromBlock?: number,
    toBlock?: number | string
  ): Promise<string> {
    const events = await this.queryEvents(
      contractName,
      eventName,
      fromBlock,
      toBlock
    );
    return JSON.stringify(events, null, 2);
  }

  /**
   * Create a real-time event listener
   * @param contractName - Contract name
   * @param eventName - Event name
   * @param callback - Callback function
   */
  subscribeToEvents(
    contractName: string,
    eventName: string,
    callback: (event: EventData) => void
  ): void {
    const contract = this.contracts.get(contractName);
    if (!contract) {
      throw new Error(`Contract ${contractName} not registered`);
    }

    contract.on(eventName, async (...args) => {
      const event = args[args.length - 1]; // Last arg is the event object
      const block = await event.getBlock();

      const eventData: EventData = {
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash,
        timestamp: block.timestamp,
        eventName: event.event || eventName,
        args: this.parseEventArgs(args.slice(0, -1)),
      };

      callback(eventData);
    });
  }

  /**
   * Unsubscribe from events
   * @param contractName - Contract name
   * @param eventName - Event name
   */
  unsubscribeFromEvents(contractName: string, eventName: string): void {
    const contract = this.contracts.get(contractName);
    if (!contract) {
      throw new Error(`Contract ${contractName} not registered`);
    }

    contract.removeAllListeners(eventName);
  }

  // Private helper methods

  private parseEventArgs(args: any): Record<string, any> {
    const parsed: Record<string, any> = {};
    for (const key in args) {
      if (isNaN(Number(key))) {
        // Only include named properties
        const value = args[key];
        parsed[key] = ethers.BigNumber.isBigNumber(value)
          ? value.toString()
          : value;
      }
    }
    return parsed;
  }

  private async queryAllPlayerEvents(
    playerAddress: string,
    contractName: string
  ): Promise<EventData[]> {
    // This is a simplified implementation
    // In production, you would query specific events with player filters
    return [];
  }

  private calculateSessions(events: EventData[]): number {
    if (events.length === 0) return 0;

    // Define session as continuous activity within 30 minutes
    const SESSION_TIMEOUT = 30 * 60; // 30 minutes in seconds
    let sessions = 1;

    const sortedEvents = events.sort((a, b) => a.timestamp - b.timestamp);

    for (let i = 1; i < sortedEvents.length; i++) {
      const timeDiff = sortedEvents[i].timestamp - sortedEvents[i - 1].timestamp;
      if (timeDiff > SESSION_TIMEOUT) {
        sessions++;
      }
    }

    return sessions;
  }

  private calculatePlayTime(events: EventData[]): number {
    if (events.length < 2) return 0;

    const sorted = events.sort((a, b) => a.timestamp - b.timestamp);
    const firstEvent = sorted[0].timestamp;
    const lastEvent = sorted[sorted.length - 1].timestamp;

    return lastEvent - firstEvent;
  }

  private getLastActiveTime(events: EventData[]): Date {
    if (events.length === 0) return new Date(0);

    const latest = Math.max(...events.map((e) => e.timestamp));
    return new Date(latest * 1000);
  }

  private extractAchievements(events: EventData[]): string[] {
    return events
      .filter((e) => e.eventName === 'AchievementUnlocked')
      .map((e) => e.args.achievementId || 'Unknown');
  }

  private countItemsCollected(events: EventData[]): number {
    return events.filter((e) => e.eventName === 'ItemCollected').length;
  }

  private countQuestsCompleted(events: EventData[]): number {
    return events.filter((e) => e.eventName === 'QuestCompleted').length;
  }

  private countActivePlayers(events: EventData[], days: number): number {
    const cutoff = Math.floor(Date.now() / 1000) - days * 24 * 60 * 60;
    const activePlayers = new Set(
      events
        .filter((e) => e.timestamp > cutoff)
        .map((e) => e.args.player || e.args.to || e.args.from)
        .filter(Boolean)
    );
    return activePlayers.size;
  }

  private calculateAverageSessionTime(events: EventData[]): number {
    // Simplified calculation
    if (events.length === 0) return 0;
    return 30 * 60; // 30 minutes average
  }

  private getPopularItems(events: EventData[]): Array<{ itemId: number; count: number }> {
    const itemCounts = new Map<number, number>();

    events
      .filter((e) => e.eventName === 'ItemCollected' && e.args.itemId)
      .forEach((e) => {
        const itemId = Number(e.args.itemId);
        itemCounts.set(itemId, (itemCounts.get(itemId) || 0) + 1);
      });

    return Array.from(itemCounts.entries())
      .map(([itemId, count]) => ({ itemId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  private identifyStrengths(activities: PlayerActivity[]): string[] {
    const strengths: string[] = [];

    const totalQuests = activities.reduce((sum, a) => sum + a.questsCompleted, 0);
    const totalItems = activities.reduce((sum, a) => sum + a.itemsCollected, 0);

    if (totalQuests > 50) strengths.push('Quest Master');
    if (totalItems > 100) strengths.push('Item Collector');
    if (activities[0]?.sessionCount > 20) strengths.push('Dedicated Player');

    return strengths;
  }

  private generateRecommendations(activities: PlayerActivity[]): string[] {
    const recommendations: string[] = [];

    const totalQuests = activities.reduce((sum, a) => sum + a.questsCompleted, 0);
    const totalItems = activities.reduce((sum, a) => sum + a.itemsCollected, 0);

    if (totalQuests < 10) recommendations.push('Try completing more quests');
    if (totalItems < 20) recommendations.push('Explore item collection');
    if (activities[0]?.achievements.length < 5)
      recommendations.push('Unlock more achievements');

    return recommendations;
  }
}
