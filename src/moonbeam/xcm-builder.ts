/**
 * XCM Message Builder for Moonbeam
 *
 * Build and parse XCM (Cross-Consensus Message) for cross-chain operations
 */

import { ethers } from 'ethers';

/**
 * XCM Location (MultiLocation)
 */
export interface XCMLocation {
  parents: number;
  interior: XCMJunction[];
}

/**
 * XCM Junction types
 */
export type XCMJunction =
  | { Parachain: number }
  | { AccountId32: { network: string; id: string } }
  | { AccountKey20: { network: string; key: string } }
  | { PalletInstance: number }
  | { GeneralIndex: number }
  | { GeneralKey: string };

/**
 * XCM Asset
 */
export interface XCMAsset {
  id: XCMAssetId;
  fun: XCMFungibility;
}

/**
 * XCM Asset ID
 */
export type XCMAssetId =
  | { Concrete: XCMLocation }
  | { Abstract: string };

/**
 * XCM Fungibility
 */
export type XCMFungibility =
  | { Fungible: string }
  | { NonFungible: XCMAssetInstance };

/**
 * XCM Asset Instance
 */
export type XCMAssetInstance =
  | { Undefined: null }
  | { Index: number }
  | { Array4: number[] }
  | { Array8: number[] }
  | { Array16: number[] }
  | { Array32: number[] };

/**
 * XCM Instruction types
 */
export type XCMInstruction =
  | { WithdrawAsset: XCMAsset[] }
  | { ReserveAssetDeposited: XCMAsset[] }
  | { ReceiveTeleportedAsset: XCMAsset[] }
  | { DepositAsset: { assets: any; beneficiary: XCMLocation } }
  | { DepositReserveAsset: { assets: any; dest: XCMLocation; xcm: XCMInstruction[] } }
  | { InitiateReserveWithdraw: { assets: any; reserve: XCMLocation; xcm: XCMInstruction[] } }
  | { BuyExecution: { fees: XCMAsset; weightLimit: any } }
  | { ClearOrigin: null };

/**
 * XCM Message Builder
 */
export class XCMMessageBuilder {
  private instructions: XCMInstruction[] = [];

  /**
   * Create parachain location
   */
  static createParachainLocation(parachainId: number): XCMLocation {
    return {
      parents: 1,
      interior: [{ Parachain: parachainId }],
    };
  }

  /**
   * Create account location (AccountKey20 for Ethereum-style)
   */
  static createAccountLocation(
    parachainId: number,
    account: string
  ): XCMLocation {
    return {
      parents: 1,
      interior: [
        { Parachain: parachainId },
        { AccountKey20: { network: 'Any', key: account } },
      ],
    };
  }

  /**
   * Create asset location for native token
   */
  static createNativeAssetLocation(parachainId: number): XCMLocation {
    return {
      parents: 1,
      interior: [{ Parachain: parachainId }],
    };
  }

  /**
   * Create fungible asset
   */
  static createFungibleAsset(
    location: XCMLocation,
    amount: string
  ): XCMAsset {
    return {
      id: { Concrete: location },
      fun: { Fungible: amount },
    };
  }

  /**
   * Add WithdrawAsset instruction
   */
  withdrawAsset(assets: XCMAsset[]): this {
    this.instructions.push({ WithdrawAsset: assets });
    return this;
  }

  /**
   * Add BuyExecution instruction
   */
  buyExecution(fees: XCMAsset, weightLimit: 'Unlimited' | number = 'Unlimited'): this {
    this.instructions.push({
      BuyExecution: {
        fees,
        weightLimit: weightLimit === 'Unlimited' ? { Unlimited: null } : { Limited: weightLimit },
      },
    });
    return this;
  }

  /**
   * Add DepositAsset instruction
   */
  depositAsset(beneficiary: XCMLocation, maxAssets: number = 1): this {
    this.instructions.push({
      DepositAsset: {
        assets: { Wild: maxAssets === 1 ? 'All' : { AllCounted: maxAssets } },
        beneficiary,
      },
    });
    return this;
  }

  /**
   * Add DepositReserveAsset instruction
   */
  depositReserveAsset(
    dest: XCMLocation,
    xcm: XCMInstruction[],
    maxAssets: number = 1
  ): this {
    this.instructions.push({
      DepositReserveAsset: {
        assets: { Wild: maxAssets === 1 ? 'All' : { AllCounted: maxAssets } },
        dest,
        xcm,
      },
    });
    return this;
  }

  /**
   * Add ClearOrigin instruction
   */
  clearOrigin(): this {
    this.instructions.push({ ClearOrigin: null });
    return this;
  }

  /**
   * Build XCM message
   */
  build(): XCMInstruction[] {
    return this.instructions;
  }

  /**
   * Reset builder
   */
  reset(): this {
    this.instructions = [];
    return this;
  }
}

/**
 * Pre-built XCM message templates
 */
export class XCMTemplates {
  /**
   * Transfer native token to another parachain
   */
  static transferToParachain(
    fromParachainId: number,
    toParachainId: number,
    recipient: string,
    amount: string,
    weight: number = 4000000000
  ): XCMInstruction[] {
    const builder = new XCMMessageBuilder();

    const assetLocation = XCMMessageBuilder.createNativeAssetLocation(fromParachainId);
    const asset = XCMMessageBuilder.createFungibleAsset(assetLocation, amount);
    const beneficiary = XCMMessageBuilder.createAccountLocation(toParachainId, recipient);

    return builder
      .withdrawAsset([asset])
      .buyExecution(asset, weight)
      .depositAsset(beneficiary)
      .build();
  }

