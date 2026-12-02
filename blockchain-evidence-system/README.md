# 🔐 Blockchain-Based Evidence Management System

A production-grade forensic evidence management platform using Blockchain, IPFS, and cryptographic hashing.

---

## 📁 Project Structure

```
blockchain-evidence-system/
├── backend/               # Node.js + Express API
├── frontend/              # React + Vite + TailwindCSS
├── blockchain/            # Solidity + Hardhat
└── README.md
```

---

## ⚙️ Prerequisites

- Node.js >= 18.x
- MongoDB (local or Atlas)
- MetaMask browser extension
- Pinata account (IPFS)

---

## 🚀 Setup Instructions

### 1. Clone & Install

```bash
# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install

# Install blockchain dependencies
cd ../blockchain && npm install
```

### 2. Configure Environment Variables

**Backend** — create `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/evidence_db
JWT_SECRET=your_super_secret_jwt_key_here
PINATA_API_KEY=your_pinata_api_key
PINATA_SECRET_KEY=your_pinata_secret_key
CONTRACT_ADDRESS=0x...  # filled after deployment
BLOCKCHAIN_RPC=http://127.0.0.1:8545
```

**Frontend** — create `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_CONTRACT_ADDRESS=0x...  # filled after deployment
VITE_BLOCKCHAIN_RPC=http://127.0.0.1:8545
```

### 3. Start Local Blockchain

```bash
cd blockchain
npx hardhat node
```

This starts a local Hardhat network at `http://127.0.0.1:8545` with test accounts pre-funded.

### 4. Deploy Smart Contract

In a new terminal:
```bash
cd blockchain
npx hardhat run scripts/deploy.js --network localhost
```

Copy the deployed contract address into both `.env` files.

### 5. Configure MetaMask

1. Open MetaMask → Add Network
2. Network Name: `Hardhat Local`
3. RPC URL: `http://127.0.0.1:8545`
4. Chain ID: `31337`
5. Currency Symbol: `ETH`
6. Import one of the Hardhat test accounts using private key shown in terminal

### 6. Start Backend

```bash
cd backend
npm run dev
```

### 7. Start Frontend

```bash
cd frontend
npm run dev
```

Open: [http://localhost:5173](http://localhost:5173)

---

## 👤 Default Admin Account

```
Email: admin@evidence.gov
Password: [configured administrator password]
Role: ADMIN
```

---

## 🔑 RBAC Roles

| Role     | Permissions |
|----------|-------------|
| ADMIN    | Create users, assign roles, verify evidence, view all logs |
| POLICE   | Create cases, upload evidence, view own cases |
| FORENSIC | Verify evidence, run integrity checks |
| AUDITOR  | View chain of custody, view blockchain logs |

---

## 📋 API Endpoints

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/wallet-login`

### Cases
- `GET /api/cases`
- `POST /api/cases`
- `GET /api/cases/:id`

### Evidence
- `POST /api/evidence/upload`
- `GET /api/evidence/:caseId`
- `POST /api/evidence/verify/:id`

### Admin
- `GET /api/admin/users`
- `POST /api/admin/users`
- `PUT /api/admin/users/:id/role`

### Audit
- `GET /api/audit/logs`
- `GET /api/audit/blockchain`
