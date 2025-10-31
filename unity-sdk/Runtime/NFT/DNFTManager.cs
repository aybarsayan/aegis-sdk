using System;
using System.Threading.Tasks;
using System.Numerics;
using Nethereum.Web3;
using Nethereum.Contracts;
using Nethereum.ABI.FunctionEncoding.Attributes;
using UnityEngine;
using Aegis.Core;

namespace Aegis.NFT
{
    /// <summary>
    /// Manages Dynamic NFT operations in Unity.
    /// Handles minting, evolution, and metadata updates.
    /// </summary>
    public class DNFTManager : IDisposable
    {
        private Web3Manager _web3Manager;
        private string _contractAddress;
        private Contract _contract;

        // ABI for essential functions (simplified)
        private const string CONTRACT_ABI = @"[
            {
                ""inputs"": [{""type"":""address""},{""type"":""string""}],
                ""name"": ""safeMint"",
                ""outputs"": [],
                ""stateMutability"": ""nonpayable"",
                ""type"": ""function""
            },
            {
                ""inputs"": [{""type"":""uint256""},{""type"":""uint256""}],
                ""name"": ""addExperience"",
                ""outputs"": [],
                ""stateMutability"": ""nonpayable"",
                ""type"": ""function""
            },
            {
                ""inputs"": [{""type"":""uint256""}],
                ""name"": ""getEvolutionLevel"",
                ""outputs"": [{""type"":""uint256""}],
                ""stateMutability"": ""view"",
                ""type"": ""function""
            },
            {
                ""inputs"": [{""type"":""uint256""}],
                ""name"": ""getExperience"",
                ""outputs"": [{""type"":""uint256""}],
                ""stateMutability"": ""view"",
                ""type"": ""function""
            },
            {
                ""inputs"": [{""type"":""uint256""}],
                ""name"": ""tokenURI"",
                ""outputs"": [{""type"":""string""}],
                ""stateMutability"": ""view"",
                ""type"": ""function""
            },
            {
                ""inputs"": [{""type"":""address""}],
                ""name"": ""balanceOf"",
                ""outputs"": [{""type"":""uint256""}],
                ""stateMutability"": ""view"",
                ""type"": ""function""
            }
        ]";

        public DNFTManager(Web3Manager web3Manager, string contractAddress)
        {
            _web3Manager = web3Manager;
            _contractAddress = contractAddress;
        }

        public async Task Initialize()
        {
            var web3 = _web3Manager.GetWeb3Instance();
            _contract = web3.Eth.GetContract(CONTRACT_ABI, _contractAddress);
            Debug.Log($"[DNFTManager] Initialized with contract: {_contractAddress}");
        }

        /// <summary>
        /// Mint a new dynamic NFT.
        /// </summary>
        public async Task<MintResult> Mint(string toAddress, NFTMetadata metadata)
        {
            try
            {
                // Upload metadata to IPFS/Arweave first
                var metadataUri = await UploadMetadata(metadata);

                // Call safeMint function
                var mintFunction = _contract.GetFunction("safeMint");
                var receipt = await mintFunction.SendTransactionAndWaitForReceiptAsync(
                    _web3Manager.GetAddress(),
                    new HexBigInteger(300000), // gas limit
                    null, // gas price (auto)
                    null, // value
                    toAddress,
                    metadataUri
                );

                // Extract token ID from logs
                var tokenId = ExtractTokenIdFromReceipt(receipt);

                Debug.Log($"[DNFTManager] Minted NFT #{tokenId} to {toAddress}");

                return new MintResult
                {
                    Success = true,
                    TokenId = tokenId,
                    TransactionHash = receipt.TransactionHash,
                    MetadataUri = metadataUri
                };
            }
            catch (Exception ex)
            {
                Debug.LogError($"[DNFTManager] Mint failed: {ex.Message}");
                return new MintResult { Success = false, Error = ex.Message };
            }
        }

        /// <summary>
        /// Add experience points to an NFT.
        /// </summary>
        public async Task<bool> AddExperience(BigInteger tokenId, BigInteger amount)
        {
            try
            {
                var function = _contract.GetFunction("addExperience");
                var receipt = await function.SendTransactionAndWaitForReceiptAsync(
                    _web3Manager.GetAddress(),
                    new HexBigInteger(150000),
                    null,
                    null,
                    tokenId,
                    amount
                );

                Debug.Log($"[DNFTManager] Added {amount} XP to NFT #{tokenId}");
                return receipt.Status.Value == 1;
            }
            catch (Exception ex)
            {
                Debug.LogError($"[DNFTManager] AddExperience failed: {ex.Message}");
                return false;
            }
        }

