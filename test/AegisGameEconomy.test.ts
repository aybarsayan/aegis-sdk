import { expect } from "chai";
import { ethers, upgrades } from "hardhat";
import { AegisGameEconomy } from "../typechain-types";
import { SignerWithAddress } from "@nomiclabs/hardhat-ethers/signers";

describe("AegisGameEconomy", function () {
  let economy: AegisGameEconomy;
  let owner: SignerWithAddress;
  let game: SignerWithAddress;
  let user1: SignerWithAddress;
  let user2: SignerWithAddress;

  const MAX_SUPPLY = ethers.utils.parseEther("1000000"); // 1 million tokens

  beforeEach(async function () {
    [owner, game, user1, user2] = await ethers.getSigners();

    const AegisGameEconomy = await ethers.getContractFactory("AegisGameEconomy");
    economy = (await upgrades.deployProxy(
      AegisGameEconomy,
      ["Aegis Game Token", "AGT", MAX_SUPPLY],
      { initializer: "initialize" }
    )) as AegisGameEconomy;

    await economy.deployed();
  });

  describe("Deployment", function () {
    it("Should set the correct name and symbol", async function () {
      expect(await economy.name()).to.equal("Aegis Game Token");
      expect(await economy.symbol()).to.equal("AGT");
    });

    it("Should set max supply correctly", async function () {
      const config = await economy.economicConfig();
      expect(config.maxSupply).to.equal(MAX_SUPPLY);
    });

    it("Should initialize with default multipliers", async function () {
      const config = await economy.economicConfig();
      expect(config.dropRateMultiplier).to.equal(10000); // 100%
      expect(config.craftingCostMultiplier).to.equal(10000); // 100%
    });

    it("Should have dynamic balancing enabled by default", async function () {
      const config = await economy.economicConfig();
      expect(config.dynamicBalancingEnabled).to.be.true;
    });
  });

  describe("Game Authorization", function () {
    it("Should authorize game contract", async function () {
      await economy.authorizeGame(game.address);
      expect(await economy.authorizedGames(game.address)).to.be.true;
    });

    it("Should revoke game authorization", async function () {
      await economy.authorizeGame(game.address);
      await economy.revokeGame(game.address);
      expect(await economy.authorizedGames(game.address)).to.be.false;
    });

    it("Should only allow owner to authorize games", async function () {
      await expect(
        economy.connect(user1).authorizeGame(game.address)
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });

    it("Should emit events on authorization changes", async function () {
      await expect(economy.authorizeGame(game.address))
        .to.emit(economy, "GameAuthorized")
        .withArgs(game.address);

      await expect(economy.revokeGame(game.address))
        .to.emit(economy, "GameRevoked")
        .withArgs(game.address);
    });
  });

  describe("Token Minting", function () {
    beforeEach(async function () {
      await economy.authorizeGame(game.address);
    });

    it("Should mint reward tokens", async function () {
      const amount = ethers.utils.parseEther("100");

      await economy.connect(game).mintReward(user1.address, amount, "Quest completed");

      expect(await economy.balanceOf(user1.address)).to.equal(amount);
      expect(await economy.totalEarned(user1.address)).to.equal(amount);
    });

    it("Should only allow authorized games to mint", async function () {
      const amount = ethers.utils.parseEther("100");

      await expect(
        economy.connect(user1).mintReward(user2.address, amount, "Hack")
      ).to.be.revertedWith("AegisGameEconomy: caller is not authorized");
    });

    it("Should revert if minting exceeds max supply", async function () {
      const tooMuch = MAX_SUPPLY.add(1);

      await expect(
        economy.connect(game).mintReward(user1.address, tooMuch, "Too much")
      ).to.be.revertedWith("AegisGameEconomy: max supply exceeded");
    });

    it("Should emit event on minting", async function () {
      const amount = ethers.utils.parseEther("100");

      await expect(
        economy.connect(game).mintReward(user1.address, amount, "Quest")
      )
        .to.emit(economy, "TokensMinted")
        .withArgs(user1.address, amount, "Quest");
    });
  });

  describe("Token Burning", function () {
    beforeEach(async function () {
      await economy.authorizeGame(game.address);
      const amount = ethers.utils.parseEther("1000");
      await economy.connect(game).mintReward(user1.address, amount, "Initial");
    });

    it("Should burn tokens for crafting", async function () {
      const burnAmount = ethers.utils.parseEther("100");
      const initialBalance = await economy.balanceOf(user1.address);

      await economy.connect(game).burnTokens(user1.address, burnAmount, "Crafting");

      expect(await economy.balanceOf(user1.address)).to.equal(
        initialBalance.sub(burnAmount)
      );
      expect(await economy.totalSpent(user1.address)).to.equal(burnAmount);
    });

    it("Should only allow authorized games to burn", async function () {
      const amount = ethers.utils.parseEther("100");

      await expect(
        economy.connect(user1).burnTokens(user1.address, amount, "Self burn")
      ).to.be.revertedWith("AegisGameEconomy: caller is not authorized");
    });

    it("Should emit event on burning", async function () {
      const amount = ethers.utils.parseEther("100");

      await expect(
        economy.connect(game).burnTokens(user1.address, amount, "Crafting")
      )
        .to.emit(economy, "TokensBurned")
        .withArgs(user1.address, amount, "Crafting");
    });
  });

  describe("Item Drop Rates", function () {
    it("Should set item drop rate", async function () {
      await economy.setItemDropRate(1, 5000); // 50%

      expect(await economy.itemDropRates(1)).to.equal(5000);
    });

    it("Should calculate effective drop rate", async function () {
      await economy.setItemDropRate(1, 5000); // 50%

      const effectiveRate = await economy.getEffectiveDropRate(1);
      expect(effectiveRate).to.equal(5000); // 50% * 100% multiplier
    });

    it("Should apply multiplier to drop rate", async function () {
      await economy.setItemDropRate(1, 5000); // 50%
      await economy.updateEconomicConfig(8000, 10000, 10000); // 80% drop multiplier

      const effectiveRate = await economy.getEffectiveDropRate(1);
      expect(effectiveRate).to.equal(4000); // 50% * 80%
    });

    it("Should emit event on drop rate change", async function () {
      await expect(economy.setItemDropRate(1, 5000))
        .to.emit(economy, "ItemDropRateUpdated")
        .withArgs(1, 5000);
    });
  });

  describe("Crafting Costs", function () {
    it("Should set crafting cost", async function () {
      const cost = ethers.utils.parseEther("10");

      await economy.setCraftingCost(1, cost);

      expect(await economy.craftingCosts(1)).to.equal(cost);
    });

    it("Should calculate effective crafting cost", async function () {
      const cost = ethers.utils.parseEther("10");
      await economy.setCraftingCost(1, cost);

      const effectiveCost = await economy.getEffectiveCraftingCost(1);
      expect(effectiveCost).to.equal(cost);
    });

    it("Should apply multiplier to crafting cost", async function () {
      const cost = ethers.utils.parseEther("10");
      await economy.setCraftingCost(1, cost);
      await economy.updateEconomicConfig(10000, 12000, 10000); // 120% craft multiplier

      const effectiveCost = await economy.getEffectiveCraftingCost(1);
      expect(effectiveCost).to.equal(ethers.utils.parseEther("12")); // 10 * 120%
    });
  });

  describe("Economic Config", function () {
    it("Should update economic configuration", async function () {
      await economy.updateEconomicConfig(8000, 11000, 10500);

      const config = await economy.economicConfig();
      expect(config.dropRateMultiplier).to.equal(8000);
      expect(config.craftingCostMultiplier).to.equal(11000);
      expect(config.inflationRate).to.equal(10500);
    });

    it("Should emit event on config update", async function () {
      await expect(economy.updateEconomicConfig(8000, 11000, 10500))
        .to.emit(economy, "EconomicConfigUpdated")
        .withArgs(8000, 11000, 10500);
    });

    it("Should only allow owner to update config", async function () {
      await expect(
        economy.connect(user1).updateEconomicConfig(8000, 11000, 10500)
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });
  });

  describe("AI Balancing", function () {
    it("Should apply AI balancing adjustments", async function () {
      await economy.applyAIBalancing(9000, 11000);

      const config = await economy.economicConfig();
      expect(config.dropRateMultiplier).to.equal(9000);
      expect(config.craftingCostMultiplier).to.equal(11000);
    });

    it("Should require dynamic balancing to be enabled", async function () {
      await economy.setDynamicBalancing(false);

      await expect(
        economy.applyAIBalancing(9000, 11000)
      ).to.be.revertedWith("AegisGameEconomy: dynamic balancing is disabled");
    });

    it("Should only allow owner to apply AI balancing", async function () {
      await expect(
        economy.connect(user1).applyAIBalancing(9000, 11000)
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });
  });

  describe("Player Stats", function () {
    beforeEach(async function () {
      await economy.authorizeGame(game.address);
    });

    it("Should track player level", async function () {
      await economy.connect(game).updatePlayerLevel(user1.address, 5);

      expect(await economy.playerLevel(user1.address)).to.equal(5);
    });

    it("Should get comprehensive player stats", async function () {
      const earned = ethers.utils.parseEther("1000");
      const spent = ethers.utils.parseEther("300");

      await economy.connect(game).mintReward(user1.address, earned, "Rewards");
      await economy.connect(game).burnTokens(user1.address, spent, "Crafting");
      await economy.connect(game).updatePlayerLevel(user1.address, 10);

      const stats = await economy.getPlayerStats(user1.address);
      expect(stats.level).to.equal(10);
      expect(stats.earned).to.equal(earned);
      expect(stats.spent).to.equal(spent);
      expect(stats.balance).to.equal(earned.sub(spent));
    });
  });

  describe("Economy Health", function () {
    beforeEach(async function () {
      await economy.authorizeGame(game.address);
    });

    it("Should calculate economy health metrics", async function () {
      const amount = ethers.utils.parseEther("100000");
      await economy.connect(game).mintReward(user1.address, amount, "Test");

      const [circulatingSupply, utilizationRate, velocityRate] =
        await economy.getEconomyHealth();

      expect(circulatingSupply).to.equal(amount);
      expect(utilizationRate).to.be.gt(0);
    });
  });

  describe("Edge Cases", function () {
    beforeEach(async function () {
      await economy.authorizeGame(game.address);
    });

    it("Should handle zero amount minting", async function () {
      await economy.connect(game).mintReward(user1.address, 0, "Zero");

      expect(await economy.balanceOf(user1.address)).to.equal(0);
    });

    it("Should handle multiple transactions", async function () {
      const amount = ethers.utils.parseEther("100");

      for (let i = 0; i < 5; i++) {
        await economy.connect(game).mintReward(user1.address, amount, `Tx ${i}`);
      }

      expect(await economy.balanceOf(user1.address)).to.equal(amount.mul(5));
    });
  });
});
