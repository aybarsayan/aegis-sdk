"""
Chainlink Functions Integration for Python SDK

This module provides integration with Chainlink Functions for on-chain AI operations.
"""

from typing import Dict, Any, Optional, List
from web3 import Web3
from eth_account import Account
import json


class ChainlinkFunctions:
    """
    Wrapper for Chainlink Functions integration.
    Allows executing AI operations on-chain with decentralized oracle network.
    """

    def __init__(
        self,
        web3: Web3,
        router_address: str,
        don_id: str,
        subscription_id: int,
        private_key: str,
    ):
        """
        Initialize Chainlink Functions client.

        Args:
            web3: Web3 instance
            router_address: Chainlink Functions Router address
            don_id: Decentralized Oracle Network ID (hex format)
            subscription_id: Your Chainlink subscription ID
            private_key: Private key for signing transactions
        """
        self.web3 = web3
        self.router_address = Web3.to_checksum_address(router_address)
        self.don_id = don_id
        self.subscription_id = subscription_id
        self.account = Account.from_key(private_key)

        # Chainlink Functions Router ABI (simplified)
        self.router_abi = [
            {
                "inputs": [
                    {"internalType": "bytes", "name": "source", "type": "bytes"},
                    {"internalType": "bytes", "name": "secrets", "type": "bytes"},
                    {"internalType": "string[]", "name": "args", "type": "string[]"},
                    {"internalType": "uint64", "name": "subscriptionId", "type": "uint64"},
                    {"internalType": "uint32", "name": "gasLimit", "type": "uint32"},
                    {"internalType": "bytes32", "name": "donId", "type": "bytes32"},
                ],
                "name": "sendRequest",
                "outputs": [{"internalType": "bytes32", "name": "", "type": "bytes32"}],
                "stateMutability": "nonpayable",
                "type": "function",
            }
        ]

        self.contract = self.web3.eth.contract(
            address=self.router_address, abi=self.router_abi
        )

    def build_ai_request_source(
        self,
        prompt: str,
        provider: str = "openai",
        model: str = "gpt-4-turbo-preview",
        api_key_slot: int = 0,
    ) -> str:
        """
        Build JavaScript source code for Chainlink Functions AI request.

        Args:
            prompt: AI prompt to send
            provider: AI provider (openai, anthropic, gemini)
            model: Model name
            api_key_slot: Slot number for encrypted API key

        Returns:
            JavaScript source code string
        """
        source_templates = {
            "openai": """
const apiKey = secrets.apiKey{slot};
const response = await Functions.makeHttpRequest({{
    url: "https://api.openai.com/v1/chat/completions",
    method: "POST",
    headers: {{
        "Authorization": `Bearer ${{apiKey}}`,
        "Content-Type": "application/json"
    }},
    data: {{
        model: "{model}",
        messages: [
            {{"role": "system", "content": "You are a helpful game AI assistant."}},
            {{"role": "user", "content": `{prompt}`}}
        ],
        max_tokens: 1000
    }}
}});

if (response.error) {{
    throw new Error(`OpenAI Error: ${{response.error}}`);
}}

const result = response.data.choices[0].message.content;
return Functions.encodeString(result);
""",
            "anthropic": """
const apiKey = secrets.apiKey{slot};
const response = await Functions.makeHttpRequest({{
    url: "https://api.anthropic.com/v1/messages",
    method: "POST",
    headers: {{
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json"
    }},
    data: {{
        model: "{model}",
        max_tokens: 1000,
        messages: [
            {{"role": "user", "content": "{prompt}"}}
        ]
    }}
}});

if (response.error) {{
    throw new Error(`Anthropic Error: ${{response.error}}`);
}}

const result = response.data.content[0].text;
return Functions.encodeString(result);
""",
            "gemini": """
const apiKey = secrets.apiKey{slot};
const response = await Functions.makeHttpRequest({{
    url: `https://generativelanguage.googleapis.com/v1/models/{model}:generateContent?key=${{apiKey}}`,
    method: "POST",
    headers: {{
        "Content-Type": "application/json"
    }},
    data: {{
        contents: [
            {{
                parts: [
                    {{"text": "{prompt}"}}
                ]
            }}
        ]
    }}
}});

if (response.error) {{
    throw new Error(`Gemini Error: ${{response.error}}`);
}}

const result = response.data.candidates[0].content.parts[0].text;
return Functions.encodeString(result);
""",
        }

        if provider not in source_templates:
            raise ValueError(f"Unsupported provider: {provider}")

        # Escape prompt for JavaScript
        escaped_prompt = (
            prompt.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")
        )

        return source_templates[provider].format(
            slot=api_key_slot, model=model, prompt=escaped_prompt
        )

    def send_request(
        self,
        source: str,
        args: Optional[List[str]] = None,
        secrets: Optional[bytes] = None,
        gas_limit: int = 300000,
    ) -> Dict[str, Any]:
        """
        Send a request to Chainlink Functions.

        Args:
            source: JavaScript source code to execute
            args: Optional list of string arguments
            secrets: Optional encrypted secrets
            gas_limit: Gas limit for the request

        Returns:
            Dictionary with transaction hash and request ID
        """
        if args is None:
            args = []
        if secrets is None:
            secrets = b""

        # Build transaction
        transaction = self.contract.functions.sendRequest(
            source.encode("utf-8"),
            secrets,
            args,
            self.subscription_id,
            gas_limit,
            bytes.fromhex(self.don_id.replace("0x", "")),
        ).build_transaction(
            {
                "from": self.account.address,
                "nonce": self.web3.eth.get_transaction_count(self.account.address),
                "gas": gas_limit + 100000,  # Extra gas for transaction itself
                "gasPrice": self.web3.eth.gas_price,
            }
        )

        # Sign and send
        signed = self.account.sign_transaction(transaction)
        tx_hash = self.web3.eth.send_raw_transaction(signed.rawTransaction)

        # Wait for confirmation
        receipt = self.web3.eth.wait_for_transaction_receipt(tx_hash)

        # Extract request ID from logs
        request_id = None
        if receipt.logs:
            # Request ID is typically in the first log
            request_id = receipt.logs[0]["topics"][1].hex()

        return {
            "transaction_hash": tx_hash.hex(),
            "request_id": request_id,
            "status": receipt["status"],
            "gas_used": receipt["gasUsed"],
            "block_number": receipt["blockNumber"],
        }

    def generate_ai_response(
        self,
        prompt: str,
        provider: str = "openai",
        model: str = "gpt-4-turbo-preview",
        api_key_slot: int = 0,
        gas_limit: int = 300000,
    ) -> Dict[str, Any]:
        """
        Generate AI response using Chainlink Functions.

        Args:
            prompt: AI prompt
            provider: AI provider (openai, anthropic, gemini)
            model: Model name
            api_key_slot: Encrypted API key slot number
            gas_limit: Gas limit

        Returns:
            Dictionary with transaction details
        """
        source = self.build_ai_request_source(prompt, provider, model, api_key_slot)

        return self.send_request(source=source, gas_limit=gas_limit)

    @staticmethod
    def encrypt_secrets(secrets: Dict[str, str]) -> bytes:
        """
        Encrypt secrets for Chainlink Functions.

        Note: This is a placeholder. In production, use Chainlink's official
        encryption method with their public key.

        Args:
            secrets: Dictionary of secret key-value pairs

        Returns:
            Encrypted secrets as bytes
        """
        # TODO: Implement proper encryption using Chainlink's public key
        # For now, return JSON-encoded secrets (NOT SECURE - use only for testing)
        import warnings

        warnings.warn(
            "Secret encryption not implemented. Use Chainlink's official encryption.",
            category=UserWarning,
        )

        return json.dumps(secrets).encode("utf-8")

    def estimate_cost(self, gas_limit: int = 300000) -> Dict[str, Any]:
        """
        Estimate the cost of a Chainlink Functions request.

        Args:
            gas_limit: Gas limit for the request

        Returns:
            Dictionary with cost estimates
        """
        gas_price = self.web3.eth.gas_price
        eth_cost = self.web3.from_wei(gas_limit * gas_price, "ether")

        # LINK fee is typically around 0.1 LINK per request
        link_fee = 0.1

        return {
            "gas_limit": gas_limit,
            "gas_price_gwei": self.web3.from_wei(gas_price, "gwei"),
            "estimated_eth_cost": float(eth_cost),
            "estimated_link_fee": link_fee,
            "total_usd_estimate": "Varies by LINK/ETH price",
        }


