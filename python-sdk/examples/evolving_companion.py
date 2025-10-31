"""
Evolving Companion NFT Example (Python)
Demonstrates how to create NFTs that evolve based on player interaction
"""

import os
import json
import time
from aegis_sdk import create_aegis_sdk


def main():
    print("🐲 Aegis SDK - Evolving Companion NFT Example (Python)\n")

    # Initialize SDK
    sdk = create_aegis_sdk(
        private_key=os.getenv("PRIVATE_KEY", "YOUR_PRIVATE_KEY"),
        network="moonbase",
        contracts={
            "dnft": os.getenv("DNFT_CONTRACT", "0x..."),
            "economy": os.getenv("ECONOMY_CONTRACT", "0x..."),
        },
        ai_config={
            "provider": "openai",
            "api_key": os.getenv("OPENAI_API_KEY"),
            "model": "gpt-4-turbo-preview",
        },
    )

    player_address = os.getenv("PLAYER_ADDRESS", "0xYOUR_ADDRESS")

    print("=== Step 1: Mint Initial Companion ===\n")

    # Create initial companion metadata
    initial_metadata = sdk.dnft.create_metadata(
        name="Dragon Egg",
        description="A mysterious dragon egg waiting to hatch",
        image_url="ipfs://QmEggImage...",
        attributes=[
            {"trait_type": "Type", "value": "Egg"},
            {"trait_type": "Rarity", "value": "Common"},
            {"trait_type": "Hatched", "value": "No"},
            {"trait_type": "Personality", "value": "Unknown"},
        ],
    )

    # Mint the companion
    result = sdk.dnft.mint(player_address, initial_metadata)

    print(f"✅ Companion minted!")
    print(f"   Token ID: {result['token_id']}")
    print(f"   Transaction: {result['transaction_hash']}\n")

    token_id = result["token_id"]

    print("=== Step 2: Player Interactions ===\n")

    # Simulate player interactions
    interactions = [
        {"action": "feed", "xp": 10},
        {"action": "play", "xp": 15},
        {"action": "train", "xp": 20},
        {"action": "battle", "xp": 25},
    ]

    total_xp = 0

    for interaction in interactions:
        print(f"🎮 Player {interaction['action']}s the companion (+{interaction['xp']} XP)")

        tx_hash = sdk.dnft.add_experience(token_id, interaction["xp"])
        total_xp += interaction["xp"]

        current_xp = sdk.dnft.get_experience(token_id)
        level = sdk.dnft.get_evolution_level(token_id)

        print(f"   Total XP: {current_xp} | Level: {level}")

        # Check if evolved
        conditions = sdk.dnft.check_evolution_conditions(token_id)
        if conditions[0]["met"]:
            print(f"   🎉 EVOLUTION TRIGGERED!\n")
            break

        print()
        time.sleep(1)  # Simulate time between interactions

    print("=== Step 3: Generate AI Personality ===\n")

    if sdk.ai:
        # Build interaction history for AI
        interaction_history = ", ".join([i["action"] for i in interactions])

        personality_prompt = f"""
        A dragon companion has been interacted with in the following ways: {interaction_history}
        Total experience gained: {total_xp} XP

        Based on these interactions, generate:
        1. A unique personality trait (1-2 words)
        2. A special ability name
        3. A short backstory (2-3 sentences)

        Return as JSON with keys: personality, ability, backstory
        """

        print("🤖 Generating AI personality...")
        ai_response = sdk.ai.generate(
            prompt=personality_prompt,
            system_prompt="You are a fantasy game designer. Create engaging, balanced content. Return valid JSON.",
        )

        try:
            personality = json.loads(ai_response["content"])
            print(f"\n✨ Companion Evolved!\n")
            print(f"   Personality: {personality['personality']}")
            print(f"   Special Ability: {personality['ability']}")
            print(f"   Story: {personality['backstory']}\n")

            # Update NFT metadata with new personality
            evolved_metadata = sdk.dnft.create_metadata(
                name="Young Dragon",
                description=personality["backstory"],
                image_url="ipfs://QmDragonImage...",
                attributes=[
                    {"trait_type": "Type", "value": "Dragon"},
                    {"trait_type": "Rarity", "value": "Rare"},
                    {"trait_type": "Hatched", "value": "Yes"},
                    {"trait_type": "Personality", "value": personality["personality"]},
                    {"trait_type": "Special Ability", "value": personality["ability"]},
                    {"trait_type": "Experience", "value": total_xp},
                ],
            )

            print("📝 Updating NFT metadata...")
            update_result = sdk.dnft.update_metadata(token_id, evolved_metadata)
            print("✅ Metadata updated!\n")

        except json.JSONDecodeError:
            print("Raw AI response:", ai_response["content"])

    print("=== Step 4: Evolution Path ===\n")

    level = sdk.dnft.get_evolution_level(token_id)
    print("Evolution Path:")
    print(f"   Level {level}: Young Dragon ✅ (Current)")
    print(f"   Level {level + 1}: Adult Dragon 🔒 (Requires {(level + 1) * 100} XP)")
    print(f"   Level {level + 2}: Elder Dragon 🔒 (Requires {(level + 2) * 100} XP)")
    print(
        f"   Level {level + 3}: Legendary Dragon 🔒 (Requires {(level + 3) * 100} XP)\n"
    )

    print("✨ Evolving Companion example completed!\n")
    print("💡 Tips:")
    print("   - Each interaction type can grant different XP amounts")
    print("   - AI generates unique personalities based on interaction patterns")
    print("   - Metadata updates can trigger visual changes in marketplaces")
    print("   - Track evolution history with analytics\n")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"Error: {e}")
        exit(1)
