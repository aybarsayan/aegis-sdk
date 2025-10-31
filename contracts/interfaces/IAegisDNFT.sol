// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts-upgradeable/token/ERC721/IERC721Upgradeable.sol";

/**
 * @title IAegisDNFT
 * @notice Interface for Aegis Dynamic NFT contract
 * @dev Extends ERC721 with dynamic NFT capabilities for AI-powered game characters
 */
interface IAegisDNFT is IERC721Upgradeable {
    // ============ Structs ============

    /**
     * @notice Character attributes that can evolve over time
     * @param level Current character level
     * @param experience Total experience points earned
     * @param strength Physical power attribute
     * @param intelligence Mental power attribute
     * @param dexterity Agility and speed attribute
     * @param lastUpdated Timestamp of last attribute update
     * @param evolutionStage Current evolution stage (0-5)
     */
    struct CharacterAttributes {
        uint256 level;
        uint256 experience;
        uint256 strength;
        uint256 intelligence;
        uint256 dexterity;
        uint256 lastUpdated;
        uint8 evolutionStage;
    }

    /**
     * @notice Metadata for NFT (IPFS hash)
     * @param metadataURI IPFS URI for character metadata
     * @param imageURI IPFS URI for character image
     */
    struct Metadata {
        string metadataURI;
        string imageURI;
    }

    // ============ Events ============

    event CharacterMinted(
        address indexed owner,
        uint256 indexed tokenId,
        string metadataURI
    );

    event CharacterEvolved(
        uint256 indexed tokenId,
        uint8 indexed newStage,
        uint256 level
    );

    event ExperienceGained(
        uint256 indexed tokenId,
        uint256 amount,
        uint256 newTotal
    );

    event AttributesUpdated(
        uint256 indexed tokenId,
        uint256 strength,
        uint256 intelligence,
        uint256 dexterity
    );

    event LevelUp(
        uint256 indexed tokenId,
        uint256 indexed newLevel,
        uint256 experience
    );

    event MetadataUpdated(
        uint256 indexed tokenId,
        string newMetadataURI,
        string newImageURI
    );

    event AIRequestInitiated(
        uint256 indexed tokenId,
        bytes32 indexed requestId,
        string prompt
    );

    event AIRequestFulfilled(
        bytes32 indexed requestId,
        uint256 indexed tokenId,
        bytes response
    );

    // ============ Errors ============

    error Unauthorized();
    error InvalidTokenId();
    error InvalidAttributes();
    error MaxEvolutionReached();
    error InsufficientExperience();
    error MetadataLocked();
    error AIRequestFailed();

    // ============ Core Functions ============

    /**
     * @notice Mint a new dynamic NFT character
     * @param to Address to mint the NFT to
     * @param metadataURI IPFS URI for character metadata
     * @param initialAttributes Initial character attributes
     * @return tokenId The ID of the newly minted token
     */
    function mintCharacter(
        address to,
        string calldata metadataURI,
        CharacterAttributes calldata initialAttributes
    ) external returns (uint256 tokenId);

    /**
     * @notice Add experience points to a character
     * @param tokenId ID of the character token
     * @param amount Amount of experience to add
     */
    function addExperience(uint256 tokenId, uint256 amount) external;

    /**
     * @notice Evolve a character to the next stage
     * @param tokenId ID of the character token
     * @param newMetadataURI New IPFS metadata URI for evolved form
     */
    function evolveCharacter(uint256 tokenId, string calldata newMetadataURI) external;

    /**
     * @notice Update character attributes (game logic controlled)
     * @param tokenId ID of the character token
     * @param strength New strength value
     * @param intelligence New intelligence value
     * @param dexterity New dexterity value
     */
    function updateAttributes(
        uint256 tokenId,
        uint256 strength,
        uint256 intelligence,
        uint256 dexterity
    ) external;

    /**
     * @notice Request AI-generated content for a character
     * @param tokenId ID of the character token
     * @param prompt AI prompt for content generation
     * @return requestId Chainlink request ID
     */
    function requestAIContent(
        uint256 tokenId,
        string calldata prompt
    ) external returns (bytes32 requestId);

    // ============ View Functions ============

    /**
     * @notice Get character attributes for a token
     * @param tokenId ID of the character token
     * @return attributes Current character attributes
     */
    function getCharacterAttributes(uint256 tokenId)
        external
        view
        returns (CharacterAttributes memory attributes);

    /**
     * @notice Get metadata URIs for a token
     * @param tokenId ID of the character token
     * @return metadata Current metadata
     */
    function getMetadata(uint256 tokenId)
        external
        view
        returns (Metadata memory metadata);

    /**
     * @notice Calculate experience required for next level
     * @param currentLevel Current character level
     * @return requiredExp Experience points needed
     */
    function getExperienceForNextLevel(uint256 currentLevel)
        external
        pure
        returns (uint256 requiredExp);

    /**
     * @notice Check if character can evolve
     * @param tokenId ID of the character token
     * @return canEvolve True if character meets evolution requirements
     */
    function canEvolve(uint256 tokenId) external view returns (bool canEvolve);

    /**
     * @notice Get total number of minted characters
     * @return total Total supply of NFTs
     */
    function totalCharacters() external view returns (uint256 total);

    /**
     * @notice Get all token IDs owned by an address
     * @param owner Address to query
     * @return tokenIds Array of token IDs
     */
    function getCharactersByOwner(address owner)
        external
        view
        returns (uint256[] memory tokenIds);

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
     * @notice Set base URI for token metadata
     * @param baseURI Base URI string
     */
    function setBaseURI(string calldata baseURI) external;

    /**
     * @notice Pause/unpause contract
     * @param paused True to pause, false to unpause
     */
    function setPaused(bool paused) external;
}
