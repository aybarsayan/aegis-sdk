using System;
using System.Threading.Tasks;
using UnityEngine;
using Aegis.Core;
using Aegis.AI;
using Aegis.NFT;
using Aegis.Economy;

namespace Aegis
{
    /// <summary>
    /// Main SDK class for Aegis integration in Unity.
    /// Provides access to AI, NFT, and Economy modules for Web3 game development.
    /// </summary>
    public class AegisSDK : MonoBehaviour
    {
        #region Singleton
        private static AegisSDK _instance;
        public static AegisSDK Instance
        {
            get
            {
                if (_instance == null)
                {
                    GameObject go = new GameObject("AegisSDK");
                    _instance = go.AddComponent<AegisSDK>();
                    DontDestroyOnLoad(go);
                }
                return _instance;
            }
        }
        #endregion

        #region Configuration
        [Header("Network Configuration")]
        [SerializeField] private NetworkType network = NetworkType.MoonbaseAlpha;
        [SerializeField] private string customRpcUrl;

        [Header("Contract Addresses")]
        [SerializeField] private string dnftContractAddress;
        [SerializeField] private string economyContractAddress;

        [Header("AI Configuration")]
        [SerializeField] private AIProviderType defaultAIProvider = AIProviderType.OpenAI;
        [SerializeField] private bool useChainlinkForAI = false;
        #endregion

        #region Modules
        private Web3Manager _web3Manager;
        private AIManager _aiManager;
        private DNFTManager _dnftManager;
        private EconomyManager _economyManager;

        public Web3Manager Web3 => _web3Manager;
        public AIManager AI => _aiManager;
        public DNFTManager DNFT => _dnftManager;
        public EconomyManager Economy => _economyManager;
        #endregion

        #region Events
        public event Action<bool> OnInitialized;
        public event Action<string> OnError;
        #endregion

        #region Initialization
        private void Awake()
        {
            if (_instance != null && _instance != this)
            {
                Destroy(gameObject);
                return;
            }

            _instance = this;
            DontDestroyOnLoad(gameObject);
        }

        /// <summary>
        /// Initialize the Aegis SDK with configuration.
        /// </summary>
        public async Task<bool> Initialize(AegisConfig config = null)
        {
            try
            {
                Debug.Log("[AegisSDK] Initializing...");

                // Apply config if provided
                if (config != null)
                {
                    network = config.Network;
                    customRpcUrl = config.CustomRpcUrl;
                    dnftContractAddress = config.DNFTContractAddress;
                    economyContractAddress = config.EconomyContractAddress;
                    defaultAIProvider = config.DefaultAIProvider;
                }

                // Initialize Web3 Manager
                _web3Manager = new Web3Manager(network, customRpcUrl);
                await _web3Manager.Initialize();

                // Initialize AI Manager
                _aiManager = new AIManager(defaultAIProvider, useChainlinkForAI);
                await _aiManager.Initialize();

                // Initialize DNFT Manager
                if (!string.IsNullOrEmpty(dnftContractAddress))
                {
                    _dnftManager = new DNFTManager(_web3Manager, dnftContractAddress);
                    await _dnftManager.Initialize();
                }

                // Initialize Economy Manager
                if (!string.IsNullOrEmpty(economyContractAddress))
                {
                    _economyManager = new EconomyManager(_web3Manager, economyContractAddress);
                    await _economyManager.Initialize();
                }

                Debug.Log("[AegisSDK] Initialization successful!");
                OnInitialized?.Invoke(true);
                return true;
            }
            catch (Exception ex)
            {
                Debug.LogError($"[AegisSDK] Initialization failed: {ex.Message}");
                OnError?.Invoke(ex.Message);
                OnInitialized?.Invoke(false);
                return false;
            }
        }

        /// <summary>
        /// Connect wallet to the SDK.
        /// </summary>
        public async Task<bool> ConnectWallet(string privateKey)
        {
            try
            {
                return await _web3Manager.ConnectWallet(privateKey);
            }
            catch (Exception ex)
            {
                Debug.LogError($"[AegisSDK] Wallet connection failed: {ex.Message}");
                OnError?.Invoke(ex.Message);
                return false;
            }
        }

        /// <summary>
        /// Get current wallet address.
        /// </summary>
        public string GetWalletAddress()
        {
            return _web3Manager?.GetAddress();
        }

        /// <summary>
        /// Check if SDK is ready to use.
        /// </summary>
        public bool IsReady()
        {
            return _web3Manager != null && _web3Manager.IsConnected();
        }
        #endregion

        #region Quick Access Methods

        /// <summary>
        /// Generate AI response with default provider.
        /// </summary>
        public async Task<string> GenerateAIResponse(string prompt)
        {
            if (_aiManager == null)
            {
                Debug.LogError("[AegisSDK] AI Manager not initialized");
                return null;
            }

            return await _aiManager.Generate(prompt);
        }

        /// <summary>
        /// Mint a new dynamic NFT.
        /// </summary>
        public async Task<MintResult> MintNFT(string toAddress, NFTMetadata metadata)
        {
            if (_dnftManager == null)
            {
                Debug.LogError("[AegisSDK] DNFT Manager not initialized");
                return null;
            }

            return await _dnftManager.Mint(toAddress, metadata);
        }

        /// <summary>
        /// Get player's token balance.
        /// </summary>
        public async Task<decimal> GetTokenBalance(string address)
        {
            if (_economyManager == null)
            {
                Debug.LogError("[AegisSDK] Economy Manager not initialized");
                return 0;
            }

            return await _economyManager.GetBalance(address);
        }

        #endregion

        #region Utility Methods

        /// <summary>
        /// Get network information.
        /// </summary>
        public NetworkInfo GetNetworkInfo()
        {
            return _web3Manager?.GetNetworkInfo();
        }

        /// <summary>
        /// Check if connected to Moonbeam network.
        /// </summary>
        public bool IsMoonbeamNetwork()
        {
            var info = GetNetworkInfo();
            if (info == null) return false;

            // Moonbeam: 1284, Moonriver: 1285, Moonbase: 1287
            return info.ChainId == 1284 || info.ChainId == 1285 || info.ChainId == 1287;
        }

        #endregion

        #region Lifecycle
        private void OnDestroy()
        {
            _web3Manager?.Dispose();
            _aiManager?.Dispose();
            _dnftManager?.Dispose();
            _economyManager?.Dispose();
        }
        #endregion
    }

    #region Configuration Classes

    /// <summary>
    /// Configuration for Aegis SDK initialization.
    /// </summary>
    [Serializable]
    public class AegisConfig
    {
        public NetworkType Network = NetworkType.MoonbaseAlpha;
        public string CustomRpcUrl;
        public string DNFTContractAddress;
        public string EconomyContractAddress;
        public AIProviderType DefaultAIProvider = AIProviderType.OpenAI;
        public string OpenAIKey;
        public string AnthropicKey;
        public string GeminiKey;
    }

    /// <summary>
    /// Network types for Moonbeam ecosystem.
    /// </summary>
    public enum NetworkType
    {
        Moonbeam = 1284,
        Moonriver = 1285,
        MoonbaseAlpha = 1287,
        Custom = 0
    }

    /// <summary>
    /// AI provider types.
    /// </summary>
    public enum AIProviderType
    {
        OpenAI,
        Anthropic,
        Gemini
    }

    #endregion
}