class ChainlinkFunctionsConsumer:
    """
    Base class for contracts that consume Chainlink Functions responses.
    """

    def __init__(self, web3: Web3, contract_address: str, contract_abi: List[Dict]):
        """
        Initialize Chainlink Functions consumer.

        Args:
            web3: Web3 instance
            contract_address: Address of the consumer contract
            contract_abi: ABI of the consumer contract
        """
        self.web3 = web3
        self.contract = web3.eth.contract(
            address=Web3.to_checksum_address(contract_address), abi=contract_abi
        )

    def get_latest_response(self, request_id: str) -> Optional[bytes]:
        """
        Get the latest response for a request ID.

        Args:
            request_id: The request ID

        Returns:
            Response bytes or None if not available
        """
        try:
            return self.contract.functions.getResponse(
                bytes.fromhex(request_id.replace("0x", ""))
            ).call()
        except Exception as e:
            print(f"Error getting response: {e}")
            return None

    def get_latest_error(self, request_id: str) -> Optional[bytes]:
        """
        Get the latest error for a request ID.

        Args:
            request_id: The request ID

        Returns:
            Error bytes or None if no error
        """
        try:
            return self.contract.functions.getError(
                bytes.fromhex(request_id.replace("0x", ""))
            ).call()
        except Exception as e:
            print(f"Error getting error: {e}")
            return None


# Utility functions


def decode_response(response_bytes: bytes) -> str:
    """
    Decode Chainlink Functions response bytes to string.

    Args:
        response_bytes: Response bytes from Chainlink

    Returns:
        Decoded string
    """
    try:
        return response_bytes.decode("utf-8")
    except UnicodeDecodeError:
        return response_bytes.hex()


def create_chainlink_config(
    network: str = "moonbase",
) -> Dict[str, Any]:
    """
    Create Chainlink Functions configuration for Moonbeam networks.

    Args:
        network: Network name (moonbase, moonriver, moonbeam)

    Returns:
        Configuration dictionary
    """
    configs = {
        "moonbase": {
            "router_address": "0xA9d587a00A31A52Ed70D6026794a8FC5E2F5dCb0",
            "don_id": "0x66756e2d6d6f6f6e626173652d616c7068612d31000000000000000000000000",
            "link_token": "0x0000000000000000000000000000000000000802",
            "gas_limit": 300000,
        },
        # Note: Moonriver and Moonbeam configs will be added when Chainlink Functions is available
        "moonriver": {
            "router_address": "TBD",
            "don_id": "TBD",
            "link_token": "TBD",
            "gas_limit": 300000,
        },
        "moonbeam": {
            "router_address": "TBD",
            "don_id": "TBD",
            "link_token": "TBD",
            "gas_limit": 300000,
        },
    }

    if network not in configs:
        raise ValueError(f"Unknown network: {network}")

    return configs[network]
