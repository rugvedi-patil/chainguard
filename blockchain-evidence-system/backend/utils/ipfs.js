const axios = require('axios');
const FormData = require('form-data');

const PINATA_BASE_URL = 'https://api.pinata.cloud';

const getPinataHeaders = () => ({
  pinata_api_key: process.env.PINATA_API_KEY,
  pinata_secret_api_key: process.env.PINATA_SECRET_KEY
});

/**
 * Upload a file buffer to IPFS via Pinata
 */
const uploadToIPFS = async (fileBuffer, fileName, metadata = {}) => {
  try {
    const formData = new FormData();
    formData.append('file', fileBuffer, {
      filename: fileName,
      contentType: metadata.mimetype || 'application/octet-stream'
    });

    const pinataMetadata = JSON.stringify({
      name: fileName,
      keyvalues: {
        system: 'EvidenceManagement',
        ...metadata
      }
    });
    formData.append('pinataMetadata', pinataMetadata);

    const pinataOptions = JSON.stringify({ cidVersion: 1 });
    formData.append('pinataOptions', pinataOptions);

    const response = await axios.post(
      `${PINATA_BASE_URL}/pinning/pinFileToIPFS`,
      formData,
      {
        maxBodyLength: Infinity,
        headers: {
          ...formData.getHeaders(),
          ...getPinataHeaders()
        }
      }
    );

    return {
      success: true,
      cid: response.data.IpfsHash,
      url: `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`,
      size: response.data.PinSize,
      timestamp: response.data.Timestamp
    };
  } catch (err) {
    console.error('IPFS upload error:', err.response?.data || err.message);
    throw new Error(`IPFS upload failed: ${err.response?.data?.error || err.message}`);
  }
};

/**
 * Test Pinata authentication
 */
const testPinataAuth = async () => {
  try {
    const response = await axios.get(
      `${PINATA_BASE_URL}/data/testAuthentication`,
      { headers: getPinataHeaders() }
    );
    return response.data;
  } catch (err) {
    throw new Error('Pinata authentication failed');
  }
};

/**
 * Get list of pinned files
 */
const getPinnedFiles = async () => {
  try {
    const response = await axios.get(
      `${PINATA_BASE_URL}/data/pinList?status=pinned&pageLimit=50`,
      { headers: getPinataHeaders() }
    );
    return response.data;
  } catch (err) {
    throw new Error('Failed to fetch pinned files');
  }
};

module.exports = { uploadToIPFS, testPinataAuth, getPinnedFiles };
