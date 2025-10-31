"""
Aegis SDK - AI-Powered Web3 Game Development Kit for Moonbeam (Python)
"""

from setuptools import setup, find_packages

with open("README.md", "r", encoding="utf-8") as fh:
    long_description = fh.read()

setup(
    name="aegis-sdk",
    version="1.0.0",
    author="Manus AI",
    author_email="contact@manusai.com",
    description="AI-Powered Web3 Game Development Kit for Moonbeam",
    long_description=long_description,
    long_description_content_type="text/markdown",
    url="https://github.com/your-org/aegis-sdk",
    packages=find_packages(),
    classifiers=[
        "Development Status :: 4 - Beta",
        "Intended Audience :: Developers",
        "Topic :: Software Development :: Libraries :: Python Modules",
        "License :: OSI Approved :: MIT License",
        "Programming Language :: Python :: 3",
        "Programming Language :: Python :: 3.8",
        "Programming Language :: Python :: 3.9",
        "Programming Language :: Python :: 3.10",
        "Programming Language :: Python :: 3.11",
    ],
    python_requires=">=3.8",
    install_requires=[
        "web3>=6.0.0",
        "openai>=1.0.0",
        "anthropic>=0.18.0",
        "google-generativeai>=0.3.0",
        "requests>=2.31.0",
        "python-dotenv>=1.0.0",
        "eth-account>=0.10.0",
        "eth-typing>=3.5.0",
    ],
    extras_require={
        "dev": [
            "pytest>=7.4.0",
            "pytest-asyncio>=0.21.0",
            "black>=23.0.0",
            "flake8>=6.0.0",
            "mypy>=1.5.0",
        ],
    },
    entry_points={
        "console_scripts": [
            "aegis=aegis_sdk.cli:main",
        ],
    },
)
