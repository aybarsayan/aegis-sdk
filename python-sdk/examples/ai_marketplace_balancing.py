"""
AI-Driven Marketplace Balancing Example (Python)
Demonstrates how to use AI to balance in-game economy
"""

import os
import json
from aegis_sdk import create_aegis_sdk
from web3 import Web3


def main():
    print("🏪 Aegis SDK - AI-Driven Marketplace Example (Python)\n")

    sdk = create_aegis_sdk(
        private_key=os.getenv("PRIVATE_KEY", "YOUR_PRIVATE_KEY"),
        network="moonbase",
        contracts={"economy": os.getenv("ECONOMY_CONTRACT", "0x...")},
        ai_config={
            "provider": "openai",
            "api_key": os.getenv("OPENAI_API_KEY"),
            "model": "gpt-4-turbo-preview",
        },
    )

    if not sdk.economy:
        raise Exception("Economy module not initialized")

    print("=== Step 1: Analyze Current Economy ===\n")

    # Get current economy health
    health = sdk.economy.get_economy_health()

    print("📊 Economy Metrics:")
    print(f"   Circulating Supply: {Web3.from_wei(health['circulatingSupply'], 'ether')} tokens")
    print(f"   Max Supply: {Web3.from_wei(health['maxSupply'], 'ether')} tokens")
    print(f"   Utilization Rate: {health['utilizationRate'] * 100:.2f}%")
    print(f"   Velocity Rate: {health['velocityRate'] * 100:.2f}%")
    print(f"   Drop Rate Multiplier: {health['dropRateMultiplier'] * 100:.0f}%")
    print(f"   Crafting Cost Multiplier: {health['craftingCostMultiplier'] * 100:.0f}%\n")

    print("=== Step 2: Simulate Marketplace Data ===\n")

    # Mock marketplace items
    market_items = [
        {"itemId": 1, "name": "Iron Sword", "currentPrice": "10", "dailyVolume": 150, "supply": 5000},
        {"itemId": 2, "name": "Health Potion", "currentPrice": "2", "dailyVolume": 800, "supply": 50000},
        {"itemId": 3, "name": "Dragon Scale", "currentPrice": "500", "dailyVolume": 5, "supply": 50},
        {"itemId": 4, "name": "Magic Scroll", "currentPrice": "50", "dailyVolume": 30, "supply": 300},
        {"itemId": 5, "name": "Gold Ore", "currentPrice": "5", "dailyVolume": 200, "supply": 10000},
    ]

    print("Current Marketplace Items:")
    for item in market_items:
        print(f"   {item['name']}:")
        print(f"     Price: {item['currentPrice']} tokens")
        print(f"     Daily Volume: {item['dailyVolume']} sales")
        print(f"     Supply: {item['supply']} units\n")

    print("=== Step 3: AI Economy Analysis ===\n")

    if not sdk.ai:
        print("⚠️  AI module not configured. Skipping AI analysis.\n")
        return

    # Build market summary for AI
    market_summary = "\n".join(
        [
            f"{item['name']}: Price={item['currentPrice']}, Volume={item['dailyVolume']}, Supply={item['supply']}"
            for item in market_items
        ]
    )

    economy_analysis_prompt = f"""
    Analyze this game economy and marketplace:

    ECONOMY HEALTH:
    - Circulating Supply: {Web3.from_wei(health['circulatingSupply'], 'ether')} tokens
    - Utilization Rate: {health['utilizationRate'] * 100:.2f}%
    - Velocity Rate: {health['velocityRate'] * 100:.2f}%

    MARKETPLACE ITEMS:
    {market_summary}

    Analyze and provide:
    1. Economic health assessment (healthy/inflated/deflated)
    2. Identify 2-3 items with pricing issues
    3. Suggest specific adjustments (increase/decrease by %)
    4. Reasoning for each suggestion

    Return as JSON:
    {{
      "health": "healthy|inflated|deflated",
      "issues": ["item1", "item2"],
      "adjustments": [
        {{"itemId": 1, "action": "increase|decrease", "percentage": 10, "reason": "..."}}
      ],
      "summary": "..."
    }}
    """

    print("🤖 Analyzing economy with AI...\n")

    ai_response = sdk.ai.generate(
        prompt=economy_analysis_prompt,
        system_prompt="You are an expert game economist. Analyze data and suggest balanced adjustments. Return valid JSON.",
        temperature=0.3,
    )

    try:
        analysis = json.loads(ai_response["content"])

        print("📈 AI Analysis Results:\n")
        print(f"   Economic Health: {analysis['health'].upper()}")
        print(f"   Summary: {analysis['summary']}\n")

        print("   Issues Identified:")
        for issue in analysis["issues"]:
            print(f"     • {issue}")
        print()

        print("   Recommended Adjustments:")
        for adj in analysis["adjustments"]:
            item = next((i for i in market_items if i["itemId"] == adj["itemId"]), None)
            if item:
                print(f"     {item['name']}:")
                print(f"       Action: {adj['action'].upper()} by {adj['percentage']}%")
                print(f"       Reason: {adj['reason']}\n")

        print("=== Step 4: Apply AI Suggestions ===\n")

        # Calculate new multipliers
        new_drop_rate = 10000  # 100%
        new_crafting_cost = 10000  # 100%

        if analysis["health"] == "inflated":
            new_drop_rate = 8500  # 85%
            new_crafting_cost = 11500  # 115%
            print("🔧 Applying anti-inflation measures...")
        elif analysis["health"] == "deflated":
            new_drop_rate = 11500  # 115%
            new_crafting_cost = 8500  # 85%
            print("🔧 Applying stimulus measures...")
        else:
            print("✅ Economy is healthy, minor adjustments only...")

        print(f"   New Drop Rate Multiplier: {new_drop_rate / 100}%")
        print(f"   New Crafting Cost Multiplier: {new_crafting_cost / 100}%\n")

        # Apply adjustments (simulation)
        try:
            sdk.economy.apply_ai_balancing(new_drop_rate, new_crafting_cost)
            print("✅ Adjustments applied successfully!\n")
        except Exception as e:
            print("ℹ️  Simulation mode - adjustments not applied to blockchain\n")

        print("=== Step 5: Monitor Impact ===\n")

        print("📊 Monitoring setup:")
        print("   • Real-time transaction tracking")
        print("   • Hourly price trend analysis")
        print("   • Daily AI re-analysis")
        print("   • Weekly adjustment reviews\n")

    except json.JSONDecodeError:
        print("Raw AI response:", ai_response["content"])
        print("\nError parsing AI response")

    print("✨ AI-Driven Marketplace example completed!\n")
    print("🎯 Key Takeaways:")
    print("   • AI provides data-driven economic insights")
    print("   • Automated balancing prevents inflation/deflation")
    print("   • Item-specific adjustments maintain game balance")
    print("   • Continuous monitoring ensures healthy economy\n")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"Error: {e}")
        exit(1)
