/**
 * @fileoverview Basic usage example for Aegis SDK
 * Demonstrates core functionality of the SDK
 */

import { AegisSDK, createAegisSDK } from '../src';
import { ethers } from 'ethers';

async function main() {
  console.log('🚀 Aegis SDK - Basic Usage Example\n');

  // 1. Create SDK instance
  console.log('1. Initializing SDK...');
  const sdk = await createAegisSDK(
    'YOUR_PRIVATE_KEY', // Replace with your private key
    'moonbase', // Using Moonbase Alpha testnet
    {
      dnft: '0x...', // Replace with deployed dNFT contract address
      economy: '0x...', // Replace with deployed economy contract address
    }
  );

  // Check if connected to Moonbeam
  const isMoonbeam = await sdk.isMoonbeam();
  console.log(`   Connected to Moonbeam: ${isMoonbeam}`);

  const network = await sdk.getNetwork();
  console.log(`   Network: ${network.name} (Chain ID: ${network.chainId})\n`);

  // 2. Dynamic NFT Operations
  if (sdk.dnft) {
    console.log('2. Dynamic NFT Operations...');

    // Mint a new dynamic NFT
    try {
      const metadata = {
        name: 'Hero NFT #1',
        description: 'A brave warrior ready for adventure',
        image: 'ipfs://...',
        attributes: [
          { trait_type: 'Level', value: 1 },
          { trait_type: 'Class', value: 'Warrior' },
          { trait_type: 'Power', value: 100 },
        ],
      };

      console.log('   Minting new NFT...');
      const { tokenId, transactionHash } = await sdk.dnft.mint(
        '0xYOUR_ADDRESS',
        metadata
      );

      console.log(`   ✅ NFT minted! Token ID: ${tokenId}`);
      console.log(`   Transaction: ${transactionHash}\n`);

      // Add experience to trigger evolution
      console.log('   Adding experience...');
      await sdk.dnft.addExperience(tokenId, 50);
      const exp = await sdk.dnft.getExperience(tokenId);
      console.log(`   Current XP: ${exp}`);

      const level = await sdk.dnft.getEvolutionLevel(tokenId);
      console.log(`   Evolution Level: ${level}\n`);
    } catch (error) {
      console.error('   ❌ Error:', error);
    }
  }

  // 3. AI Integration
  if (sdk.ai) {
    console.log('3. AI Integration...');

    try {
      // Generate AI response off-chain
      console.log('   Generating AI response...');
      const aiResponse = await sdk.ai.generate({
        prompt: 'Generate a short epic title for a level 5 warrior character',
        systemPrompt: 'You are a creative game designer. Be concise.',
      });

      console.log(`   AI Response: "${aiResponse.content}"`);
      console.log(`   Model: ${aiResponse.model}\n`);

      // Request on-chain AI update (requires Chainlink setup)
      // const { requestId } = await sdk.ai.requestOnChainUpdate(
      //   1, // Token ID
      //   'Generate new attributes based on player achievements'
      // );
      // console.log(`   Request ID: ${requestId}\n`);
    } catch (error) {
      console.error('   ❌ Error:', error);
    }
  }

  // 4. Economy Operations
  if (sdk.economy) {
    console.log('4. Economy Operations...');

    try {
      // Get economy health
      const health = await sdk.economy.getEconomyHealth();
      console.log('   Economy Health:');
      console.log(`     - Circulating Supply: ${ethers.utils.formatEther(health.circulatingSupply)}`);
      console.log(`     - Utilization Rate: ${(health.utilizationRate * 100).toFixed(2)}%`);
      console.log(`     - Drop Rate Multiplier: ${(health.dropRateMultiplier * 100).toFixed(0)}%`);
      console.log(`     - Crafting Cost Multiplier: ${(health.craftingCostMultiplier * 100).toFixed(0)}%\n`);

      // Get player stats
      const playerStats = await sdk.economy.getPlayerStats('0xYOUR_ADDRESS');
      console.log('   Player Stats:');
      console.log(`     - Level: ${playerStats.level}`);
      console.log(`     - Total Earned: ${ethers.utils.formatEther(playerStats.totalEarned)}`);
      console.log(`     - Total Spent: ${ethers.utils.formatEther(playerStats.totalSpent)}`);
      console.log(`     - Current Balance: ${ethers.utils.formatEther(playerStats.currentBalance)}\n`);

      // Analyze economy and get suggestions
      const analysis = await sdk.economy.analyzeAndSuggestBalancing();
      console.log('   AI Economy Suggestions:');
      console.log(`     ${analysis.suggestions.reasoning}\n`);
    } catch (error) {
      console.error('   ❌ Error:', error);
    }
  }

  // 5. Analytics
  console.log('5. Analytics...');

  try {
    // Register contracts
    sdk.analytics.registerContract('dnft', '0x...', []);
    sdk.analytics.registerContract('economy', '0x...', []);

    // Subscribe to real-time events
    sdk.analytics.subscribeToEvents('dnft', 'EvolutionTriggered', (event) => {
      console.log(`   🎉 Evolution Event: Token ${event.args.tokenId} evolved to level ${event.args.newLevel}`);
    });

    console.log('   ✅ Analytics initialized and listening for events...\n');
  } catch (error) {
    console.error('   ❌ Error:', error);
  }

  console.log('✨ Example completed!\n');
}

// Run the example
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
