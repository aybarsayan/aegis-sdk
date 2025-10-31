"""
Dynamic NFT Manager for Aegis SDK Python
Manages dynamic NFT creation, updates, and evolution
"""

from typing import Dict, Any, Optional, List
from web3 import Web3
from web3.contract import Contract
import json


class DNFTManager:
    """Dynamic NFT Manager class"""

    # Simplified ABI for the contract
    DNFT_ABI = [
        {
            "inputs": [
                {"internalType": "address", "name": "to", "type": "address"},
                {"internalType": "string", "name": "uri", "type": "string"},
            ],
            "name": "safeMint",
            "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
            "stateMutability": "nonpayable",
            "type": "function",
        },
        {
            "inputs": [{"internalType": "uint256", "name": "tokenId", "type": "uint256"}],
            "name": "tokenURI",
            "outputs": [{"internalType": "string", "name": "", "type": "string"}],
            "stateMutability": "view",
            "type": "function",
        },
        {
            "inputs": [{"internalType": "uint256", "name": "tokenId", "type": "uint256"}],
            "name": "getExperience",
            "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
            "stateMutability": "view",
            "type": "function",
        },
        {
            "inputs": [{"internalType": "uint256", "name": "tokenId", "type": "uint256"}],
            "name": "getEvolutionLevel",
            "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
            "stateMutability": "view",
            "type": "function",
        },
        {
            "inputs": [
                {"internalType": "uint256", "name": "tokenId", "type": "uint256"},
                {"internalType": "uint256", "name": "amount", "type": "uint256"},
            ],
            "name": "addExperience",
            "outputs": [],
            "stateMutability": "nonpayable",
            "type": "function",
        },
    ]

    def __init__(
        self,
        contract_address: str,
        web3: Web3,
        private_key: Optional[str] = None,
    ):
        """
        Initialize DNFTManager

        Args:
            contract_address: Address of the deployed dNFT contract
            web3: Web3 instance
            private_key: Private key for signing transactions (optional)
        """
        self.web3 = web3
        self.contract_address = Web3.to_checksum_address(contract_address)
        self.contract: Contract = web3.eth.contract(
            address=self.contract_address, abi=self.DNFT_ABI
        )
        self.private_key = private_key

        if private_key:
            account = self.web3.eth.account.from_key(private_key)
            self.account_address = account.address
        else:
            self.account_address = None

    def mint(
        self, to_address: str, metadata: Dict[str, Any], storage_provider: str = "ipfs"
    ) -> Dict[str, Any]:
        """
        Mint a new dynamic NFT

        Args:
            to_address: Recipient address
            metadata: NFT metadata dictionary
            storage_provider: Storage provider (ipfs, arweave, storagehub)

        Returns:
            Dictionary with token_id and transaction_hash
        """
        if not self.private_key:
            raise ValueError("Private key required for minting")

        # Upload metadata (simplified - in production use actual storage)
        metadata_uri = self._upload_metadata(metadata, storage_provider)

        # Build transaction
        nonce = self.web3.eth.get_transaction_count(self.account_address)
        transaction = self.contract.functions.safeMint(
            Web3.to_checksum_address(to_address), metadata_uri
        ).build_transaction(
            {
                "from": self.account_address,
                "nonce": nonce,
                "gas": 500000,
                "gasPrice": self.web3.eth.gas_price,
            }
        )

        # Sign and send transaction
        signed_txn = self.web3.eth.account.sign_transaction(
            transaction, self.private_key
        )
        tx_hash = self.web3.eth.send_raw_transaction(signed_txn.rawTransaction)

        # Wait for receipt
        receipt = self.web3.eth.wait_for_transaction_receipt(tx_hash)

        # Extract token ID from logs (simplified)
        token_id = receipt["logs"][0]["topics"][3].hex()

        return {
            "token_id": int(token_id, 16),
            "transaction_hash": tx_hash.hex(),
            "metadata_uri": metadata_uri,
        }

    def get_metadata(self, token_id: int) -> Dict[str, Any]:
        """
        Get NFT metadata

        Args:
            token_id: Token ID

        Returns:
            Metadata dictionary
        """
        uri = self.contract.functions.tokenURI(token_id).call()

        # Fetch metadata from URI
        import requests

        # Resolve IPFS URLs
        if uri.startswith("ipfs://"):
            uri = uri.replace("ipfs://", "https://ipfs.io/ipfs/")

        response = requests.get(uri)
        return response.json()

    def get_experience(self, token_id: int) -> int:
        """Get experience points for a token"""
        return self.contract.functions.getExperience(token_id).call()

    def get_evolution_level(self, token_id: int) -> int:
        """Get evolution level for a token"""
        return self.contract.functions.getEvolutionLevel(token_id).call()

    def add_experience(self, token_id: int, amount: int) -> str:
        """
        Add experience to a token

        Args:
            token_id: Token ID
            amount: Experience amount to add

        Returns:
            Transaction hash
        """
        if not self.private_key:
            raise ValueError("Private key required for adding experience")

        nonce = self.web3.eth.get_transaction_count(self.account_address)
        transaction = self.contract.functions.addExperience(
            token_id, amount
        ).build_transaction(
            {
                "from": self.account_address,
                "nonce": nonce,
                "gas": 200000,
                "gasPrice": self.web3.eth.gas_price,
            }
        )

        signed_txn = self.web3.eth.account.sign_transaction(
            transaction, self.private_key
        )
        tx_hash = self.web3.eth.send_raw_transaction(signed_txn.rawTransaction)

        self.web3.eth.wait_for_transaction_receipt(tx_hash)
        return tx_hash.hex()

    def check_evolution_conditions(self, token_id: int) -> List[Dict[str, Any]]:
        """
        Check evolution conditions for a token

        Args:
            token_id: Token ID

        Returns:
            List of evolution conditions
        """
        experience = self.get_experience(token_id)
        level = self.get_evolution_level(token_id)
        required_xp = level * 100

        return [
            {
                "type": "experience",
                "threshold": required_xp,
                "current_value": experience,
                "met": experience >= required_xp,
            }
        ]

    def _upload_metadata(
        self, metadata: Dict[str, Any], provider: str = "ipfs"
    ) -> str:
        """
        Upload metadata to storage provider

        Args:
            metadata: Metadata dictionary
            provider: Storage provider

        Returns:
            Metadata URI
        """
        # This is a simplified implementation
        # In production, integrate with actual storage providers

        if provider == "ipfs":
            # Mock IPFS upload
            import hashlib

            content = json.dumps(metadata)
            cid = hashlib.sha256(content.encode()).hexdigest()[:46]
            return f"ipfs://Qm{cid}"
        elif provider == "arweave":
            # Mock Arweave upload
            import hashlib

            content = json.dumps(metadata)
            tx_id = hashlib.sha256(content.encode()).hexdigest()[:43]
            return f"ar://{tx_id}"
        elif provider == "storagehub":
            # Mock StorageHub upload
            import hashlib

            content = json.dumps(metadata)
            hub_id = hashlib.sha256(content.encode()).hexdigest()[:32]
            return f"storagehub://{hub_id}"
        else:
            raise ValueError(f"Unsupported storage provider: {provider}")

    @staticmethod
    def create_metadata(
        name: str,
        description: str,
        image_url: str,
        attributes: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        """
        Create NFT metadata

        Args:
            name: NFT name
            description: NFT description
            image_url: Image URL
            attributes: List of attributes

        Returns:
            Metadata dictionary
        """
        return {
            "name": name,
            "description": description,
            "image": image_url,
            "attributes": attributes or [],
        }
