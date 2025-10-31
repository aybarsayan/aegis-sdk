"""
Aegis SDK - AI-Powered Web3 Game Development Kit for Moonbeam
Python Implementation
"""

__version__ = "1.0.0"
__author__ = "Manus AI"

from .sdk import AegisSDK, create_aegis_sdk
from .ai import AIProvider, OpenAIProvider, AnthropicProvider, GeminiProvider
from .dnft import DNFTManager
from .economy import EconomyManager
from .analytics import AnalyticsManager

__all__ = [
    "AegisSDK",
    "create_aegis_sdk",
    "AIProvider",
    "OpenAIProvider",
    "AnthropicProvider",
    "GeminiProvider",
    "DNFTManager",
    "EconomyManager",
    "AnalyticsManager",
]
