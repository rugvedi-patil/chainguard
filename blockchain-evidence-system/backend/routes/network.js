const express = require('express');
const { ethers } = require('ethers');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

router.get('/status', authenticate, async (req, res) => {
  try {
    const provider = new ethers.JsonRpcProvider(
      process.env.BLOCKCHAIN_RPC
    );

    const network = await provider.getNetwork();
    const blockNumber = await provider.getBlockNumber();
    const code = await provider.getCode(
      process.env.CONTRACT_ADDRESS
    );

    res.json({
      online: code !== '0x',
      network: Number(network.chainId) === 11155111
        ? 'Ethereum Sepolia' : network.name,
      chainId: Number(network.chainId),
      blockNumber,
      contractAddress: process.env.CONTRACT_ADDRESS
    });
  } catch {
    res.status(503).json({ online: false });
  }
});

module.exports = router;
