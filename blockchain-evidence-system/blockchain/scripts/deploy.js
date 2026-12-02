const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 Deploying EvidenceStorage contract...");

  const [deployer] = await hre.ethers.getSigners();
  console.log(`📝 Deployer address: ${deployer.address}`);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`💰 Deployer balance: ${hre.ethers.formatEther(balance)} ETH`);

  const EvidenceStorage = await hre.ethers.getContractFactory("EvidenceStorage");
  const contract = await EvidenceStorage.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log(`✅ EvidenceStorage deployed to: ${address}`);

  // Save deployment info
  const deploymentInfo = {
    contractAddress: address,
    deployer: deployer.address,
    network: hre.network.name,
    chainId: (await hre.ethers.provider.getNetwork()).chainId.toString(),
    deployedAt: new Date().toISOString(),
    abi: JSON.parse(fs.readFileSync(
      path.join(__dirname, '../artifacts/contracts/EvidenceStorage.sol/EvidenceStorage.json'),
      'utf8'
    )).abi
  };

  fs.writeFileSync(
    path.join(__dirname, '../deployment.json'),
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("\n📋 Deployment Info saved to blockchain/deployment.json");
  console.log("\n⚡ Add this to your .env files:");
  console.log(`CONTRACT_ADDRESS=${address}`);
  console.log(`VITE_CONTRACT_ADDRESS=${address}`);
  console.log(`\n🔑 Backend private key (Hardhat default account 0):`);
  console.log(`\n🦊 Import into MetaMask (account 1):`);

  // Verify deployment
  const storedOwner = await contract.owner();
  console.log(`\n✅ Contract owner verified: ${storedOwner}`);
  console.log("🎉 Deployment complete!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
