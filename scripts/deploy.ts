import { ethers, upgrades } from "hardhat";

async function main() {
  console.log("🚀 Aegis SDK - Contract Deployment Script\n");

  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log("Deploying contracts with account:", deployer.address);
  console.log("Network:", network.name, `(Chain ID: ${network.chainId})`);
  console.log("Account balance:", ethers.utils.formatEther(await deployer.getBalance()), "ETH\n");

  // Deploy AegisDNFT
  console.log("1️⃣  Deploying AegisDNFT (Upgradeable)...");

  const AegisDNFT = await ethers.getContractFactory("AegisDNFT");

  // Chainlink configuration (Moonbase Alpha values)
  const chainlinkConfig = {
    oracle: "0x...", // Replace with Chainlink oracle address
    jobId: ethers.utils.formatBytes32String("..."), // Replace with job ID
    fee: ethers.utils.parseEther("0.1"), // LINK fee
    linkToken: "0x...", // Replace with LINK token address
  };

  const dnft = await upgrades.deployProxy(
    AegisDNFT,
    [
      "Aegis Dynamic NFT", // name
      "ADNFT", // symbol
      chainlinkConfig.oracle,
      chainlinkConfig.jobId,
      chainlinkConfig.fee,
      chainlinkConfig.linkToken,
    ],
    { initializer: "initialize" }
  );

  await dnft.deployed();

  console.log("   ✅ AegisDNFT deployed to:", dnft.address);
  console.log("   Implementation:", await upgrades.erc1967.getImplementationAddress(dnft.address));
  console.log();

  // Deploy AegisGameEconomy
  console.log("2️⃣  Deploying AegisGameEconomy (Upgradeable)...");

  const AegisGameEconomy = await ethers.getContractFactory("AegisGameEconomy");

  const economy = await upgrades.deployProxy(
    AegisGameEconomy,
    [
      "Aegis Game Token", // name
      "AGT", // symbol
      ethers.utils.parseEther("1000000000"), // max supply: 1 billion
    ],
    { initializer: "initialize" }
  );

  await economy.deployed();

  console.log("   ✅ AegisGameEconomy deployed to:", economy.address);
  console.log("   Implementation:", await upgrades.erc1967.getImplementationAddress(economy.address));
  console.log();

  // Configure contracts
  console.log("3️⃣  Configuring contracts...\n");

  // Authorize oracle for dNFT
  console.log("   Authorizing oracle for dNFT...");
  const authTx = await dnft.authorizeOracle(deployer.address); // In production, use Chainlink oracle
  await authTx.wait();
  console.log("   ✅ Oracle authorized\n");

  // Authorize economy contract for game operations
  console.log("   Authorizing deployer for economy...");
  const authEconomyTx = await economy.authorizeGame(deployer.address);
  await authEconomyTx.wait();
  console.log("   ✅ Game authorized\n");

  // Set initial item drop rates
  console.log("   Setting initial item drop rates...");
  const items = [
    { id: 1, name: "Common Sword", dropRate: 5000 }, // 50%
    { id: 2, name: "Health Potion", dropRate: 8000 }, // 80%
    { id: 3, name: "Rare Shield", dropRate: 1000 }, // 10%
    { id: 4, name: "Epic Armor", dropRate: 500 }, // 5%
    { id: 5, name: "Legendary Weapon", dropRate: 100 }, // 1%
  ];

  for (const item of items) {
    const tx = await economy.setItemDropRate(item.id, item.dropRate);
    await tx.wait();
    console.log(`   • ${item.name}: ${item.dropRate / 100}%`);
  }
  console.log();

  // Set crafting costs
  console.log("   Setting crafting costs...");
  const craftingCosts = [
    { id: 1, cost: ethers.utils.parseEther("10") },
    { id: 2, cost: ethers.utils.parseEther("5") },
    { id: 3, cost: ethers.utils.parseEther("50") },
    { id: 4, cost: ethers.utils.parseEther("100") },
    { id: 5, cost: ethers.utils.parseEther("500") },
  ];

  for (const item of craftingCosts) {
    const tx = await economy.setCraftingCost(item.id, item.cost);
    await tx.wait();
    const itemName = items.find((i) => i.id === item.id)?.name;
    console.log(`   • ${itemName}: ${ethers.utils.formatEther(item.cost)} tokens`);
  }
  console.log();

  // Summary
  console.log("=".repeat(70));
  console.log("📋 DEPLOYMENT SUMMARY");
  console.log("=".repeat(70));
  console.log();
  console.log("Network:", network.name);
  console.log("Chain ID:", network.chainId);
  console.log("Deployer:", deployer.address);
  console.log();
  console.log("📄 Contract Addresses:");
  console.log("   AegisDNFT:", dnft.address);
  console.log("   AegisGameEconomy:", economy.address);
  console.log();
  console.log("💡 Next Steps:");
  console.log("   1. Verify contracts on block explorer");
  console.log("   2. Update SDK examples with contract addresses");
  console.log("   3. Configure Chainlink Functions");
  console.log("   4. Test with SDK examples");
  console.log();
  console.log("🔗 Verification Commands:");
  console.log(`   npx hardhat verify --network ${network.name} ${dnft.address}`);
  console.log(`   npx hardhat verify --network ${network.name} ${economy.address}`);
  console.log();
  console.log("✅ Deployment completed successfully!");
  console.log("=".repeat(70));
  console.log();

  // Save deployment info
  const fs = require("fs");
  const deploymentInfo = {
    network: network.name,
    chainId: network.chainId,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      AegisDNFT: {
        proxy: dnft.address,
        implementation: await upgrades.erc1967.getImplementationAddress(dnft.address),
      },
      AegisGameEconomy: {
        proxy: economy.address,
        implementation: await upgrades.erc1967.getImplementationAddress(economy.address),
      },
    },
  };

  fs.writeFileSync(
    `deployments/${network.name}-${Date.now()}.json`,
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log(`📁 Deployment info saved to deployments/${network.name}-${Date.now()}.json\n`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