        /// <summary>
        /// Get NFT evolution level.
        /// </summary>
        public async Task<int> GetEvolutionLevel(BigInteger tokenId)
        {
            var function = _contract.GetFunction("getEvolutionLevel");
            var level = await function.CallAsync<BigInteger>(tokenId);
            return (int)level;
        }

        /// <summary>
        /// Get NFT experience points.
        /// </summary>
        public async Task<BigInteger> GetExperience(BigInteger tokenId)
        {
            var function = _contract.GetFunction("getExperience");
            return await function.CallAsync<BigInteger>(tokenId);
        }

        /// <summary>
        /// Get NFT metadata URI.
        /// </summary>
        public async Task<string> GetTokenURI(BigInteger tokenId)
        {
            var function = _contract.GetFunction("tokenURI");
            return await function.CallAsync<string>(tokenId);
        }

        /// <summary>
        /// Get NFT balance of address.
        /// </summary>
        public async Task<int> GetBalance(string address)
        {
            var function = _contract.GetFunction("balanceOf");
            var balance = await function.CallAsync<BigInteger>(address);
            return (int)balance;
        }

        /// <summary>
        /// Get complete NFT data.
        /// </summary>
        public async Task<NFTData> GetNFTData(BigInteger tokenId)
        {
            var level = await GetEvolutionLevel(tokenId);
            var experience = await GetExperience(tokenId);
            var uri = await GetTokenURI(tokenId);

            return new NFTData
            {
                TokenId = tokenId,
                EvolutionLevel = level,
                Experience = experience,
                MetadataUri = uri
            };
        }

        /// <summary>
        /// Calculate XP required for next level.
        /// </summary>
        public BigInteger CalculateRequiredXP(int currentLevel)
        {
            // XP required = level * 100 (matches contract logic)
            return currentLevel * 100;
        }

        /// <summary>
        /// Upload metadata to decentralized storage.
        /// </summary>
        private async Task<string> UploadMetadata(NFTMetadata metadata)
        {
            // TODO: Implement actual IPFS/Arweave upload
            // For now, return a mock URI
            Debug.LogWarning("[DNFTManager] Using mock metadata URI. Implement IPFS upload.");

            var json = UnityEngine.JsonUtility.ToJson(metadata);
            var mockUri = $"ipfs://QmMock{UnityEngine.Random.Range(1000, 9999)}";

            return mockUri;
        }

        private BigInteger ExtractTokenIdFromReceipt(
            Nethereum.RPC.Eth.DTOs.TransactionReceipt receipt
        )
        {
            // Extract token ID from Transfer event logs
            // Simplified - in production, properly decode event logs
            if (receipt.Logs.Count > 0)
            {
                // Token ID is typically the last topic in Transfer event
                var log = receipt.Logs[0];
                if (log.Topics.Length >= 4)
                {
                    var tokenIdHex = log.Topics[3];
                    return BigInteger.Parse(
                        tokenIdHex.ToString().Replace("0x", ""),
                        System.Globalization.NumberStyles.HexNumber
                    );
                }
            }

            return 1; // Default fallback
        }

        public void Dispose()
        {
            _contract = null;
        }
    }

    #region Data Classes

    /// <summary>
    /// NFT metadata structure.
    /// </summary>
    [Serializable]
    public class NFTMetadata
    {
        public string Name;
        public string Description;
        public string Image;
        public NFTAttributes Attributes;
    }

    [Serializable]
    public class NFTAttributes
    {
        public string CharacterClass;
        public int Strength;
        public int Intelligence;
        public int Dexterity;
        public string Rarity;
    }

    /// <summary>
    /// Complete NFT data.
    /// </summary>
    [Serializable]
    public class NFTData
    {
        public BigInteger TokenId;
        public int EvolutionLevel;
        public BigInteger Experience;
        public string MetadataUri;
    }

    /// <summary>
    /// Result of mint operation.
    /// </summary>
    [Serializable]
    public class MintResult
    {
        public bool Success;
        public BigInteger TokenId;
        public string TransactionHash;
        public string MetadataUri;
        public string Error;
    }

    #endregion
}
