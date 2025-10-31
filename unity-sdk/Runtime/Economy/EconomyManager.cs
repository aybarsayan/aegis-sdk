using System;
using System.Threading.Tasks;
using System.Numerics;
using Nethereum.Web3;
using Nethereum.Contracts;
using Nethereum.Hex.HexTypes;
using UnityEngine;
using Aegis.Core;

namespace Aegis.Economy
{
    /// <summary>
    /// Manages game economy and token operations in Unity.
    /// Handles rewards, spending, and economic analytics.
    /// </summary>
    public class EconomyManager : IDisposable
    {
        private Web3Manager _web3Manager;
        private string _contractAddress;
        private Contract _contract;

        // Simplified ABI
        private const string CONTRACT_ABI = @"[
            {
                ""inputs"": [{""type"":""address""}],
                ""name"": ""balanceOf"",
                ""outputs"": [{""type"":""uint256""}],
                ""stateMutability"": ""view"",
                ""type"": ""function""
            },
            {
                ""inputs"": [{""type"":""address""}],
                ""name"": ""totalEarned"",
                ""outputs"": [{""type"":""uint256""}],
                ""stateMutability"": ""view"",
                ""type"": ""function""
            },
            {
                ""inputs"": [{""type"":""address""}],
                ""name"": ""totalSpent"",
                ""outputs"": [{""type"":""uint256""}],
                ""stateMutability"": ""view"",
                ""type"": ""function""
            },
            {
                ""inputs"": [{""type"":""uint256""}],
                ""name"": ""getEffectiveDropRate"",
                ""outputs"": [{""type"":""uint256""}],
                ""stateMutability"": ""view"",
                ""type"": ""function""
            },
            {
                ""inputs"": [{""type"":""uint256""}],
                ""name"": ""getEffectiveCraftingCost"",
                ""outputs"": [{""type"":""uint256""}],
                ""stateMutability"": ""view"",
                ""type"": ""function""
            },
            {
                ""inputs"": [],
                ""name"": ""getEconomyHealth"",
                ""outputs"": [{""type"":""uint256""},{""type"":""uint256""},{""type"":""uint256""}],
                ""stateMutability"": ""view"",
                ""type"": ""function""
            }
        ]";

        public EconomyManager(Web3Manager web3Manager, string contractAddress)
        {
            _web3Manager = web3Manager;
            _contractAddress = contractAddress;
        }

        public async Task Initialize()
        {
            var web3 = _web3Manager.GetWeb3Instance();
            _contract = web3.Eth.GetContract(CONTRACT_ABI, _contractAddress);
            Debug.Log($"[EconomyManager] Initialized with contract: {_contractAddress}");
        }

        /// <summary>
        /// Get token balance of address.
        /// </summary>
        public async Task<decimal> GetBalance(string address)
        {
            var function = _contract.GetFunction("balanceOf");
            var balance = await function.CallAsync<BigInteger>(address);
            return Web3.Convert.FromWei(balance);
        }

        /// <summary>
        /// Get total tokens earned by player.
        /// </summary>
        public async Task<decimal> GetTotalEarned(string address)
        {
            var function = _contract.GetFunction("totalEarned");
            var earned = await function.CallAsync<BigInteger>(address);
            return Web3.Convert.FromWei(earned);
        }

        /// <summary>
        /// Get total tokens spent by player.
        /// </summary>
        public async Task<decimal> GetTotalSpent(string address)
        {
            var function = _contract.GetFunction("totalSpent");
            var spent = await function.CallAsync<BigInteger>(address);
            return Web3.Convert.FromWei(spent);
        }

        /// <summary>
        /// Get player's complete economic stats.
        /// </summary>
        public async Task<PlayerEconomicStats> GetPlayerStats(string address)
        {
            var balance = await GetBalance(address);
            var earned = await GetTotalEarned(address);
            var spent = await GetTotalSpent(address);

            return new PlayerEconomicStats
            {
                Address = address,
                Balance = balance,
                TotalEarned = earned,
                TotalSpent = spent,
                NetWorth = balance,
                SpendingRate = earned > 0 ? (float)(spent / earned) : 0
            };
        }

        /// <summary>
        /// Get effective drop rate for an item.
        /// </summary>
        public async Task<float> GetDropRate(int itemId)
        {
            var function = _contract.GetFunction("getEffectiveDropRate");
            var rate = await function.CallAsync<BigInteger>(itemId);
            // Rate is in basis points (10000 = 100%)
            return (float)rate / 10000f;
        }

