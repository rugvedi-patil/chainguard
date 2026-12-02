require("dotenv").config();

const PINATA_BASE_URL = "https://api.pinata.cloud";

function getPinataHeaders() {
  const apiKey = process.env.PINATA_API_KEY;
  const secretKey = process.env.PINATA_SECRET_KEY;

  if (!apiKey || !secretKey) {
    throw new Error("Pinata API keys are missing in .env");
  }

  return {
    pinata_api_key: String(apiKey),
    pinata_secret_api_key: String(secretKey),
  };
}

module.exports = {
  PINATA_BASE_URL,
  getPinataHeaders,
};