  /**
   * Transfer XC-20 token to relay chain
   */
  static transferToRelayChain(
    parachainId: number,
    recipient: string,
    amount: string,
    weight: number = 4000000000
  ): XCMInstruction[] {
    const builder = new XCMMessageBuilder();

    const assetLocation = XCMMessageBuilder.createNativeAssetLocation(parachainId);
    const asset = XCMMessageBuilder.createFungibleAsset(assetLocation, amount);

    const beneficiary: XCMLocation = {
      parents: 1,
      interior: [{ AccountId32: { network: 'Any', id: recipient } }],
    };

    return builder
      .withdrawAsset([asset])
      .buyExecution(asset, weight)
      .depositAsset(beneficiary)
      .build();
  }

  /**
   * Reserve transfer from Moonbeam to another parachain
   */
  static reserveTransfer(
    fromParachainId: number,
    toParachainId: number,
    recipient: string,
    amount: string,
    assetLocation: XCMLocation,
    weight: number = 4000000000
  ): XCMInstruction[] {
    const builder = new XCMMessageBuilder();

    const asset = XCMMessageBuilder.createFungibleAsset(assetLocation, amount);
    const beneficiary = XCMMessageBuilder.createAccountLocation(toParachainId, recipient);
    const dest = XCMMessageBuilder.createParachainLocation(toParachainId);

    // Inner XCM to execute on destination
    const innerXCM = new XCMMessageBuilder()
      .buyExecution(asset, weight)
      .depositAsset(beneficiary)
      .build();

    return builder
      .withdrawAsset([asset])
      .depositReserveAsset(dest, innerXCM)
      .build();
  }
}

/**
 * XCM Weight Calculator
 */
export class XCMWeightCalculator {
  // Base weights for instructions (in weight units)
  private static readonly BASE_WEIGHTS: Record<string, number> = {
    WithdrawAsset: 100000000,
    BuyExecution: 100000000,
    DepositAsset: 100000000,
    DepositReserveAsset: 200000000,
    InitiateReserveWithdraw: 200000000,
    TransferAsset: 200000000,
    ClearOrigin: 10000000,
  };

  /**
   * Calculate total weight for XCM message
   */
  static calculateWeight(instructions: XCMInstruction[]): number {
    return instructions.reduce((total, instruction) => {
      const instructionType = Object.keys(instruction)[0];
      const baseWeight = this.BASE_WEIGHTS[instructionType] || 100000000;
      return total + baseWeight;
    }, 0);
  }

  /**
   * Calculate estimated fee for XCM execution
   */
  static calculateFee(weight: number, weightPrice: string): string {
    const weightBN = ethers.BigNumber.from(weight);
    const priceBN = ethers.BigNumber.from(weightPrice);
    return weightBN.mul(priceBN).toString();
  }
}

/**
 * XCM Message Parser
 */
export class XCMMessageParser {
  /**
   * Parse XCM location to human-readable format
   */
  static parseLocation(location: XCMLocation): string {
    if (location.parents === 0 && location.interior.length === 0) {
      return 'Here (current chain)';
    }

    if (location.parents === 1 && location.interior.length === 0) {
      return 'Relay Chain';
    }

    const parts: string[] = [];

    if (location.parents > 0) {
      parts.push(`${location.parents} parent${location.parents > 1 ? 's' : ''} up`);
    }

    location.interior.forEach((junction) => {
      if ('Parachain' in junction) {
        parts.push(`Parachain(${junction.Parachain})`);
      } else if ('AccountKey20' in junction) {
        parts.push(`Account(${junction.AccountKey20.key})`);
      } else if ('AccountId32' in junction) {
        parts.push(`Account(${junction.AccountId32.id})`);
      } else if ('PalletInstance' in junction) {
        parts.push(`Pallet(${junction.PalletInstance})`);
      }
    });

    return parts.join(' → ');
  }

  /**
   * Parse XCM asset to human-readable format
   */
  static parseAsset(asset: XCMAsset): {
    location: string;
    amount?: string;
    instance?: string;
  } {
    const location =
      'Concrete' in asset.id
        ? this.parseLocation(asset.id.Concrete)
        : `Abstract(${asset.id.Abstract})`;

    if ('Fungible' in asset.fun) {
      return {
        location,
        amount: asset.fun.Fungible,
      };
    }

    return {
      location,
      instance: JSON.stringify(asset.fun.NonFungible),
    };
  }

  /**
   * Parse full XCM message
   */
  static parseMessage(instructions: XCMInstruction[]): string[] {
    return instructions.map((instruction) => {
      const type = Object.keys(instruction)[0];
      const data = (instruction as any)[type];

      switch (type) {
        case 'WithdrawAsset':
          return `Withdraw: ${data.map((a: XCMAsset) => this.parseAsset(a).amount).join(', ')}`;
        case 'BuyExecution':
          return `Buy Execution: ${this.parseAsset(data.fees).amount}`;
        case 'DepositAsset':
          return `Deposit to: ${this.parseLocation(data.beneficiary)}`;
        default:
          return type;
      }
    });
  }
}

export default XCMMessageBuilder;
