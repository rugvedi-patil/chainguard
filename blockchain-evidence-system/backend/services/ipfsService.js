const axios = require("axios");
const FormData = require("form-data");

const PINATA_BASE_URL = "https://api.pinata.cloud";

async function uploadFileToIPFS(fileBuffer, fileName) {

  const form = new FormData();

  form.append("file", fileBuffer, {
    filename: fileName
  });

  const response = await axios.post(
    `${PINATA_BASE_URL}/pinning/pinFileToIPFS`,
    form,
    {
      maxBodyLength: Infinity,
      headers: {
        ...form.getHeaders(),
        Authorization: `Bearer ${process.env.PINATA_JWT}`,
      },
    }
  );

  const cid = response.data.IpfsHash;

  return {
    cid,
    ipfsUrl: `https://gateway.pinata.cloud/ipfs/${cid}`,
  };
}

module.exports = { uploadFileToIPFS };
