/**
 * Moonbeam Wallet Connectors
 *
 * Support for popular wallets: MetaMask, Talisman, SubWallet, Polkadot.js
 */

import { ethers } from 'ethers';
import { MOONBEAM_NETWORKS } from './networks';

/**
 * Wallet types supported
 */
export type WalletType = 'metamask' | 'talisman' | 'subwallet' | 'polkadot-js';

/**
 * Wallet info
 */
export interface WalletInfo {
  name: string;
  type: WalletType;
  icon: string;
  installed: boolean;
  downloadUrl?: string;
}

/**
 * Connected wallet
 */
export interface ConnectedWallet {
  type: WalletType;
  address: string;
  provider: ethers.providers.Web3Provider;
  signer: ethers.Signer;
  chainId: number;
}

/**
 * Wallet connection options
 */
export interface WalletConnectOptions {
  network?: 'moonbeam' | 'moonriver' | 'moonbase';
  autoSwitch?: boolean;
}

/**
 * Wallet Manager for Moonbeam
 */
export class MoonbeamWalletManager {
  private connectedWallet?: ConnectedWallet;

  /**
   * Detect installed wallets
   */
  detectWallets(): WalletInfo[] {
    const wallets: WalletInfo[] = [];

    // MetaMask
    wallets.push({
      name: 'MetaMask',
      type: 'metamask',
      icon: '🦊',
      installed: this.isMetaMaskInstalled(),
      downloadUrl: 'https://metamask.io/download',
    });

    // Talisman
    wallets.push({
      name: 'Talisman',
      type: 'talisman',
      icon: '👻',
      installed: this.isTalismanInstalled(),
      downloadUrl: 'https://talisman.xyz',
    });

    // SubWallet
    wallets.push({
      name: 'SubWallet',
      type: 'subwallet',
      icon: '🔷',
      installed: this.isSubWalletInstalled(),
      downloadUrl: 'https://subwallet.app',
    });

    return wallets;
  }

  /**
   * Check if MetaMask is installed
   */
  private isMetaMaskInstalled(): boolean {
    return typeof window !== 'undefined' &&
           typeof (window as any).ethereum !== 'undefined' &&
           (window as any).ethereum.isMetaMask === true;
  }

  /**
   * Check if Talisman is installed
   */
  private isTalismanInstalled(): boolean {
    return typeof window !== 'undefined' &&
           typeof (window as any).talismanEth !== 'undefined';
  }

  /**
   * Check if SubWallet is installed
   */
  private isSubWalletInstalled(): boolean {
    return typeof window !== 'undefined' &&
           typeof (window as any).SubWallet !== 'undefined';
  }

  /**
   * Connect to wallet
   */
  async connect(
    walletType: WalletType,
    options: WalletConnectOptions = {}
  ): Promise<ConnectedWallet> {
    let ethereum: any;

    switch (walletType) {
      case 'metamask':
        if (!this.isMetaMaskInstalled()) {
          throw new Error('MetaMask is not installed');
        }
        ethereum = (window as any).ethereum;
        break;

      case 'talisman':
        if (!this.isTalismanInstalled()) {
          throw new Error('Talisman is not installed');
        }
        ethereum = (window as any).talismanEth;
        break;

      case 'subwallet':
        if (!this.isSubWalletInstalled()) {
          throw new Error('SubWallet is not installed');
        }
        ethereum = (window as any).SubWallet;
        break;

      default:
        throw new Error(`Unsupported wallet type: ${walletType}`);
    }

    // Request account access
    const accounts = await ethereum.request({
      method: 'eth_requestAccounts',
    });

    if (!accounts || accounts.length === 0) {
      throw new Error('No accounts found');
    }

    const provider = new ethers.providers.Web3Provider(ethereum);
    const signer = provider.getSigner();
    const address = accounts[0];
    const network = await provider.getNetwork();

    this.connectedWallet = {
      type: walletType,
      address,
      provider,
      signer,
      chainId: network.chainId,
    };

    // Auto-switch network if requested
    if (options.network && options.autoSwitch) {
      await this.switchNetwork(options.network);
    }

    // Listen for account changes
    ethereum.on('accountsChanged', (accounts: string[]) => {
      if (accounts.length === 0) {
        this.disconnect();
      } else {
        if (this.connectedWallet) {
          this.connectedWallet.address = accounts[0];
        }
      }
    });

    // Listen for chain changes
    ethereum.on('chainChanged', () => {
      window.location.reload();
    });

    return this.connectedWallet;
  }

  /**
   * Disconnect wallet
   */
  disconnect(): void {
    this.connectedWallet = undefined;
  }

  /**
   * Get connected wallet
   */
  getConnectedWallet(): ConnectedWallet | undefined {
    return this.connectedWallet;
  }

