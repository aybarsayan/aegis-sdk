"""
Main Aegis SDK class for Python
Provides unified access to all SDK modules
"""

from typing import Optional, Dict, Any
from web3 import Web3
from .ai.providers import create_ai_provider, AIProvider
from .dnft.manager import DNFTManager


class AegisSDK:
    """Main Aegis SDK class"""

    # Moonbeam network RPC URLs
    NETWORK_RPCS = {
        "moonbeam": "https://rpc.api.moonbeam.network",
        "moonriver": "https://rpc.api.moonriver.moonbeam.network",
        "moonbase": "https://rpc.api.moonbase.moonbeam.network",
    }

    def __init__(
        self,
        web3: Web3,
        private_key: Optional[str] = None,
        contracts: Optional[Dict[str, str]] = None,
        ai_config: Optional[Dict[str, Any]] = None,
    ):
        """
        Initialize Aegis SDK

        Args:
            web3: Web3 instance
            private_key: Private key for signing transactions
            contracts: Dictionary of contract addresses
            ai_config: AI configuration dictionary
        """
        self.web3 = web3
        self.private_key = private_key
        self.contracts = contracts or {}

        # Initialize AI module if configured
        self.ai: Optional[AIProvider] = None
        if ai_config:
            self.ai = create_ai_provider(
                ai_config.get("provider", "openai"),
                ai_config.get("api_key"),
                ai_config.get("model"),
            )

        # Initialize dNFT module if contract provided
        self.dnft: Optional[DNFTManager] = None
        if self.contracts.get("dnft"):
            self.dnft = DNFTManager(
                self.contracts["dnft"], web3, private_key
            )

    def get_network(self) -> Dict[str, Any]:
        """Get current network information"""
        chain_id = self.web3.eth.chain_id
        return {
            "chain_id": chain_id,
            "name": self._get_network_name(chain_id),
            "is_moonbeam": self.is_moonbeam(),
        }

    def is_moonbeam(self) -> bool:
        """Check if connected to Moonbeam network"""
        chain_id = self.web3.eth.chain_id
        # Moonbeam: 1284, Moonriver: 1285, Moonbase Alpha: 1287
        return chain_id in [1284, 1285, 1287]

    def _get_network_name(self, chain_id: int) -> str:
        """Get network name from chain ID"""
        networks = {
            1284: "Moonbeam",
            1285: "Moonriver",
            1287: "Moonbase Alpha",
        }
        return networks.get(chain_id, f"Unknown (Chain ID: {chain_id})")

    @staticmethod
    def get_version() -> str:
        """Get SDK version"""
        return "1.0.0"


def create_aegis_sdk(
    private_key: str,
    network: str = "moonbase",
    contracts: Optional[Dict[str, str]] = None,
    ai_config: Optional[Dict[str, Any]] = None,
) -> AegisSDK:
    """
    Create an Aegis SDK instance with Moonbeam network

    Args:
        private_key: Private key for signing transactions
        network: Network name (moonbeam, moonriver, moonbase)
        contracts: Dictionary of contract addresses
        ai_config: AI configuration dictionary

    Returns:
        Aegis SDK instance
    """
    if network not in AegisSDK.NETWORK_RPCS:
        raise ValueError(f"Unsupported network: {network}")

    # Create Web3 instance
    web3 = Web3(Web3.HTTPProvider(AegisSDK.NETWORK_RPCS[network]))

    # Verify connection
    if not web3.is_connected():
        raise ConnectionError(f"Failed to connect to {network}")

    return AegisSDK(web3, private_key, contracts, ai_config)
