/**
 * Migration 003: Setup Integration Between Contracts
 *
 * This migration configures the DNFT and Economy contracts to work together
 * by setting up proper permissions and connections.
 */

import { ethers } from 'hardhat';
import fs from 'fs';
import path from 'path';

interface DeploymentAddresses {
  dnft?: string;
  economy?: string;
}

async function loadDeploymentAddresses(network: string): Promise<DeploymentAddresses> {
  const deploymentsDir = path.join(__dirname, '../../deployments', network);
  const addresses: DeploymentAddresses = {};

  try {
    const dnftPath = path.join(deploymentsDir, 'AegisDNFT.json');
    if (fs.existsSync(dnftPath)) {
      const dnftData = JSON.parse(fs.readFileSync(dnftPath, 'utf-8'));
      addresses.dnft = dnftData.proxy;
    }

    const economyPath = path.join(deploymentsDir, 'AegisGameEconomy.json');
    if (fs.existsSync(economyPath)) {
      const economyData = JSON.parse(fs.readFileSync(economyPath, 'utf-8'));
      addresses.economy = economyData.proxy;
    }
  } catch (error) {
    console.error('Error loading deployment addresses:', error);
  }

  return addresses;
}

async function main() {
  console.log('🚀 Migration 003: Setting up contract integration...\n');

  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log('Configuring with account:', deployer.address);
  console.log('Network:', network.name);
  console.log('Chain ID:', network.chainId);
  console.log('');

  // Load deployed contract addresses
  const addresses = await loadDeploymentAddresses(network.name);

  if (!addresses.dnft || !addresses.economy) {
    throw new Error('Missing contract addresses. Please run migrations 001 and 002 first.');
  }

  console.log('Loaded contract addresses:');
  console.log('  DNFT:    ', addresses.dnft);
  console.log('  Economy: ', addresses.economy);
  console.log('');

  // Get contract instances
  const dnft = await ethers.getContractAt('AegisDNFT', addresses.dnft);
  const economy = await ethers.getContractAt('AegisGameEconomy', addresses.economy);

  // Step 1: Set Economy contract as game controller for DNFT
  console.log('📝 Step 1: Setting Economy contract as game controller for DNFT...');
  const setDNFTControllerTx = await dnft.setGameController(addresses.economy);
  await setDNFTControllerTx.wait();
  console.log('✅ Economy set as DNFT game controller');
  console.log('   Transaction:', setDNFTControllerTx.hash);
  console.log('');

  // Step 2: Set DNFT contract as game controller for Economy
  console.log('📝 Step 2: Setting DNFT contract as game controller for Economy...');
  const setEconomyControllerTx = await economy.setGameController(addresses.dnft);
  await setEconomyControllerTx.wait();
  console.log('✅ DNFT set as Economy game controller');
  console.log('   Transaction:', setEconomyControllerTx.hash);
  console.log('');

  // Step 3: Fund treasury with initial tokens (optional)
  const treasuryFunding = ethers.utils.parseEther('100000'); // 100k tokens
  console.log('📝 Step 3: Funding treasury with', ethers.utils.formatEther(treasuryFunding), 'tokens...');
  const fundTreasuryTx = await economy.fundTreasury(treasuryFunding);
  await fundTreasuryTx.wait();
  console.log('✅ Treasury funded');
  console.log('   Transaction:', fundTreasuryTx.hash);
  console.log('');

  // Step 4: Set up initial item prices
  console.log('📝 Step 4: Setting up initial item prices...');
  const items = [
    { id: 'sword_basic', price: ethers.utils.parseEther('100') },
    { id: 'armor_basic', price: ethers.utils.parseEther('150') },
    { id: 'potion_health', price: ethers.utils.parseEther('10') },
    { id: 'potion_mana', price: ethers.utils.parseEther('10') },
  ];

  for (const item of items) {
    const setPriceTx = await economy.setItemPrice(item.id, item.price);
    await setPriceTx.wait();
    console.log(`   ✓ ${item.id}: ${ethers.utils.formatEther(item.price)} AGT`);
  }
  console.log('✅ Item prices configured');
  console.log('');

  // Step 5: Verify integration
  console.log('🔍 Verifying integration...');
  const dnftController = await dnft.gameController();
  const economyController = await economy.gameController();
  const treasuryBalance = await economy.getTreasuryBalance();

  console.log('');
  console.log('Integration Status:');
  console.log('  DNFT Game Controller:    ', dnftController);
  console.log('  Economy Game Controller: ', economyController);
  console.log('  Treasury Balance:        ', ethers.utils.formatEther(treasuryBalance), 'AGT');
  console.log('  Items Configured:        ', items.length);
  console.log('');

  // Verify item prices
  console.log('Item Prices:');
  for (const item of items) {
    const price = await economy.getItemPrice(item.id);
    console.log(`  ${item.id}: ${ethers.utils.formatEther(price)} AGT`);
  }
  console.log('');

  // Save integration config
  const integrationConfig = {
    timestamp: Math.floor(Date.now() / 1000),
    network: network.name,
    chainId: network.chainId,
    contracts: {
      dnft: addresses.dnft,
      economy: addresses.economy,
    },
    integration: {
      dnftController: dnftController,
      economyController: economyController,
      treasuryBalance: treasuryBalance.toString(),
    },
    items: items.map((item) => ({
      id: item.id,
      price: item.price.toString(),
    })),
  };

  const configDir = path.join(__dirname, '../../deployments', network.name);
  const configPath = path.join(configDir, 'integration.json');
  fs.writeFileSync(configPath, JSON.stringify(integrationConfig, null, 2));

  console.log('✅ Integration config saved to:', configPath);
  console.log('');

  console.log('✨ Migration 003 complete!');
  console.log('');
  console.log('🎮 Your Aegis SDK contracts are now fully integrated and ready to use!');

  return integrationConfig;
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
