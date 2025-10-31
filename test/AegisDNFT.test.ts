import { expect } from "chai";
import { ethers, upgrades } from "hardhat";
import { AegisDNFT } from "../typechain-types";
import { SignerWithAddress } from "@nomiclabs/hardhat-ethers/signers";

describe("AegisDNFT", function () {
  let dnft: AegisDNFT;
  let owner: SignerWithAddress;
  let user1: SignerWithAddress;
  let user2: SignerWithAddress;
  let oracle: SignerWithAddress;

  const MOCK_ORACLE_ADDRESS = "0x0000000000000000000000000000000000000001";
  const MOCK_JOB_ID = ethers.utils.formatBytes32String("test-job");
  const MOCK_FEE = ethers.utils.parseEther("0.1");
  const MOCK_LINK_TOKEN = "0x0000000000000000000000000000000000000002";

  beforeEach(async function () {
    [owner, user1, user2, oracle] = await ethers.getSigners();

    const AegisDNFT = await ethers.getContractFactory("AegisDNFT");
    dnft = (await upgrades.deployProxy(
      AegisDNFT,
      [
        "Aegis Dynamic NFT",
        "ADNFT",
        MOCK_ORACLE_ADDRESS,
        MOCK_JOB_ID,
        MOCK_FEE,
        MOCK_LINK_TOKEN,
      ],
      { initializer: "initialize" }
    )) as AegisDNFT;

    await dnft.deployed();
  });

  describe("Deployment", function () {
    it("Should set the correct name and symbol", async function () {
      expect(await dnft.name()).to.equal("Aegis Dynamic NFT");
      expect(await dnft.symbol()).to.equal("ADNFT");
    });

    it("Should set the owner correctly", async function () {
      expect(await dnft.owner()).to.equal(owner.address);
    });
  });

  describe("Minting", function () {
    it("Should mint a new NFT", async function () {
      const tokenURI = "ipfs://QmTest123";

      await dnft.safeMint(user1.address, tokenURI);

      expect(await dnft.balanceOf(user1.address)).to.equal(1);
      expect(await dnft.ownerOf(1)).to.equal(user1.address);
      expect(await dnft.tokenURI(1)).to.equal(tokenURI);
    });

    it("Should only allow owner to mint", async function () {
      await expect(
        dnft.connect(user1).safeMint(user2.address, "ipfs://test")
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });

    it("Should mint with initial evolution level 1", async function () {
      await dnft.safeMint(user1.address, "ipfs://test");

      expect(await dnft.getEvolutionLevel(1)).to.equal(1);
    });

    it("Should mint with zero initial experience", async function () {
      await dnft.safeMint(user1.address, "ipfs://test");

      expect(await dnft.getExperience(1)).to.equal(0);
    });
  });

  describe("Experience and Evolution", function () {
    beforeEach(async function () {
      await dnft.safeMint(user1.address, "ipfs://test");
    });

    it("Should add experience to NFT", async function () {
      await dnft.addExperience(1, 50);

      expect(await dnft.getExperience(1)).to.equal(50);
    });

    it("Should trigger evolution when threshold reached", async function () {
      const level = await dnft.getEvolutionLevel(1);
      const requiredXP = level.mul(100);

      await expect(dnft.addExperience(1, requiredXP))
        .to.emit(dnft, "EvolutionTriggered")
        .withArgs(1, level.add(1));

      expect(await dnft.getEvolutionLevel(1)).to.equal(level.add(1));
    });

    it("Should accumulate experience across multiple additions", async function () {
      await dnft.addExperience(1, 30);
      await dnft.addExperience(1, 20);
      await dnft.addExperience(1, 50);

      expect(await dnft.getExperience(1)).to.equal(100);
    });

    it("Should only allow owner to add experience", async function () {
      await expect(
        dnft.connect(user1).addExperience(1, 50)
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });
  });

  describe("Attributes", function () {
    beforeEach(async function () {
      await dnft.safeMint(user1.address, "ipfs://test");
      await dnft.authorizeOracle(oracle.address);
    });

    it("Should set token attribute by oracle", async function () {
      await dnft.connect(oracle).setTokenAttribute(1, "title", "Dragon Slayer");

      expect(await dnft.getTokenAttribute(1, "title")).to.equal("Dragon Slayer");
    });

    it("Should only allow authorized oracle to set attributes", async function () {
      await expect(
        dnft.connect(user1).setTokenAttribute(1, "title", "Hacker")
      ).to.be.revertedWith("AegisDNFT: caller is not an authorized oracle");
    });

    it("Should emit event when attribute updated", async function () {
      await expect(
        dnft.connect(oracle).setTokenAttribute(1, "power", "9000")
      )
        .to.emit(dnft, "AttributeUpdated")
        .withArgs(1, "power", "9000");
    });
  });

  describe("Oracle Authorization", function () {
    it("Should authorize oracle", async function () {
      await dnft.authorizeOracle(oracle.address);

      expect(await dnft.isAuthorizedOracle(oracle.address)).to.be.true;
    });

    it("Should revoke oracle authorization", async function () {
      await dnft.authorizeOracle(oracle.address);
      await dnft.revokeOracle(oracle.address);

      expect(await dnft.isAuthorizedOracle(oracle.address)).to.be.false;
    });

    it("Should only allow owner to authorize oracle", async function () {
      await expect(
        dnft.connect(user1).authorizeOracle(oracle.address)
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });

    it("Should emit event when oracle authorized", async function () {
      await expect(dnft.authorizeOracle(oracle.address))
        .to.emit(dnft, "OracleAuthorized")
        .withArgs(oracle.address);
    });
  });

  describe("Token URI Updates", function () {
    beforeEach(async function () {
      await dnft.safeMint(user1.address, "ipfs://original");
      await dnft.authorizeOracle(oracle.address);
    });

    it("Should update token URI by oracle", async function () {
      const newURI = "ipfs://updated";

      await dnft.connect(oracle).updateTokenURI(1, newURI);

      expect(await dnft.tokenURI(1)).to.equal(newURI);
    });

    it("Should only allow oracle to update token URI", async function () {
      await expect(
        dnft.connect(user1).updateTokenURI(1, "ipfs://hack")
      ).to.be.revertedWith("AegisDNFT: caller is not an authorized oracle");
    });
  });

  describe("Upgradeability", function () {
    it("Should be upgradeable by owner", async function () {
      const AegisDNFTV2 = await ethers.getContractFactory("AegisDNFT");

      const upgraded = await upgrades.upgradeProxy(dnft.address, AegisDNFTV2);

      expect(await upgraded.name()).to.equal("Aegis Dynamic NFT");
    });

    it("Should preserve state after upgrade", async function () {
      await dnft.safeMint(user1.address, "ipfs://test");
      await dnft.addExperience(1, 50);

      const AegisDNFTV2 = await ethers.getContractFactory("AegisDNFT");
      const upgraded = (await upgrades.upgradeProxy(
        dnft.address,
        AegisDNFTV2
      )) as AegisDNFT;

      expect(await upgraded.balanceOf(user1.address)).to.equal(1);
      expect(await upgraded.getExperience(1)).to.equal(50);
    });
  });

  describe("Edge Cases", function () {
    it("Should revert when querying non-existent token", async function () {
      await expect(dnft.ownerOf(999)).to.be.revertedWith(
        "ERC721: invalid token ID"
      );
    });

    it("Should handle multiple evolutions", async function () {
      await dnft.safeMint(user1.address, "ipfs://test");

      // Level 1 -> 2 (needs 100 XP)
      await dnft.addExperience(1, 100);
      expect(await dnft.getEvolutionLevel(1)).to.equal(2);

      // Level 2 -> 3 (needs 200 XP total)
      await dnft.addExperience(1, 100);
      expect(await dnft.getEvolutionLevel(1)).to.equal(3);
    });

    it("Should handle large experience values", async function () {
      await dnft.safeMint(user1.address, "ipfs://test");

      const largeXP = ethers.utils.parseEther("1000000");
      await dnft.addExperience(1, largeXP);

      expect(await dnft.getExperience(1)).to.equal(largeXP);
    });
  });
});
