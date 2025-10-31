/**
 * Moonbeam Integration Example
 *
 * Complete example showing how to use all Moonbeam-specific features
 * in the Aegis SDK
 */

import { ethers } from 'ethers';
import {
  XC20Manager,
  MoonbeamPrecompiles,
  MoonbeamGasOracle,
  MOONBEAM_NETWORKS,
  getMoonbeamRPC,
  formatNativeToken,
  getExplorerTxUrl,
} from '../src/moonbeam';

async function main() {
  console.log('🌙 Moonbeam Integration Example\n');

  // ============================================================================
  // 1. Setup Provider and Network
  // ============================================================================

  const network = 'moonbase'; // Use testnet for this example
  const rpcUrl = getMoonbeamRPC(network);

  console.log(`📡 Connecting to ${MOONBEAM_NETWORKS[network].name}`);
  console.log(`   RPC: ${rpcUrl}\n`);

  const provider = new ethers.providers.JsonRpcProvider(rpcUrl);

  // Get network info
  const networkInfo = await provider.getNetwork();
  const blockNumber = await provider.getBlockNumber();

  console.log(`✅ Connected to network`);
  console.log(`   Chain ID: ${networkInfo.chainId}`);
  console.log(`   Block: ${blockNumber.toLocaleString()}\n`);

  // ============================================================================
  // 2. XC-20 Token Operations
  // ============================================================================

  console.log('━'.repeat(80));
  console.log('📦 XC-20 Token Operations\n');

  const xc20Manager = new XC20Manager(provider, network);

  // Get known XC-20 assets
  const knownAssets = xc20Manager.getKnownAssets();
  console.log('Known XC-20 Assets:');
  Object.entries(knownAssets).forEach(([symbol, asset]) => {
    console.log(`   ${symbol}: ${asset.address}`);
  });
  console.log('');

  // Example: Get xcUNIT token info (testnet token)
  const xcUNIT = xc20Manager.getKnownAsset('xcUNIT');
  if (xcUNIT) {
    console.log(`Getting info for ${xcUNIT.symbol}...`);
    try {
      const tokenInfo = await xc20Manager.getTokenInfo(xcUNIT.address);
      console.log(`   Name: ${tokenInfo.name}`);
      console.log(`   Symbol: ${tokenInfo.symbol}`);
      console.log(`   Decimals: ${tokenInfo.decimals}`);
      console.log(`   Total Supply: ${ethers.utils.formatUnits(tokenInfo.totalSupply, tokenInfo.decimals)}\n`);
    } catch (error: any) {
      console.log(`   ⚠️  Token might not be deployed on testnet\n`);
    }
  }

  // ============================================================================
  // 3. Gas Price Oracle
  // ============================================================================

  console.log('━'.repeat(80));
  console.log('⛽ Gas Price Oracle\n');

  const gasOracle = new MoonbeamGasOracle(provider, network);

  // Get current gas price
  const currentGasPrice = await gasOracle.getCurrentGasPrice();
  console.log(`Current Gas Price: ${ethers.utils.formatUnits(currentGasPrice, 'gwei')} Gwei`);

  // Get gas price recommendations
  const recommendations = await gasOracle.getGasPriceRecommendations();
  console.log('\nGas Price Recommendations:');
  console.log(`   Slow:     ${ethers.utils.formatUnits(recommendations.slow, 'gwei')} Gwei`);
  console.log(`   Standard: ${ethers.utils.formatUnits(recommendations.standard, 'gwei')} Gwei`);
  console.log(`   Fast:     ${ethers.utils.formatUnits(recommendations.fast, 'gwei')} Gwei`);
  console.log(`   Instant:  ${ethers.utils.formatUnits(recommendations.instant, 'gwei')} Gwei`);

  // Get EIP-1559 parameters
  console.log('\nEIP-1559 Parameters (Standard):');
  const eip1559Params = await gasOracle.getEIP1559Params('standard');
  console.log(`   Base Fee:           ${ethers.utils.formatUnits(eip1559Params.baseFee, 'gwei')} Gwei`);
  console.log(`   Max Priority Fee:   ${ethers.utils.formatUnits(eip1559Params.maxPriorityFeePerGas, 'gwei')} Gwei`);
  console.log(`   Max Fee Per Gas:    ${ethers.utils.formatUnits(eip1559Params.maxFeePerGas, 'gwei')} Gwei\n`);

  // Predict optimal gas price
  const prediction = await gasOracle.predictOptimalGasPrice();
  console.log('Optimal Gas Price Prediction:');
  console.log(`   Recommended: ${ethers.utils.formatUnits(prediction.recommended, 'gwei')} Gwei`);
  console.log(`   Confidence: ${prediction.confidence}`);
  console.log(`   Reasons:`);
  prediction.reasons.forEach((reason) => console.log(`      - ${reason}`));
  console.log('');

  // ============================================================================
  // 4. Moonbeam Precompiles
  // ============================================================================

  console.log('━'.repeat(80));
  console.log('🔧 Moonbeam Precompiles\n');

  const precompiles = new MoonbeamPrecompiles(provider);

  console.log('Available Precompiles:');
  console.log(`   Staking:       ${MoonbeamPrecompiles.getAddress('STAKING')}`);
  console.log(`   Batch:         ${MoonbeamPrecompiles.getAddress('BATCH')}`);
  console.log(`   XTokens:       ${MoonbeamPrecompiles.getAddress('XTOKENS')}`);
  console.log(`   Randomness:    ${MoonbeamPrecompiles.getAddress('RANDOMNESS')}`);
  console.log(`   XCM Transactor: ${MoonbeamPrecompiles.getAddress('XCM_TRANSACTOR')}\n`);

  // Example: Check if address is delegator (requires actual delegator address)
  const testAddress = '0x0000000000000000000000000000000000000000';
  console.log(`Checking if ${testAddress} is a delegator...`);
  try {
    const isDelegator = await precompiles.staking.isDelegator(testAddress);
    console.log(`   Result: ${isDelegator ? 'Yes' : 'No'}\n`);
  } catch (error: any) {
    console.log(`   ⚠️  Could not check (expected on testnet)\n`);
  }

  // ============================================================================
  // 5. Transaction Estimation
  // ============================================================================

  console.log('━'.repeat(80));
  console.log('💸 Transaction Estimation\n');

  // Estimate a simple transfer
  const estimatedGas = await gasOracle.estimateGas({
    from: '0x0000000000000000000000000000000000000001',
    to: '0x0000000000000000000000000000000000000002',
    value: ethers.utils.parseEther('1'),
  });

  console.log('Estimated Gas for 1 DEV transfer:');
  console.log(`   Gas Limit:    ${estimatedGas.gasLimit.toString()}`);
  console.log(`   Gas Price:    ${ethers.utils.formatUnits(estimatedGas.gasPrice, 'gwei')} Gwei`);
  console.log(`   Est. Cost:    ${estimatedGas.estimatedCostFormatted} DEV\n`);

  // ============================================================================
  // 6. Batch Transactions (Example)
  // ============================================================================

  console.log('━'.repeat(80));
  console.log('📦 Batch Transaction Example\n');

  console.log('Batch precompile allows executing multiple transactions in one:');
  console.log('   - Transfer tokens to multiple addresses');
  console.log('   - Approve multiple contracts');
  console.log('   - Call multiple contract functions');
  console.log('   - All atomic (all succeed or all fail)\n');

  console.log('Example batch calls:');
  const batchCalls = [
    {
      to: '0xContractAddress1',
      value: 0,
      callData: '0x...', // Encoded function call
      gasLimit: 100000,
    },
    {
      to: '0xContractAddress2',
      value: 0,
      callData: '0x...', // Encoded function call
      gasLimit: 150000,
    },
  ];

  console.log(`   Total calls: ${batchCalls.length}`);
  console.log(`   Total gas limit: ${batchCalls.reduce((sum, call) => sum + call.gasLimit, 0)}\n`);

  // ============================================================================
  // 7. Network Information
  // ============================================================================

  console.log('━'.repeat(80));
  console.log('🌐 Network Information\n');

  const networkConfig = MOONBEAM_NETWORKS[network];

  console.log(`Network: ${networkConfig.name}`);
  console.log(`Chain ID: ${networkConfig.chainId}`);
  console.log(`Native Token: ${networkConfig.nativeCurrency.name} (${networkConfig.nativeCurrency.symbol})`);
  console.log(`Explorer: ${networkConfig.explorerUrl}`);
  console.log(`Is Testnet: ${networkConfig.isTestnet ? 'Yes' : 'No'}`);
  if (networkConfig.faucet) {
    console.log(`Faucet: ${networkConfig.faucet}`);
  }
  console.log('');

  console.log('Available RPC Endpoints:');
  networkConfig.rpcUrls.forEach((url, i) => {
    console.log(`   ${i + 1}. ${url}`);
  });
  console.log('');

  console.log('Available WebSocket Endpoints:');
  networkConfig.wsUrls.forEach((url, i) => {
    console.log(`   ${i + 1}. ${url}`);
  });
  console.log('');

  // ============================================================================
  // 8. Utility Functions
  // ============================================================================

  console.log('━'.repeat(80));
  console.log('🛠️  Utility Functions\n');

  // Format native token
  const balance = ethers.utils.parseEther('123.456789');
  const formatted = formatNativeToken(balance, network, 4);
  console.log(`Formatted balance: ${formatted}`);

  // Explorer URLs
  const txHash = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
  const explorerUrl = getExplorerTxUrl(network, txHash);
  console.log(`Explorer URL: ${explorerUrl}\n`);

  // ============================================================================
  // Summary
  // ============================================================================

  console.log('━'.repeat(80));
  console.log('✨ Summary\n');

  console.log('This example demonstrated:');
  console.log('   ✅ Connecting to Moonbeam networks');
  console.log('   ✅ Working with XC-20 tokens');
  console.log('   ✅ Gas price oracle and EIP-1559');
  console.log('   ✅ Moonbeam precompiles (Staking, Batch, XTokens)');
  console.log('   ✅ Transaction estimation');
  console.log('   ✅ Batch transactions');
  console.log('   ✅ Network configuration');
  console.log('   ✅ Utility functions\n');

  console.log('📚 Next Steps:');
  console.log('   1. Get testnet tokens from the faucet');
  console.log('   2. Try delegating to a collator');
  console.log('   3. Transfer XC-20 tokens');
  console.log('   4. Use batch transactions for multi-call operations');
  console.log('   5. Explore XCM for cross-chain transfers\n');

  console.log('🌙 Moonbeam integration complete!');
}

// Run the example
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Error:', error);
    process.exit(1);
  });
