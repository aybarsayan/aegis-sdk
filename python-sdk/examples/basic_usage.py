"""
Basic usage example for Aegis SDK Python
Demonstrates core functionality
"""

import os
from aegis_sdk import create_aegis_sdk

def main():
    print("🚀 Aegis SDK - Python Basic Usage Example\n")

    # 1. Initialize SDK
    print("1. Initializing SDK...")
    sdk = create_aegis_sdk(
        private_key=os.getenv("PRIVATE_KEY", "YOUR_PRIVATE_KEY"),
        network="moonbase",  # Moonbase Alpha testnet
        contracts={
            "dnft": "0x...",  # Replace with deployed contract
            "economy": "0x...",
        },
        ai_config={
            "provider": "openai",
            "api_key": os.getenv("OPENAI_API_KEY"),
            "model": "gpt-4-turbo-preview",
        },
    )

    # Check connection
    network = sdk.get_network()
    print(f"   Connected to: {network['name']} (Chain ID: {network['chain_id']})")
    print(f"   Is Moonbeam: {network['is_moonbeam']}\n")

    # 2. Dynamic NFT Operations
    if sdk.dnft:
        print("2. Dynamic NFT Operations...")

        try:
            # Create metadata
            metadata = sdk.dnft.create_metadata(
                name="Hero NFT #1",
                description="A brave warrior ready for adventure",
                image_url="ipfs://...",
                attributes=[
                    {"trait_type": "Level", "value": 1},
                    {"trait_type": "Class", "value": "Warrior"},
                    {"trait_type": "Power", "value": 100},
                ],
            )

            # Mint NFT
            print("   Minting new NFT...")
            result = sdk.dnft.mint("0xYOUR_ADDRESS", metadata)

            print(f"   ✅ NFT minted! Token ID: {result['token_id']}")
            print(f"   Transaction: {result['transaction_hash']}\n")

            # Add experience
            token_id = result['token_id']
            print("   Adding experience...")
            tx_hash = sdk.dnft.add_experience(token_id, 50)

            exp = sdk.dnft.get_experience(token_id)
            level = sdk.dnft.get_evolution_level(token_id)

            print(f"   Current XP: {exp}")
            print(f"   Evolution Level: {level}\n")

            # Check evolution conditions
            conditions = sdk.dnft.check_evolution_conditions(token_id)
            for condition in conditions:
                status = "✅" if condition["met"] else "❌"
                print(f"   {status} {condition['type']}: {condition['current_value']}/{condition['threshold']}")
            print()

        except Exception as e:
            print(f"   ❌ Error: {e}\n")

    # 3. AI Integration
    if sdk.ai:
        print("3. AI Integration...")

        try:
            # Generate AI response
            print("   Generating AI response...")
            response = sdk.ai.generate(
                prompt="Generate a short epic title for a level 5 warrior character",
                system_prompt="You are a creative game designer. Be concise.",
            )

            print(f"   AI Response: \"{response['content']}\"")
            print(f"   Model: {response['model']}")
            print(f"   Tokens used: {response['usage']['total_tokens']}\n")

            # Generate quest
            print("   Generating dynamic quest...")
            quest_response = sdk.ai.generate(
                prompt="""Create a quest for a level 5 warrior.
                Return JSON with: title, description, objectives (array), rewards (array)""",
                system_prompt="You are a game designer. Return valid JSON only.",
            )

            print(f"   Quest: {quest_response['content']}\n")

        except Exception as e:
            print(f"   ❌ Error: {e}\n")

    print("✨ Example completed!\n")


if __name__ == "__main__":
    main()
