const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("EvidenceStorage", function () {
  let contract;
  let owner;
  let addr1;

  beforeEach(async function () {
    [owner, addr1] = await ethers.getSigners();
    const EvidenceStorage = await ethers.getContractFactory("EvidenceStorage");
    contract = await EvidenceStorage.deploy();
    await contract.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await contract.owner()).to.equal(owner.address);
    });

    it("Should authorize owner as uploader", async function () {
      expect(await contract.authorizedUploaders(owner.address)).to.be.true;
    });

    it("Evidence count should be zero", async function () {
      expect(await contract.evidenceCount()).to.equal(0);
    });
  });

  describe("Store Evidence", function () {
    const evidenceId = "EVD-test-123";
    const fileHash = "abc123def456hash";
    const ipfsCID = "QmTestCID123";
    const caseId = "case-001";

    it("Should store evidence and emit event", async function () {
      await expect(contract.storeEvidenceHash(evidenceId, fileHash, ipfsCID, caseId))
        .to.emit(contract, "EvidenceStored")
        .withArgs(evidenceId, fileHash, ipfsCID, owner.address, expect.anything);

      expect(await contract.evidenceCount()).to.equal(1);
    });

    it("Should not allow duplicate evidence IDs", async function () {
      await contract.storeEvidenceHash(evidenceId, fileHash, ipfsCID, caseId);
      await expect(
        contract.storeEvidenceHash(evidenceId, "differentHash", ipfsCID, caseId)
      ).to.be.revertedWith("Evidence ID already exists");
    });

    it("Should reject empty evidence ID", async function () {
      await expect(
        contract.storeEvidenceHash("", fileHash, ipfsCID, caseId)
      ).to.be.revertedWith("Evidence ID cannot be empty");
    });

    it("Should reject unauthorized uploaders", async function () {
      await expect(
        contract.connect(addr1).storeEvidenceHash(evidenceId, fileHash, ipfsCID, caseId)
      ).to.be.revertedWith("Not authorized to store evidence");
    });
  });

  describe("Get Evidence", function () {
    it("Should retrieve stored evidence correctly", async function () {
      const evidenceId = "EVD-get-test";
      const fileHash = "testhash123";
      const ipfsCID = "QmGetTest";
      const caseId = "case-002";

      await contract.storeEvidenceHash(evidenceId, fileHash, ipfsCID, caseId);
      const result = await contract.getEvidenceHash(evidenceId);

      expect(result[0]).to.equal(fileHash);
      expect(result[1]).to.equal(ipfsCID);
      expect(result[2]).to.equal(caseId);
      expect(result[3]).to.equal(owner.address);
      expect(result[5]).to.be.true; // exists
    });

    it("Should return exists=false for unknown evidenceId", async function () {
      const result = await contract.getEvidenceHash("non-existent");
      expect(result[5]).to.be.false;
    });
  });

  describe("Authorization", function () {
    it("Should allow owner to authorize new uploaders", async function () {
      await contract.setUploaderAuthorization(addr1.address, true);
      expect(await contract.authorizedUploaders(addr1.address)).to.be.true;
    });

    it("Should allow authorized uploader to store evidence", async function () {
      await contract.setUploaderAuthorization(addr1.address, true);
      await expect(
        contract.connect(addr1).storeEvidenceHash("EVD-auth-test", "hash", "cid", "case")
      ).to.not.be.reverted;
    });
  });
});
