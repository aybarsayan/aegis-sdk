/**
 * Migration 002: Deploy Aegis Game Economy Contract
 *
 * This migration deploys the AegisGameEconomy token contract with UUPS proxy pattern.
 */

import { ethers, upgrades } from 'hardhat';
import fs from 'fs';
import path from 'path';

interface DeploymentInfo {
  contractName: string;
  implementation: string;
  proxy: string;
  admin: string;
  deployer: string;
  network: string;
  chainId: number;
  blockNumber: number;
  transactionHash: string;
  timestamp: number;
  gasUsed: string;
  constructorArgs: any[];
}

async function main() {
  console.log('🚀 Migration 002: Deploying AegisGameEconomy...\n');

  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log('Deploying with account:', deployer.address);
  console.log('Account balance:', ethers.utils.formatEther(await deployer.getBalance()));
  console.log('Network:', network.name);
  console.log('Chain ID:', network.chainId);
  console.log('');

  // Get contract factory
  const AegisGameEconomy = await ethers.getContractFactory('AegisGameEconomy');

  // Constructor arguments
  const name = 'Aegis Game Token';
  const symbol = 'AGT';
  const initialSupply = ethers.utils.parseEther('1000000'); // 1M tokens

  console.log('Contract parameters:');
  console.log('  Name:           ', name);
  console.log('  Symbol:         ', symbol);
  console.log('  Initial Supply: ', ethers.utils.formatEther(initialSupply));
  console.log('');

  // Deploy with proxy
  console.log('Deploying implementation and proxy...');
  const economy = await upgrades.deployProxy(
    AegisGameEconomy,
    [name, symbol, initialSupply],
    {
      kind: 'uups',
      initializer: 'initialize',
    }
  );

  await economy.deployed();

  // Get implementation address
  const implementationAddress = await upgrades.erc1967.getImplementationAddress(
    economy.address
  );

  const adminAddress = await upgrades.erc1967.getAdminAddress(economy.address);

  console.log('✅ AegisGameEconomy deployed successfully!');
  console.log('');
  console.log('Deployment addresses:');
  console.log('  Proxy:          ', economy.address);
  console.log('  Implementation: ', implementationAddress);
  console.log('  Admin:          ', adminAddress);
  console.log('');

  // Get deployment transaction details
  const deployTx = economy.deployTransaction;
  const receipt = await deployTx.wait();

  console.log('Transaction details:');
  console.log('  Transaction hash:', deployTx.hash);
  console.log('  Block number:    ', receipt.blockNumber);
  console.log('  Gas used:        ', receipt.gasUsed.toString());
  console.log('  Gas price:       ', ethers.utils.formatUnits(deployTx.gasPrice!, 'gwei'), 'gwei');
  console.log('');

  // Save deployment info
  const deploymentInfo: DeploymentInfo = {
    contractName: 'AegisGameEconomy',
    implementation: implementationAddress,
    proxy: economy.address,
    admin: adminAddress,
    deployer: deployer.address,
    network: network.name,
    chainId: network.chainId,
    blockNumber: receipt.blockNumber,
    transactionHash: deployTx.hash,
    timestamp: Math.floor(Date.now() / 1000),
    gasUsed: receipt.gasUsed.toString(),
    constructorArgs: [name, symbol, initialSupply.toString()],
  };

  // Save to deployments directory
  const deploymentsDir = path.join(__dirname, '../../deployments', network.name);
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const deploymentPath = path.join(deploymentsDir, 'AegisGameEconomy.json');
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));

  console.log('✅ Deployment info saved to:', deploymentPath);
  console.log('');

  // Verify initial state
  console.log('Verifying initial state...');
  const contractName = await economy.name();
  const contractSymbol = await economy.symbol();
  const totalSupply = await economy.totalSupply();
  const owner = await economy.owner();
  const deployerBalance = await economy.balanceOf(deployer.address);

  console.log('  Name:            ', contractName);
  console.log('  Symbol:          ', contractSymbol);
  console.log('  Total Supply:    ', ethers.utils.formatEther(totalSupply));
  console.log('  Owner:           ', owner);
  console.log('  Deployer Balance:', ethers.utils.formatEther(deployerBalance));
  console.log('');

  // Set up initial economic parameters
  console.log('Setting initial economic parameters...');
  const params = {
    baseRewardRate: 100, // 1% (in basis points)
    inflationRate: 500, // 5% annual
    maxSupply: ethers.utils.parseEther('10000000'), // 10M max
    minStakeAmount: ethers.utils.parseEther('100'), // 100 tokens min stake
    stakingRewardRate: 1000, // 10% APY
  };

  const setParamsTx = await economy.updateEconomicParams(params);
  await setParamsTx.wait();

  console.log('✅ Economic parameters set:');
  console.log('  Base Reward Rate:    ', params.baseRewardRate / 100, '%');
  console.log('  Inflation Rate:      ', params.inflationRate / 100, '%');
  console.log('  Max Supply:          ', ethers.utils.formatEther(params.maxSupply));
  console.log('  Min Stake Amount:    ', ethers.utils.formatEther(params.minStakeAmount));
  console.log('  Staking Reward Rate: ', params.stakingRewardRate / 100, '%');
  console.log('');

  // Verification instructions
  if (network.chainId !== 31337) {
    console.log('📝 To verify on block explorer:');
    console.log(`npx hardhat verify --network ${network.name} ${implementationAddress}`);
    console.log('');
  }

  console.log('✨ Migration 002 complete!');

  return {
    proxy: economy.address,
    implementation: implementationAddress,
    admin: adminAddress,
  };
}

// Execute migration
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('❌ Migration failed:', error);
      process.exit(1);
    });
}

export default main;
