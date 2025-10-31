// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts-upgradeable/token/ERC20/ERC20Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

/**
 * @title AegisGameEconomy
 * @dev Manages game economy with dynamic balancing capabilities
 * @notice This contract handles in-game tokens and economic parameters
 */
contract AegisGameEconomy is
    Initializable,
    ERC20Upgradeable,
    OwnableUpgradeable,
    UUPSUpgradeable
{
    // Economic parameters
    struct EconomicConfig {
        uint256 dropRateMultiplier; // Base 10000 (100%)
        uint256 craftingCostMultiplier; // Base 10000 (100%)
        uint256 inflationRate; // Base 10000 (100%)
        uint256 maxSupply;
        bool dynamicBalancingEnabled;
    }

    EconomicConfig public economicConfig;

    // Item drop rates (itemId => drop rate)
    mapping(uint256 => uint256) public itemDropRates;

    // Crafting costs (itemId => cost in tokens)
    mapping(uint256 => uint256) public craftingCosts;

    // Player balances and stats
    mapping(address => uint256) public playerLevel;
    mapping(address => uint256) public totalEarned;
    mapping(address => uint256) public totalSpent;

    // Authorized game contracts
    mapping(address => bool) public authorizedGames;

    // Events
    event EconomicConfigUpdated(
        uint256 dropRateMultiplier,
        uint256 craftingCostMultiplier,
        uint256 inflationRate
    );
    event ItemDropRateUpdated(uint256 indexed itemId, uint256 newRate);
    event CraftingCostUpdated(uint256 indexed itemId, uint256 newCost);
    event TokensMinted(address indexed to, uint256 amount, string reason);
    event TokensBurned(address indexed from, uint256 amount, string reason);
    event GameAuthorized(address indexed gameContract);
    event GameRevoked(address indexed gameContract);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev Initialize the contract
     * @param name Token name
     * @param symbol Token symbol
     * @param maxSupply Maximum token supply
     */
    function initialize(
        string memory name,
        string memory symbol,
        uint256 maxSupply
    ) public initializer {
        __ERC20_init(name, symbol);
        __Ownable_init(msg.sender);
        __UUPSUpgradeable_init();

        economicConfig = EconomicConfig({
            dropRateMultiplier: 10000, // 100%
            craftingCostMultiplier: 10000, // 100%
            inflationRate: 10000, // 100%
            maxSupply: maxSupply,
            dynamicBalancingEnabled: true
        });
    }

    /**
     * @dev Modifier to check if caller is an authorized game
     */
    modifier onlyAuthorizedGame() {
        require(
            authorizedGames[msg.sender] || msg.sender == owner(),
            "AegisGameEconomy: caller is not authorized"
        );
        _;
    }

    /**
     * @dev Authorize a game contract
     * @param gameContract Game contract address
     */
    function authorizeGame(address gameContract) external onlyOwner {
        authorizedGames[gameContract] = true;
        emit GameAuthorized(gameContract);
    }

    /**
     * @dev Revoke game authorization
     * @param gameContract Game contract address
     */
    function revokeGame(address gameContract) external onlyOwner {
        authorizedGames[gameContract] = false;
        emit GameRevoked(gameContract);
    }

    /**
     * @dev Update economic configuration
     * @param dropRateMultiplier New drop rate multiplier
     * @param craftingCostMultiplier New crafting cost multiplier
     * @param inflationRate New inflation rate
     */
    function updateEconomicConfig(
        uint256 dropRateMultiplier,
        uint256 craftingCostMultiplier,
        uint256 inflationRate
    ) external onlyOwner {
        economicConfig.dropRateMultiplier = dropRateMultiplier;
        economicConfig.craftingCostMultiplier = craftingCostMultiplier;
        economicConfig.inflationRate = inflationRate;

        emit EconomicConfigUpdated(
            dropRateMultiplier,
            craftingCostMultiplier,
            inflationRate
        );
    }

    /**
     * @dev Set item drop rate
     * @param itemId Item ID
     * @param dropRate Drop rate (base 10000)
     */
    function setItemDropRate(uint256 itemId, uint256 dropRate) external onlyOwner {
        itemDropRates[itemId] = dropRate;
        emit ItemDropRateUpdated(itemId, dropRate);
    }

    /**
     * @dev Set crafting cost
     * @param itemId Item ID
     * @param cost Cost in tokens
     */
    function setCraftingCost(uint256 itemId, uint256 cost) external onlyOwner {
        craftingCosts[itemId] = cost;
        emit CraftingCostUpdated(itemId, cost);
    }

    /**
     * @dev Get effective drop rate for an item
     * @param itemId Item ID
     * @return uint256 Effective drop rate
     */
    function getEffectiveDropRate(uint256 itemId) public view returns (uint256) {
        uint256 baseRate = itemDropRates[itemId];
        return (baseRate * economicConfig.dropRateMultiplier) / 10000;
    }

    /**
     * @dev Get effective crafting cost for an item
     * @param itemId Item ID
     * @return uint256 Effective crafting cost
     */
    function getEffectiveCraftingCost(uint256 itemId) public view returns (uint256) {
        uint256 baseCost = craftingCosts[itemId];
        return (baseCost * economicConfig.craftingCostMultiplier) / 10000;
    }

    /**
     * @dev Mint tokens to a player (game reward)
     * @param to Recipient address
     * @param amount Amount to mint
     * @param reason Reason for minting
     */
    function mintReward(
        address to,
        uint256 amount,
        string memory reason
    ) external onlyAuthorizedGame {
        require(
            totalSupply() + amount <= economicConfig.maxSupply,
            "AegisGameEconomy: max supply exceeded"
        );

        _mint(to, amount);
        totalEarned[to] += amount;
        emit TokensMinted(to, amount, reason);
    }

    /**
     * @dev Burn tokens from a player (crafting, etc.)
     * @param from Address to burn from
     * @param amount Amount to burn
     * @param reason Reason for burning
     */
    function burnTokens(
        address from,
        uint256 amount,
        string memory reason
    ) external onlyAuthorizedGame {
        _burn(from, amount);
        totalSpent[from] += amount;
        emit TokensBurned(from, amount, reason);
    }

    /**
     * @dev Update player level
     * @param player Player address
     * @param level New level
     */
    function updatePlayerLevel(address player, uint256 level)
        external
        onlyAuthorizedGame
    {
        playerLevel[player] = level;
    }

    /**
     * @dev Get player economic stats
     * @param player Player address
     * @return level Player level
     * @return earned Total tokens earned
     * @return spent Total tokens spent
     * @return balance Current balance
     */
    function getPlayerStats(address player)
        external
        view
        returns (
            uint256 level,
            uint256 earned,
            uint256 spent,
            uint256 balance
        )
    {
        return (
            playerLevel[player],
            totalEarned[player],
            totalSpent[player],
            balanceOf(player)
        );
    }

    /**
     * @dev Calculate economy health metrics
     * @return circulatingSupply Current circulating supply
     * @return utilizationRate Percentage of max supply in circulation
     * @return velocityRate Token velocity (spent/earned ratio * 100)
     */
    function getEconomyHealth()
        external
        view
        returns (
            uint256 circulatingSupply,
            uint256 utilizationRate,
            uint256 velocityRate
        )
    {
        circulatingSupply = totalSupply();
        utilizationRate = (circulatingSupply * 10000) / economicConfig.maxSupply;

        // Calculate total earned and spent across all players
        // Note: This is simplified - in production, you'd track these globally
        velocityRate = 5000; // Placeholder - would be calculated from global stats

        return (circulatingSupply, utilizationRate, velocityRate);
    }

    /**
     * @dev Enable or disable dynamic balancing
     * @param enabled Whether to enable dynamic balancing
     */
    function setDynamicBalancing(bool enabled) external onlyOwner {
        economicConfig.dynamicBalancingEnabled = enabled;
    }

    /**
     * @dev AI-driven economic adjustment (called by oracle)
     * @param newDropRateMultiplier New drop rate multiplier
     * @param newCraftingCostMultiplier New crafting cost multiplier
     */
    function applyAIBalancing(
        uint256 newDropRateMultiplier,
        uint256 newCraftingCostMultiplier
    ) external onlyOwner {
        require(
            economicConfig.dynamicBalancingEnabled,
            "AegisGameEconomy: dynamic balancing is disabled"
        );

        economicConfig.dropRateMultiplier = newDropRateMultiplier;
        economicConfig.craftingCostMultiplier = newCraftingCostMultiplier;

        emit EconomicConfigUpdated(
            newDropRateMultiplier,
            newCraftingCostMultiplier,
            economicConfig.inflationRate
        );
    }

    function _authorizeUpgrade(address newImplementation)
        internal
        onlyOwner
        override
    {}
}