        /// <summary>
        /// Get effective crafting cost for an item.
        /// </summary>
        public async Task<decimal> GetCraftingCost(int itemId)
        {
            var function = _contract.GetFunction("getEffectiveCraftingCost");
            var cost = await function.CallAsync<BigInteger>(itemId);
            return Web3.Convert.FromWei(cost);
        }

        /// <summary>
        /// Get economy health metrics.
        /// </summary>
        public async Task<EconomyHealth> GetEconomyHealth()
        {
            var function = _contract.GetFunction("getEconomyHealth");
            var result = await function.CallDeserializingToObjectAsync<EconomyHealthDTO>();

            return new EconomyHealth
            {
                CirculatingSupply = Web3.Convert.FromWei(result.CirculatingSupply),
                UtilizationRate = (float)result.UtilizationRate / 10000f,
                VelocityRate = (float)result.VelocityRate / 10000f
            };
        }

        /// <summary>
        /// Calculate item drop chance based on current rates.
        /// </summary>
        public async Task<bool> RollItemDrop(int itemId)
        {
            var dropRate = await GetDropRate(itemId);
            var randomValue = UnityEngine.Random.value;

            return randomValue <= dropRate;
        }

        /// <summary>
        /// Check if player can afford crafting.
        /// </summary>
        public async Task<bool> CanAffordCrafting(string address, int itemId)
        {
            var balance = await GetBalance(address);
            var cost = await GetCraftingCost(itemId);

            return balance >= cost;
        }

        /// <summary>
        /// Get recommended item pricing based on economy state.
        /// </summary>
        public async Task<decimal> GetRecommendedPrice(int itemId, string itemType)
        {
            var health = await GetEconomyHealth();
            var baseCost = await GetCraftingCost(itemId);

            // Adjust price based on economy health
            var priceMultiplier = 1.0m;

            if (health.UtilizationRate > 0.8f)
            {
                // High utilization - increase prices
                priceMultiplier = 1.2m;
            }
            else if (health.UtilizationRate < 0.3f)
            {
                // Low utilization - decrease prices to stimulate economy
                priceMultiplier = 0.8m;
            }

            return baseCost * priceMultiplier;
        }

        /// <summary>
        /// Analyze player spending patterns.
        /// </summary>
        public async Task<SpendingAnalysis> AnalyzeSpending(string address)
        {
            var stats = await GetPlayerStats(address);

            return new SpendingAnalysis
            {
                IsHealthy = stats.SpendingRate >= 0.3f && stats.SpendingRate <= 0.7f,
                IsHoarder = stats.SpendingRate < 0.3f,
                IsOverspender = stats.SpendingRate > 0.9f,
                Recommendation = GetSpendingRecommendation(stats.SpendingRate)
            };
        }

        private string GetSpendingRecommendation(float spendingRate)
        {
            if (spendingRate < 0.3f)
                return "Consider using more tokens to enhance your gameplay experience!";
            if (spendingRate > 0.9f)
                return "You're spending quickly! Make sure to balance earning and spending.";
            return "Your economy balance is healthy!";
        }

        public void Dispose()
        {
            _contract = null;
        }
    }

    #region Data Classes

    [Serializable]
    public class PlayerEconomicStats
    {
        public string Address;
        public decimal Balance;
        public decimal TotalEarned;
        public decimal TotalSpent;
        public decimal NetWorth;
        public float SpendingRate;
    }

    [Serializable]
    public class EconomyHealth
    {
        public decimal CirculatingSupply;
        public float UtilizationRate;
        public float VelocityRate;
    }

    [Serializable]
    public class SpendingAnalysis
    {
        public bool IsHealthy;
        public bool IsHoarder;
        public bool IsOverspender;
        public string Recommendation;
    }

    // DTO for contract call
    [FunctionOutput]
    public class EconomyHealthDTO : IFunctionOutputDTO
    {
        [Parameter("uint256", "circulatingSupply", 1)]
        public BigInteger CirculatingSupply { get; set; }

        [Parameter("uint256", "utilizationRate", 2)]
        public BigInteger UtilizationRate { get; set; }

        [Parameter("uint256", "velocityRate", 3)]
        public BigInteger VelocityRate { get; set; }
    }

    #endregion
}
