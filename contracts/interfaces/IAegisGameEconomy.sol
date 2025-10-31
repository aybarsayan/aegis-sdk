// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts-upgradeable/token/ERC20/IERC20Upgradeable.sol";

/**
 * @title IAegisGameEconomy
 * @notice Interface for Aegis Game Economy contract
 * @dev AI-powered game economy with dynamic balancing
 */
interface IAegisGameEconomy is IERC20Upgradeable {
    // ============ Structs ============

    /**
     * @notice Economic parameters for the game
     * @param baseRewardRate Base reward multiplier (in basis points)
     * @param inflationRate Annual inflation rate (in basis points)
     * @param maxSupply Maximum token supply (0 = unlimited)
     * @param minStakeAmount Minimum amount required to stake
     * @param stakingRewardRate Staking reward rate (in basis points)
     */
    struct EconomicParams {
        uint256 baseRewardRate;
        uint256 inflationRate;
        uint256 maxSupply;
        uint256 minStakeAmount;
        uint256 stakingRewardRate;
    }

    /**
     * @notice Player's economic statistics
     * @param totalEarned Total tokens earned through gameplay
     * @param totalSpent Total tokens spent in-game
     * @param stakedAmount Amount currently staked
     * @param lastRewardClaim Timestamp of last reward claim
     * @param reputationScore Player reputation (0-100)
     */
    struct PlayerStats {
        uint256 totalEarned;
        uint256 totalSpent;
        uint256 stakedAmount;
        uint256 lastRewardClaim;
        uint256 reputationScore;
    }

    /**
     * @notice Item pricing data
     * @param basePrice Base price in tokens
     * @param dynamicPrice Current dynamic price (AI-adjusted)
     * @param lastUpdate Timestamp of last price update
     * @param purchaseCount Total number of purchases
     */
    struct ItemPrice {
        uint256 basePrice;
        uint256 dynamicPrice;
        uint256 lastUpdate;
        uint256 purchaseCount;
    }

    // ============ Events ============

    event RewardClaimed(
        address indexed player,
        uint256 amount,
        string rewardType
    );

    event TokensStaked(
        address indexed player,
        uint256 amount,
        uint256 totalStaked
    );

    event TokensUnstaked(
        address indexed player,
        uint256 amount,
        uint256 reward
    );

    event ItemPurchased(
        address indexed buyer,
        string indexed itemId,
        uint256 price,
        uint256 quantity
    );

    event PriceUpdated(
        string indexed itemId,
        uint256 oldPrice,
        uint256 newPrice,
        string reason
    );

    event EconomicParamsUpdated(
        uint256 baseRewardRate,
        uint256 inflationRate,
        uint256 stakingRewardRate
    );

    event PlayerStatsUpdated(
        address indexed player,
        uint256 totalEarned,
        uint256 totalSpent,
        uint256 reputationScore
    );

    event AIBalancingExecuted(
        bytes32 indexed requestId,
        uint256 timestamp,
        string balancingType
    );

    event TreasuryFunded(
        address indexed funder,
        uint256 amount
    );

    event EmergencyWithdraw(
        address indexed recipient,
        uint256 amount
    );

    // ============ Errors ============

    error InsufficientBalance();
    error InvalidAmount();
    error StakingPeriodNotEnded();
    error ItemNotFound();
    error PriceNotSet();
    error MaxSupplyReached();
    error UnauthorizedGameAction();
    error AIRequestPending();
    error InvalidReputationScore();

    // ============ Reward Functions ============

    /**
     * @notice Reward player for completing game actions
     * @param player Address of the player
     * @param amount Amount of tokens to reward
     * @param rewardType Type of reward (quest, battle, etc.)
     */
    function rewardPlayer(
        address player,
        uint256 amount,
        string calldata rewardType
    ) external;

    /**
     * @notice Claim accumulated staking rewards
     * @return rewardAmount Amount of rewards claimed
     */
    function claimStakingRewards() external returns (uint256 rewardAmount);

    /**
     * @notice Calculate pending staking rewards for a player
     * @param player Address of the player
     * @return pendingRewards Amount of pending rewards
     */
    function calculatePendingRewards(address player)
        external
        view
        returns (uint256 pendingRewards);

    // ============ Staking Functions ============

    /**
     * @notice Stake tokens to earn rewards
     * @param amount Amount of tokens to stake
     */
    function stake(uint256 amount) external;

