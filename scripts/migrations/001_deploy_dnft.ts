/**
 * Migration 001: Deploy Aegis Dynamic NFT Contract
 *
 * This migration deploys the AegisDNFT contract with UUPS proxy pattern
 * for upgradeability.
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
  console.log('🚀 Migration 001: Deploying AegisDNFT...\n');

  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log('Deploying with account:', deployer.address);
  console.log('Account balance:', ethers.utils.formatEther(await deployer.getBalance()));
  console.log('Network:', network.name);
  console.log('Chain ID:', network.chainId);
  console.log('');

  // Get contract factory
  const AegisDNFT = await ethers.getContractFactory('AegisDNFT');

  // Constructor arguments
  const name = 'Aegis Dynamic Character';
  const symbol = 'AEGIS';
  const baseURI = 'https://api.aegis-sdk.io/metadata/';

  console.log('Contract parameters:');
  console.log('  Name:', name);
  console.log('  Symbol:', symbol);
  console.log('  Base URI:', baseURI);
  console.log('');

  // Deploy with proxy
  console.log('Deploying implementation and proxy...');
  const dnft = await upgrades.deployProxy(
    AegisDNFT,
    [name, symbol, baseURI],
    {
      kind: 'uups',
      initializer: 'initialize',
    }
  );

  await dnft.deployed();

  // Get implementation address
  const implementationAddress = await upgrades.erc1967.getImplementationAddress(
    dnft.address
  );

  const adminAddress = await upgrades.erc1967.getAdminAddress(dnft.address);

  console.log('✅ AegisDNFT deployed successfully!');
  console.log('');
  console.log('Deployment addresses:');
  console.log('  Proxy:          ', dnft.address);
  console.log('  Implementation: ', implementationAddress);
  console.log('  Admin:          ', adminAddress);
  console.log('');

  // Get deployment transaction details
  const deployTx = dnft.deployTransaction;
  const receipt = await deployTx.wait();

  console.log('Transaction details:');
  console.log('  Transaction hash:', deployTx.hash);
  console.log('  Block number:    ', receipt.blockNumber);
  console.log('  Gas used:        ', receipt.gasUsed.toString());
  console.log('  Gas price:       ', ethers.utils.formatUnits(deployTx.gasPrice!, 'gwei'), 'gwei');
  console.log('');

  // Save deployment info
  const deploymentInfo: DeploymentInfo = {
    contractName: 'AegisDNFT',
    implementation: implementationAddress,
    proxy: dnft.address,
    admin: adminAddress,
    deployer: deployer.address,
    network: network.name,
    chainId: network.chainId,
    blockNumber: receipt.blockNumber,
    transactionHash: deployTx.hash,
    timestamp: Math.floor(Date.now() / 1000),
    gasUsed: receipt.gasUsed.toString(),
    constructorArgs: [name, symbol, baseURI],
  };

  // Save to deployments directory
  const deploymentsDir = path.join(__dirname, '../../deployments', network.name);
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const deploymentPath = path.join(deploymentsDir, 'AegisDNFT.json');
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));

  console.log('✅ Deployment info saved to:', deploymentPath);
  console.log('');

  // Verify initial state
  console.log('Verifying initial state...');
  const contractName = await dnft.name();
  const contractSymbol = await dnft.symbol();
  const owner = await dnft.owner();

  console.log('  Name:   ', contractName);
  console.log('  Symbol: ', contractSymbol);
  console.log('  Owner:  ', owner);
  console.log('');

  // Verification instructions
  if (network.chainId !== 31337) {
    console.log('📝 To verify on block explorer:');
    console.log(`npx hardhat verify --network ${network.name} ${implementationAddress}`);
    console.log('');
  }

  console.log('✨ Migration 001 complete!');

  return {
    proxy: dnft.address,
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
