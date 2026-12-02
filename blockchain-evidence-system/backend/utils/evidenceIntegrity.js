const crypto = require('crypto');
const axios = require('axios');
const { decryptEvidence } = require('./encryption');

async function retrieveEvidence(evidence) {
  if (evidence.encryptionVersion !== 'CGV2') {
    throw new Error('Legacy evidence requires migration');
  }

  const cid = evidence.ipfsCID;

  if (!/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{30,120})$/.test(cid)) {
    throw new Error('Invalid content identifier');
  }

  const response = await axios.get(
    `https://gateway.pinata.cloud/ipfs/${cid}`,
    {
      responseType: 'arraybuffer',
      timeout: 15000,
      maxContentLength: 10 * 1024 * 1024 + 32,
      maxRedirects: 0
    }
  );

  return decryptEvidence(
    Buffer.from(response.data),
    evidence.evidenceId
  );
}

function calculateHash(buffer) {
  return crypto.createHash('sha256')
    .update(buffer)
    .digest('hex');
}

function compareIntegrity(buffer, evidence, chain) {
  if (!chain || !chain.exists) return 'FAILED';

  const actualHash = calculateHash(buffer);

  return (
    actualHash === evidence.fileHash &&
    actualHash === chain.fileHash &&
    evidence.ipfsCID === chain.ipfsCID &&
    String(evidence.caseId) === String(chain.caseId)
  ) ? 'VERIFIED' : 'TAMPERED';
}

module.exports = {
  retrieveEvidence,
  calculateHash,
  compareIntegrity
};