    /**
     * @notice Unstake tokens and claim rewards
     * @param amount Amount of tokens to unstake
     */
    function unstake(uint256 amount) external;

    /**
     * @notice Get staking information for a player
     * @param player Address of the player
     * @return stakedAmount Amount currently staked
     * @return lastClaim Timestamp of last claim
     * @return pendingRewards Pending reward amount
     */
    function getStakingInfo(address player)
        external
        view
        returns (
            uint256 stakedAmount,
            uint256 lastClaim,
            uint256 pendingRewards
        );

    // ============ Economy Functions ============

    /**
     * @notice Purchase an in-game item
     * @param itemId Unique identifier for the item
     * @param quantity Number of items to purchase
     */
    function purchaseItem(string calldata itemId, uint256 quantity) external;

    /**
     * @notice Set base price for an item
     * @param itemId Unique identifier for the item
     * @param price Base price in tokens
     */
    function setItemPrice(string calldata itemId, uint256 price) external;

    /**
     * @notice Request AI-powered price balancing
     * @param itemId Item to rebalance (empty string for all items)
     * @return requestId Chainlink request ID
     */
    function requestPriceBalancing(string calldata itemId)
        external
        returns (bytes32 requestId);

    /**
     * @notice Get current price for an item
     * @param itemId Unique identifier for the item
     * @return price Current dynamic price
     */
    function getItemPrice(string calldata itemId)
        external
        view
        returns (uint256 price);

    /**
     * @notice Get detailed price information for an item
     * @param itemId Unique identifier for the item
     * @return priceInfo Complete pricing data
     */
    function getItemPriceDetails(string calldata itemId)
        external
        view
        returns (ItemPrice memory priceInfo);

    // ============ Player Stats Functions ============

    /**
     * @notice Get player's economic statistics
     * @param player Address of the player
     * @return stats Player's statistics
     */
    function getPlayerStats(address player)
        external
        view
        returns (PlayerStats memory stats);

    /**
     * @notice Update player's reputation score
     * @param player Address of the player
     * @param newScore New reputation score (0-100)
     */
    function updateReputation(address player, uint256 newScore) external;

    /**
     * @notice Get leaderboard of top earners
     * @param limit Number of players to return
     * @return players Array of player addresses
     * @return earnings Array of total earnings
     */
    function getTopEarners(uint256 limit)
        external
        view
        returns (address[] memory players, uint256[] memory earnings);

    // ============ Economic Parameters ============

    /**
     * @notice Get current economic parameters
     * @return params Current economic parameters
     */
    function getEconomicParams()
        external
        view
        returns (EconomicParams memory params);

    /**
     * @notice Update economic parameters
     * @param params New economic parameters
     */
    function updateEconomicParams(EconomicParams calldata params) external;

    /**
     * @notice Request AI-powered economy balancing
     * @param balancingType Type of balancing to perform
     * @return requestId Chainlink request ID
     */
    function requestEconomyBalancing(string calldata balancingType)
        external
        returns (bytes32 requestId);

    // ============ Treasury Functions ============

    /**
     * @notice Fund the game treasury
     * @param amount Amount of tokens to deposit
     */
    function fundTreasury(uint256 amount) external;

    /**
     * @notice Get current treasury balance
     * @return balance Treasury balance
     */
    function getTreasuryBalance() external view returns (uint256 balance);

    /**
     * @notice Withdraw from treasury (admin only)
     * @param recipient Address to receive funds
     * @param amount Amount to withdraw
     */
    function withdrawFromTreasury(address recipient, uint256 amount) external;

    // ============ Admin Functions ============

    /**
     * @notice Set the game controller address
     * @param controller Address of the game controller contract
     */
    function setGameController(address controller) external;

    /**
     * @notice Set the AI oracle address
     * @param oracle Address of the Chainlink Functions oracle
     */
    function setAIOracle(address oracle) external;

    /**
     * @notice Pause/unpause contract
     * @param paused True to pause, false to unpause
     */
    function setPaused(bool paused) external;

    /**
     * @notice Emergency withdraw (admin only, use with caution)
     * @param token Address of token to withdraw (address(0) for native)
     * @param recipient Address to receive funds
     * @param amount Amount to withdraw
     */
    function emergencyWithdraw(
        address token,
        address recipient,
        uint256 amount
    ) external;
}
