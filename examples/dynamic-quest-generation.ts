/**
 * @fileoverview Dynamic Quest Generation Example
 * Demonstrates how to create AI-generated quests based on player behavior
 */

import { AegisSDK, createAegisSDK } from '../src';

async function main() {
  console.log('🎮 Aegis SDK - Dynamic Quest Generation Example\n');

  // Initialize SDK
  const sdk = await createAegisSDK('YOUR_PRIVATE_KEY', 'moonbase', {
    dnft: '0x...',
    economy: '0x...',
  });

  const playerAddress = '0xYOUR_ADDRESS';

  // 1. Analyze player behavior
  console.log('1. Analyzing player behavior...');
  const playerStats = sdk.economy
    ? await sdk.economy.getPlayerStats(playerAddress)
    : null;

  if (sdk.analytics && sdk.dnft) {
    const playerActivity = await sdk.analytics.trackPlayerActivity(
      playerAddress,
      'dnft'
    );

    console.log('   Player Profile:');
    console.log(`     - Level: ${playerStats?.level || 0}`);
    console.log(`     - Session Count: ${playerActivity.sessionCount}`);
    console.log(`     - Items Collected: ${playerActivity.itemsCollected}`);
    console.log(`     - Quests Completed: ${playerActivity.questsCompleted}`);
    console.log(`     - Achievements: ${playerActivity.achievements.join(', ')}\n`);

    // 2. Generate personalized quest with AI
    if (sdk.ai) {
      console.log('2. Generating personalized quest...');

      const questPrompt = `
        Create a unique quest for a player with the following profile:
        - Level: ${playerStats?.level || 1}
        - Items Collected: ${playerActivity.itemsCollected}
        - Quests Completed: ${playerActivity.questsCompleted}
        - Playstyle: ${playerActivity.itemsCollected > 50 ? 'Collector' : 'Explorer'}

        The quest should be:
        - Appropriate for their level
        - Match their playstyle
        - Include specific objectives (3-5 tasks)
        - Have meaningful rewards

        Return as JSON with: title, description, objectives[], rewards[]
      `;

      const aiResponse = await sdk.ai.generate({
        prompt: questPrompt,
        systemPrompt:
          'You are an expert game designer. Create engaging, balanced quests. Always return valid JSON.',
      });

      console.log('   Generated Quest:');
      try {
        const quest = JSON.parse(aiResponse.content);
        console.log(`\n   📜 ${quest.title}`);
        console.log(`   ${quest.description}\n`);
        console.log('   Objectives:');
        quest.objectives?.forEach((obj: string, i: number) => {
          console.log(`     ${i + 1}. ${obj}`);
        });
        console.log('\n   Rewards:');
        quest.rewards?.forEach((reward: string) => {
          console.log(`     ⭐ ${reward}`);
        });
      } catch (e) {
        console.log(`   ${aiResponse.content}`);
      }

      console.log('\n');
    }

    // 3. Generate behavioral report
    const behaviorReport = await sdk.analytics.generatePlayerBehaviorReport(
      playerAddress,
      ['dnft', 'economy']
    );

    console.log('3. Player Behavior Analysis:');
    console.log(`   Playstyle: ${behaviorReport.playstyle}`);
    console.log(`   Activity Score: ${behaviorReport.activityScore}/100`);
    console.log('   Strengths:');
    behaviorReport.strengths.forEach((s) => console.log(`     - ${s}`));
    console.log('   Recommendations:');
    behaviorReport.recommendations.forEach((r) => console.log(`     - ${r}`));
    console.log('\n');

    // 4. Suggest quest rewards based on behavior
    if (sdk.ai) {
      console.log('4. Optimizing quest rewards...');

      const rewardPrompt = `
        Based on player behavior:
        - Playstyle: ${behaviorReport.playstyle}
        - Strengths: ${behaviorReport.strengths.join(', ')}

        Suggest 3 rewards that would motivate this player.
        Consider: items, currency, NFT upgrades, or special abilities.
        Return as a simple bullet list.
      `;

      const rewardSuggestions = await sdk.ai.generate({
        prompt: rewardPrompt,
        systemPrompt:
          'You are a game economy designer. Suggest balanced, motivating rewards.',
      });

      console.log('   AI-Suggested Rewards:');
      console.log(`   ${rewardSuggestions.content}\n`);
    }
  }

  console.log('✨ Dynamic quest generation completed!\n');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Error:', error);
    process.exit(1);
  });
