using System;
using System.Threading.Tasks;
using System.Numerics;
using Nethereum.Web3;
using Nethereum.Web3.Accounts;
using Nethereum.Hex.HexTypes;
using UnityEngine;

namespace Aegis.Core
{
    /// <summary>
    /// Manages Web3 connection and blockchain interactions for Unity.
    /// Uses Nethereum library for Ethereum/Moonbeam compatibility.
    /// </summary>
    public class Web3Manager : IDisposable
    {
        private Web3 _web3;
        private Account _account;
        private NetworkType _networkType;
        private string _rpcUrl;

        // Moonbeam RPC Endpoints
        private static readonly string[] NETWORK_RPCS = new string[]
        {
            "https://rpc.api.moonbeam.network",        // Moonbeam (1284)
            "https://rpc.api.moonriver.moonbeam.network", // Moonriver (1285)
            "https://rpc.api.moonbase.moonbeam.network"  // Moonbase Alpha (1287)
        };

        public Web3Manager(NetworkType network, string customRpcUrl = null)
        {
            _networkType = network;
            _rpcUrl = customRpcUrl ?? GetRpcUrl(network);
        }

        /// <summary>
        /// Initialize Web3 connection.
        /// </summary>
        public async Task Initialize()
        {
            try
            {
                _web3 = new Web3(_rpcUrl);

                // Test connection
                var blockNumber = await _web3.Eth.Blocks.GetBlockNumber.SendRequestAsync();
                Debug.Log($"[Web3Manager] Connected to network. Block: {blockNumber.Value}");
            }
            catch (Exception ex)
            {
                Debug.LogError($"[Web3Manager] Initialization failed: {ex.Message}");
                throw;
            }
        }

        /// <summary>
        /// Connect wallet using private key.
        /// </summary>
        public async Task<bool> ConnectWallet(string privateKey)
        {
            try
            {
                _account = new Account(privateKey);
                _web3 = new Web3(_account, _rpcUrl);

                // Verify connection
                var balance = await _web3.Eth.GetBalance.SendRequestAsync(_account.Address);
                Debug.Log($"[Web3Manager] Wallet connected: {_account.Address}");
                Debug.Log($"[Web3Manager] Balance: {Web3.Convert.FromWei(balance.Value)} DEV");

                return true;
            }
            catch (Exception ex)
            {
                Debug.LogError($"[Web3Manager] Wallet connection failed: {ex.Message}");
                return false;
            }
        }

        /// <summary>
        /// Get current wallet address.
        /// </summary>
        public string GetAddress()
        {
            return _account?.Address;
        }

        /// <summary>
        /// Check if wallet is connected.
        /// </summary>
        public bool IsConnected()
        {
            return _account != null;
        }

        /// <summary>
        /// Get wallet balance in DEV tokens.
        /// </summary>
        public async Task<decimal> GetBalance(string address = null)
        {
            var targetAddress = address ?? _account?.Address;
            if (string.IsNullOrEmpty(targetAddress))
            {
                throw new InvalidOperationException("No address provided and no wallet connected");
            }

            var balance = await _web3.Eth.GetBalance.SendRequestAsync(targetAddress);
            return Web3.Convert.FromWei(balance.Value);
        }

        /// <summary>
        /// Get network information.
        /// </summary>
        public NetworkInfo GetNetworkInfo()
        {
            return new NetworkInfo
            {
                ChainId = (int)_networkType,
                RpcUrl = _rpcUrl,
                NetworkName = _networkType.ToString()
            };
        }

        /// <summary>
        /// Get Web3 instance for advanced operations.
        /// </summary>
        public Web3 GetWeb3Instance()
        {
            return _web3;
        }

        /// <summary>
        /// Send native token (DEV, MOVR, GLMR).
        /// </summary>
        public async Task<string> SendTransaction(string toAddress, decimal amount)
        {
            if (_account == null)
            {
                throw new InvalidOperationException("Wallet not connected");
            }

            var amountWei = Web3.Convert.ToWei(amount);
            var transaction = await _web3.Eth.GetEtherTransferService()
                .TransferEtherAndWaitForReceiptAsync(toAddress, amount);

            return transaction.TransactionHash;
        }

        /// <summary>
        /// Get current gas price.
        /// </summary>
        public async Task<BigInteger> GetGasPrice()
        {
            var gasPrice = await _web3.Eth.GasPrice.SendRequestAsync();
            return gasPrice.Value;
        }

        /// <summary>
        /// Estimate gas for transaction.
        /// </summary>
        public async Task<BigInteger> EstimateGas(string to, string data)
        {
            var gas = await _web3.Eth.Transactions.EstimateGas.SendRequestAsync(
                new Nethereum.RPC.Eth.DTOs.CallInput
                {
                    To = to,
                    Data = data
                }
            );

            return gas.Value;
        }

        private string GetRpcUrl(NetworkType network)
        {
            switch (network)
            {
                case NetworkType.Moonbeam:
                    return NETWORK_RPCS[0];
                case NetworkType.Moonriver:
                    return NETWORK_RPCS[1];
                case NetworkType.MoonbaseAlpha:
                    return NETWORK_RPCS[2];
                default:
                    throw new ArgumentException($"Unknown network: {network}");
            }
        }

        public void Dispose()
        {
            _web3 = null;
            _account = null;
        }
    }

    /// <summary>
    /// Network information.
    /// </summary>
    [Serializable]
    public class NetworkInfo
    {
        public int ChainId;
        public string RpcUrl;
        public string NetworkName;
    }
}
