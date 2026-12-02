const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log(" Deploying EvidenceStorage contract...");

  const network = await hre.ethers.provider.getNetwork();

  if (network.chainId !== 11155111n) {
    throw new Error("Deployment restricted to Ethereum Sepolia");
  }

  const [deployer] = await hre.ethers.getSigners();
  console.log(` Deployer address: ${deployer.address}`);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(` Deployer balance: ${hre.ethers.formatEther(balance)} ETH`);

  const EvidenceStorage = await hre.ethers.getContractFactory("EvidenceStorage");
  const transaction = await EvidenceStorage.getDeployTransaction();
  const gas = await deployer.estimateGas(transaction);
  const fees = await hre.ethers.provider.getFeeData();
  const gasPrice = fees.maxFeePerGas || fees.gasPrice;

  if (!gasPrice) throw new Error("Unable to estimate fees");

  const estimatedCost = gas * gasPrice;

  console.log("Estimated deployment cost:",
    hre.ethers.formatEther(estimatedCost), "ETH");

  if (balance < estimatedCost * 12n / 10n) {
    throw new Error("Insufficient testnet ETH");
  }

  const contract = await EvidenceStorage.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log(` EvidenceStorage deployed to: ${address}`);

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

  console.log("\n Deployment Info saved to blockchain/deployment.json");
  console.log("\n Add this to your .env files:");
  console.log(`CONTRACT_ADDRESS=${address}`);
  console.log(`VITE_CONTRACT_ADDRESS=${address}`);

  // Verify deployment
  const storedOwner = await contract.owner();
  console.log(`\n Contract owner verified: ${storedOwner}`);
  console.log(" Deployment complete!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(" Deployment failed:", error);
    process.exit(1);
  });
