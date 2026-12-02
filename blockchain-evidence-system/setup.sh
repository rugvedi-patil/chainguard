#!/bin/bash

echo "🔐 ChainGuard — Blockchain Evidence Management System"
echo "======================================================"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is required but not installed."
    echo "   Install from: https://nodejs.org (v18+)"
    exit 1
fi

NODE_VERSION=$(node -v)
echo "✅ Node.js $NODE_VERSION found"

# Check MongoDB
if ! command -v mongod &> /dev/null; then
    echo "⚠️  MongoDB not found. Make sure it's running on port 27017"
fi

echo ""
echo "📦 Installing dependencies..."
echo ""

# Backend
echo "→ Installing backend dependencies..."
cd backend && npm install --silent && cd ..

# Frontend
echo "→ Installing frontend dependencies..."
cd frontend && npm install --silent && cd ..

# Blockchain
echo "→ Installing blockchain dependencies..."
cd blockchain && npm install --silent && cd ..

echo ""
echo "✅ All dependencies installed!"
echo ""
echo "📋 NEXT STEPS:"
echo ""
echo "1. Copy and configure env files:"
echo "   cp backend/.env.example backend/.env"
echo "   cp frontend/.env.example frontend/.env"
echo "   → Add your PINATA_API_KEY and PINATA_SECRET_KEY"
echo ""
echo "2. Start the local blockchain (Terminal 1):"
echo "   cd blockchain && npx hardhat node"
echo ""
echo "3. Deploy smart contract (Terminal 2):"
echo "   cd blockchain && npx hardhat run scripts/deploy.js --network localhost"
echo "   → Copy the CONTRACT_ADDRESS into backend/.env and frontend/.env"
echo ""
echo "4. Start backend API (Terminal 3):"
echo "   cd backend && npm run dev"
echo ""
echo "5. Start frontend (Terminal 4):"
echo "   cd frontend && npm run dev"
echo ""
echo "6. Open: http://localhost:5173"
echo ""
echo "7. Configure MetaMask:"
echo "   Network: Hardhat Local | RPC: http://127.0.0.1:8545 | Chain ID: 31337"
echo ""
echo "🎉 ChainGuard is ready!"
