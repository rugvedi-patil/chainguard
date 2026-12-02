// Lazy ethers loader so backend can start even if ethers isn't installed

const CONTRACT_ABI = [
  {
    inputs: [
      { internalType: "string", name: "evidenceId", type: "string" },
      { internalType: "string", name: "fileHash", type: "string" },
      { internalType: "string", name: "ipfsCID", type: "string" },
      { internalType: "string", name: "caseId", type: "string" }
    ],
    name: "storeEvidenceHash",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ internalType: "string", name: "evidenceId", type: "string" }],
    name: "getEvidenceHash",
    outputs: [
      { internalType: "string", name: "fileHash", type: "string" },
      { internalType: "string", name: "ipfsCID", type: "string" },
      { internalType: "string", name: "caseId", type: "string" },
      { internalType: "address", name: "uploader", type: "address" },
      { internalType: "uint256", name: "timestamp", type: "uint256" },
      { internalType: "bool", name: "exists", type: "bool" }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "string", name: "evidenceId", type: "string" },
      { indexed: false, internalType: "string", name: "fileHash", type: "string" },
      { indexed: false, internalType: "string", name: "ipfsCID", type: "string" },
      { indexed: true, internalType: "address", name: "uploader", type: "address" },
      { indexed: false, internalType: "uint256", name: "timestamp", type: "uint256" }
    ],
    name: "EvidenceStored",
    type: "event"
  }
];

let provider = null;
let signer = null;
let contract = null;

function getEthers() {
  try {
    return require("ethers").ethers;
  } catch {
    return null;
  }
}

/* =========================
   INITIALIZE BLOCKCHAIN
========================= */

const initBlockchain = async () => {
  try {
    const ethers = getEthers();

    if (!ethers) {
      console.warn("⚠️ ethers not installed — blockchain disabled");
      return false;
    }

    const rpcUrl = process.env.BLOCKCHAIN_RPC || "http://127.0.0.1:8545";
    provider = new ethers.JsonRpcProvider(rpcUrl);

    const PRIVATE_KEY =
      process.env.BACKEND_PRIVATE_KEY;

    signer = new ethers.Wallet(PRIVATE_KEY, provider);

    const contractAddress = process.env.CONTRACT_ADDRESS;

    if (!contractAddress) {
      console.warn("⚠️ CONTRACT_ADDRESS missing in .env");
      return false;
    }

    contract = new ethers.Contract(contractAddress, CONTRACT_ABI, signer);

    const network = await provider.getNetwork();

    console.log(
      `✅ Blockchain connected | ChainID: ${network.chainId} | Contract: ${contractAddress}`
    );

    return true;
  } catch (err) {
    console.warn("⚠️ Blockchain init failed:", err.message);
    return false;
  }
};

/* =========================
   STORE EVIDENCE
========================= */

const storeEvidenceOnChain = async (evidenceId, fileHash, ipfsCID, caseId) => {
  if (!contract) {
    console.warn("Blockchain not available — skipping on-chain storage");
    return null;
  }

  try {
    const tx = await contract.storeEvidenceHash(
      evidenceId,
      fileHash,
      ipfsCID,
      caseId
    );

    console.log("⛓ Transaction sent:", tx.hash);

    const receipt = await tx.wait();

    console.log("✅ Transaction confirmed:", receipt.hash);

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString(),
      timestamp: Math.floor(Date.now() / 1000)
    };
  } catch (err) {
    console.error("Blockchain store error:", err.message);
    return null;
  }
};

/* =========================
   READ EVIDENCE
========================= */

const getEvidenceFromChain = async (evidenceId) => {
  if (!contract) return null;

  try {
    const result = await contract.getEvidenceHash(evidenceId);

    return {
      fileHash: result[0],
      ipfsCID: result[1],
      caseId: result[2],
      uploader: result[3],
      timestamp: Number(result[4]),
      exists: result[5]
    };
  } catch (err) {
    console.error("Blockchain read error:", err.message);
    return null;
  }
};

/* =========================
   GET EVENTS
========================= */

const getRecentEvents = async (fromBlock = 0) => {
  if (!contract) return [];

  try {
    const events = await contract.queryFilter(
      "EvidenceStored",
      fromBlock,
      "latest"
    );

    return events.map((e) => ({
      evidenceId: e.args.evidenceId,
      fileHash: e.args.fileHash,
      ipfsCID: e.args.ipfsCID,
      uploader: e.args.uploader,
      timestamp: Number(e.args.timestamp),
      txHash: e.transactionHash,
      blockNumber: e.blockNumber
    }));
  } catch (err) {
    console.error("Event fetch error:", err.message);
    return [];
  }
};

module.exports = {
  initBlockchain,
  storeEvidenceOnChain,
  getEvidenceFromChain,
  getRecentEvents
};