  /**
   * Switch to Moonbeam network
   */
  async switchNetwork(
    network: 'moonbeam' | 'moonriver' | 'moonbase'
  ): Promise<void> {
    if (!this.connectedWallet) {
      throw new Error('No wallet connected');
    }

    const config = MOONBEAM_NETWORKS[network];
    const chainIdHex = `0x${config.chainId.toString(16)}`;

    try {
      await this.connectedWallet.provider.send('wallet_switchEthereumChain', [
        { chainId: chainIdHex },
      ]);
    } catch (error: any) {
      // Chain not added, try to add it
      if (error.code === 4902) {
        await this.addNetwork(network);
      } else {
        throw error;
      }
    }
  }

  /**
   * Add Moonbeam network to wallet
   */
  async addNetwork(
    network: 'moonbeam' | 'moonriver' | 'moonbase'
  ): Promise<void> {
    if (!this.connectedWallet) {
      throw new Error('No wallet connected');
    }

    const config = MOONBEAM_NETWORKS[network];
    const chainIdHex = `0x${config.chainId.toString(16)}`;

    await this.connectedWallet.provider.send('wallet_addEthereumChain', [
      {
        chainId: chainIdHex,
        chainName: config.name,
        nativeCurrency: config.nativeCurrency,
        rpcUrls: config.rpcUrls,
        blockExplorerUrls: [config.explorerUrl],
      },
    ]);
  }

  /**
   * Sign message
   */
  async signMessage(message: string): Promise<string> {
    if (!this.connectedWallet) {
      throw new Error('No wallet connected');
    }

    return await this.connectedWallet.signer.signMessage(message);
  }

  /**
   * Sign typed data (EIP-712)
   */
  async signTypedData(
    domain: ethers.TypedDataDomain,
    types: Record<string, ethers.TypedDataField[]>,
    value: Record<string, any>
  ): Promise<string> {
    if (!this.connectedWallet) {
      throw new Error('No wallet connected');
    }

    return await (this.connectedWallet.signer as any)._signTypedData(
      domain,
      types,
      value
    );
  }

  /**
   * Get balance
   */
  async getBalance(): Promise<ethers.BigNumber> {
    if (!this.connectedWallet) {
      throw new Error('No wallet connected');
    }

    return await this.connectedWallet.provider.getBalance(
      this.connectedWallet.address
    );
  }

  /**
   * Send transaction
   */
  async sendTransaction(
    tx: ethers.providers.TransactionRequest
  ): Promise<ethers.providers.TransactionResponse> {
    if (!this.connectedWallet) {
      throw new Error('No wallet connected');
    }

    return await this.connectedWallet.signer.sendTransaction(tx);
  }

  /**
   * Watch for transaction
   */
  async waitForTransaction(
    txHash: string,
    confirmations: number = 1
  ): Promise<ethers.providers.TransactionReceipt> {
    if (!this.connectedWallet) {
      throw new Error('No wallet connected');
    }

    return await this.connectedWallet.provider.waitForTransaction(
      txHash,
      confirmations
    );
  }

  /**
   * Check if on correct network
   */
  async isCorrectNetwork(
    expectedNetwork: 'moonbeam' | 'moonriver' | 'moonbase'
  ): Promise<boolean> {
    if (!this.connectedWallet) {
      return false;
    }

    const expectedChainId = MOONBEAM_NETWORKS[expectedNetwork].chainId;
    return this.connectedWallet.chainId === expectedChainId;
  }

  /**
   * Get current network name
   */
  getCurrentNetwork(): 'moonbeam' | 'moonriver' | 'moonbase' | 'unknown' {
    if (!this.connectedWallet) {
      return 'unknown';
    }

    switch (this.connectedWallet.chainId) {
      case 1284:
        return 'moonbeam';
      case 1285:
        return 'moonriver';
      case 1287:
        return 'moonbase';
      default:
        return 'unknown';
    }
  }

  /**
   * Request permission for account access
   */
  async requestPermissions(): Promise<any> {
    if (!this.connectedWallet) {
      throw new Error('No wallet connected');
    }

    return await this.connectedWallet.provider.send(
      'wallet_requestPermissions',
      [{ eth_accounts: {} }]
    );
  }

  /**
   * Get wallet permissions
   */
  async getPermissions(): Promise<any> {
    if (!this.connectedWallet) {
      throw new Error('No wallet connected');
    }

    return await this.connectedWallet.provider.send('wallet_getPermissions', []);
  }
}

/**
 * React Hook for Wallet Connection (example)
 */
export function useWalletConnect() {
  const manager = new MoonbeamWalletManager();

  return {
    detectWallets: () => manager.detectWallets(),
    connect: (type: WalletType, options?: WalletConnectOptions) =>
      manager.connect(type, options),
    disconnect: () => manager.disconnect(),
    getWallet: () => manager.getConnectedWallet(),
    switchNetwork: (network: 'moonbeam' | 'moonriver' | 'moonbase') =>
      manager.switchNetwork(network),
    signMessage: (message: string) => manager.signMessage(message),
    getBalance: () => manager.getBalance(),
    sendTransaction: (tx: ethers.providers.TransactionRequest) =>
      manager.sendTransaction(tx),
  };
}

/**
 * Helper function to create wallet manager
 */
export function createWalletManager(): MoonbeamWalletManager {
  return new MoonbeamWalletManager();
}

export default MoonbeamWalletManager;
