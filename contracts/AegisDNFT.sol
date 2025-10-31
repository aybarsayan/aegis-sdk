// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts-upgradeable/token/ERC721/ERC721Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/token/ERC721/extensions/ERC721URIStorageUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@chainlink/contracts/src/v0.8/ChainlinkClient.sol";
import "@chainlink/contracts/src/v0.8/ConfirmedOwner.sol";

/**
 * @title AegisDNFT
 * @dev Dynamic NFT contract that integrates with Chainlink Functions for AI-powered updates
 * @notice This contract allows NFT metadata to be updated based on AI responses
 */
contract AegisDNFT is
    Initializable,
    ERC721Upgradeable,
    ERC721URIStorageUpgradeable,
    OwnableUpgradeable,
    UUPSUpgradeable,
    ChainlinkClient
{
    using Chainlink for Chainlink.Request;

    // Token ID counter
    uint256 private _nextTokenId;

    // Chainlink configuration
    bytes32 private jobId;
    uint256 private fee;
    address private oracle;

    // Mapping from token ID to custom attributes
    mapping(uint256 => mapping(string => string)) private _tokenAttributes;

    // Mapping from token ID to evolution level
    mapping(uint256 => uint256) private _evolutionLevel;

    // Mapping from token ID to experience points
    mapping(uint256 => uint256) private _experiencePoints;

    // Authorized oracle addresses (for Chainlink Functions)
    mapping(address => bool) private _authorizedOracles;

    // Events
    event AttributeUpdated(uint256 indexed tokenId, string attributeName, string attributeValue);
    event EvolutionTriggered(uint256 indexed tokenId, uint256 newLevel);
    event ExperienceGained(uint256 indexed tokenId, uint256 amount, uint256 totalExperience);
    event AIUpdateRequested(uint256 indexed tokenId, bytes32 indexed requestId);
    event AIUpdateFulfilled(uint256 indexed tokenId, bytes32 indexed requestId);
    event OracleAuthorized(address indexed oracle);
    event OracleRevoked(address indexed oracle);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev Initialize the contract
     * @param name Token name
     * @param symbol Token symbol
     * @param _oracle Chainlink oracle address
     * @param _jobId Chainlink job ID
     * @param _fee Chainlink fee
     * @param _link LINK token address
     */
    function initialize(
        string memory name,
        string memory symbol,
        address _oracle,
        bytes32 _jobId,
        uint256 _fee,
        address _link
    ) public initializer {
        __ERC721_init(name, symbol);
        __ERC721URIStorage_init();
        __Ownable_init(msg.sender);
        __UUPSUpgradeable_init();

        setChainlinkToken(_link);
        oracle = _oracle;
        jobId = _jobId;
        fee = _fee;
        _nextTokenId = 1;
    }

    /**
     * @dev Modifier to check if caller is an authorized oracle
     */
    modifier onlyOracle() {
        require(_authorizedOracles[msg.sender], "AegisDNFT: caller is not an authorized oracle");
        _;
    }

    /**
     * @dev Authorize an oracle address
     * @param oracleAddress Address to authorize
     */
    function authorizeOracle(address oracleAddress) external onlyOwner {
        _authorizedOracles[oracleAddress] = true;
        emit OracleAuthorized(oracleAddress);
    }

    /**
     * @dev Revoke oracle authorization
     * @param oracleAddress Address to revoke
     */
    function revokeOracle(address oracleAddress) external onlyOwner {
        _authorizedOracles[oracleAddress] = false;
        emit OracleRevoked(oracleAddress);
    }

    /**
     * @dev Check if an address is an authorized oracle
     * @param oracleAddress Address to check
     * @return bool True if authorized
     */
    function isAuthorizedOracle(address oracleAddress) external view returns (bool) {
        return _authorizedOracles[oracleAddress];
    }

    /**
     * @dev Mint a new dynamic NFT
     * @param to Address to mint to
     * @param uri Initial token URI
     * @return uint256 Token ID
     */
    function safeMint(address to, string memory uri) public onlyOwner returns (uint256) {
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        _evolutionLevel[tokenId] = 1;
        _experiencePoints[tokenId] = 0;
        return tokenId;
    }

    /**
     * @dev Set a custom attribute for a token (only by oracle)
     * @param tokenId Token ID
     * @param attributeName Attribute name
     * @param attributeValue Attribute value
     */
    function setTokenAttribute(
        uint256 tokenId,
        string memory attributeName,
        string memory attributeValue
    ) external onlyOracle {
        _requireOwned(tokenId);
        _tokenAttributes[tokenId][attributeName] = attributeValue;
        emit AttributeUpdated(tokenId, attributeName, attributeValue);
    }

    /**
     * @dev Get a custom attribute for a token
     * @param tokenId Token ID
     * @param attributeName Attribute name
     * @return string Attribute value
     */
    function getTokenAttribute(uint256 tokenId, string memory attributeName)
        external
        view
        returns (string memory)
    {
        _requireOwned(tokenId);
        return _tokenAttributes[tokenId][attributeName];
    }

    /**
     * @dev Add experience points to a token
     * @param tokenId Token ID
     * @param amount Amount of experience to add
     */
    function addExperience(uint256 tokenId, uint256 amount) external onlyOwner {
        _requireOwned(tokenId);
        _experiencePoints[tokenId] += amount;
        emit ExperienceGained(tokenId, amount, _experiencePoints[tokenId]);

        // Check if ready to evolve (every 100 XP)
        uint256 currentLevel = _evolutionLevel[tokenId];
        uint256 requiredXP = currentLevel * 100;

        if (_experiencePoints[tokenId] >= requiredXP) {
            _triggerEvolution(tokenId);
        }
    }

    /**
     * @dev Get experience points for a token
     * @param tokenId Token ID
     * @return uint256 Experience points
     */
    function getExperience(uint256 tokenId) external view returns (uint256) {
        _requireOwned(tokenId);
        return _experiencePoints[tokenId];
    }

    /**
     * @dev Get evolution level for a token
     * @param tokenId Token ID
     * @return uint256 Evolution level
     */
    function getEvolutionLevel(uint256 tokenId) external view returns (uint256) {
        _requireOwned(tokenId);
        return _evolutionLevel[tokenId];
    }

    /**
     * @dev Internal function to trigger evolution
     * @param tokenId Token ID
     */
    function _triggerEvolution(uint256 tokenId) internal {
        _evolutionLevel[tokenId]++;
        emit EvolutionTriggered(tokenId, _evolutionLevel[tokenId]);
    }

    /**
     * @dev Request AI update for a token via Chainlink
     * @param tokenId Token ID
     * @param prompt AI prompt
     * @return requestId Chainlink request ID
     */
    function requestAIUpdate(uint256 tokenId, string memory prompt)
        external
        onlyOwner
        returns (bytes32 requestId)
    {
        _requireOwned(tokenId);

        Chainlink.Request memory request = buildChainlinkRequest(
            jobId,
            address(this),
            this.fulfillAIUpdate.selector
        );

        // Set the URL and path for the AI API call
        request.add("tokenId", _uint2str(tokenId));
        request.add("prompt", prompt);

        // Send the request
        requestId = sendChainlinkRequestTo(oracle, request, fee);
        emit AIUpdateRequested(tokenId, requestId);

        return requestId;
    }

    /**
     * @dev Callback function for Chainlink
     * @param requestId Chainlink request ID
     * @param response AI response
     */
    function fulfillAIUpdate(bytes32 requestId, bytes memory response)
        public
        recordChainlinkFulfillment(requestId)
    {
        // Parse response and update token metadata
        // This is a simplified version - in production, you'd decode the response properly
        emit AIUpdateFulfilled(0, requestId);
    }

    /**
     * @dev Update token URI (only by oracle)
     * @param tokenId Token ID
     * @param newURI New token URI
     */
    function updateTokenURI(uint256 tokenId, string memory newURI) external onlyOracle {
        _requireOwned(tokenId);
        _setTokenURI(tokenId, newURI);
    }

    /**
     * @dev Helper function to convert uint to string
     * @param _i Integer to convert
     * @return string String representation
     */
    function _uint2str(uint256 _i) internal pure returns (string memory) {
        if (_i == 0) {
            return "0";
        }
        uint256 j = _i;
        uint256 len;
        while (j != 0) {
            len++;
            j /= 10;
        }
        bytes memory bstr = new bytes(len);
        uint256 k = len;
        while (_i != 0) {
            k = k - 1;
            uint8 temp = (48 + uint8(_i - _i / 10 * 10));
            bytes1 b1 = bytes1(temp);
            bstr[k] = b1;
            _i /= 10;
        }
        return string(bstr);
    }

    // Required overrides
    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721Upgradeable, ERC721URIStorageUpgradeable)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721Upgradeable, ERC721URIStorageUpgradeable)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

    function _authorizeUpgrade(address newImplementation)
        internal
        onlyOwner
        override
    {}
}
