
> **Version 1.0 — Academic Baseline**
>
> This is a sanitized release of the original academic
> implementation. It is not production-ready.
> Use synthetic evidence only.
>
> [Preliminary Security Assessment](docs/SECURITY-ASSESSMENT-V1.md)
>
> Version 2 will introduce security hardening, improved
> forensic verification and a comprehensive remediation report.


# ChainGuard: Blockchain-Based Digital Evidence Management System

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-18.2-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white)
![Ethereum](https://img.shields.io/badge/Ethereum-Blockchain-3C3C3D?logo=ethereum&logoColor=white)
![IPFS](https://img.shields.io/badge/IPFS-Decentralized_Storage-65C2CB?logo=ipfs&logoColor=white)

## About The Project

Traditional digital evidence management systems rely on centralized databases, making them vulnerable to tampering, unauthorized access, and poor transparency. Maintaining a secure and verifiable **Chain of Custody** is critical for digital evidence to remain legally admissible.

**ChainGuard** is a secure, decentralized digital evidence management platform built for law enforcement, forensic teams, and legal authorities. It combines **Ethereum Blockchain** for immutable hash verification, **IPFS** for decentralized evidence storage, and **MongoDB** for metadata and audit logs to create a tamper-proof and transparent evidence handling system.

---

## Key Features

- **Decentralized File Storage**
  Evidence files are securely stored on IPFS using Pinata, generating a unique CID for each uploaded file.

- **Immutable Blockchain Verification**
  Every uploaded file is hashed using SHA-256 and recorded on the Ethereum blockchain through a smart contract, ensuring tamper-proof verification.

- **Dual Authentication System**
  Supports secure login using both JWT-based Email/Password authentication and MetaMask wallet signature verification.

- **Role-Based Access Control (RBAC)**
  Strict permission-based access for:
  - **Admin**
  - **Police**
  - **Forensic Expert**
  - **Auditor**

- **Automated Chain of Custody**
  Every evidence action is logged with timestamp, user role, action type, and traceable audit records.

- **Tamper Detection Engine**
  Automatically compares live evidence hashes with blockchain-stored hashes and flags modified files as `TAMPERED`.

---

## Technology Stack

### Frontend
- React.js (Vite)
- Tailwind CSS
- React Router DOM
- Axios
- Ethers.js
- Lucide React

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- Bcrypt.js
- Multer
- Pinata API

### Blockchain
- Solidity
- Hardhat / Ganache
- Ethereum
- Smart Contracts

---

## System Roles

| Role | Responsibilities |
|------|------------------|
| **Admin** | Approves users, manages roles, monitors evidence workflow |
| **Police** | Creates cases, uploads digital evidence |
| **Forensic Expert** | Verifies evidence integrity, flags tampered files |
| **Auditor** | Read-only access to audit logs and blockchain records |

---

## System Workflow

1. A **Police Officer** uploads digital evidence.
2. The system generates a **SHA-256 hash** of the file.
3. The evidence file is uploaded to **IPFS**.
4. The generated **CID + hash** are stored on the **Ethereum blockchain**.
5. Metadata and audit logs are stored in **MongoDB**.
6. A **Forensic Expert** retrieves and verifies the evidence.
7. If hashes match → `VERIFIED`
   If hashes mismatch → `TAMPERED`
8. An **Auditor** can review the full chain of custody.

---

## Getting Started

### Prerequisites

Make sure the following are installed:

- [Node.js](https://nodejs.org/) (v16+)
- [MongoDB](https://www.mongodb.com/)
- [MetaMask](https://metamask.io/)
- [Pinata Account](https://www.pinata.cloud/)

---

## Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/blockchain-evidence-system.git
cd blockchain-evidence-system
````

---

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside `backend/`:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
PINATA_API_KEY=your_pinata_api_key
PINATA_SECRET_API_KEY=your_pinata_secret_key
BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545
SMART_CONTRACT_ADDRESS=your_contract_address
PRIVATE_KEY=your_wallet_private_key
```

Start backend server:

```bash
npm run dev
```

---

### 3. Frontend Setup

```bash
cd ../frontend
npm install
npm run dev
```

Frontend runs on:

```bash
http://localhost:5173
```

---

### 4. Smart Contract Setup

Go to blockchain folder:

```bash
cd blockchain
npm install
```

Start local blockchain:

```bash
npx hardhat node
```

Deploy contract in a new terminal:

```bash
npx hardhat run scripts/deploy.js --network localhost
```

Copy deployed contract address and update:

* `backend/.env`
* `frontend/.env`

---

## Security Practices

* SHA-256 file hashing
* Blockchain-based integrity validation
* Role-based access control
* JWT authentication
* MetaMask signature authentication
* Bcrypt password hashing
* Secure audit logging
* Tamper detection system
* Admin approval for account activation

---

## Project Structure

```text
blockchain-evidence-system/
│
├── backend/        # Express API + MongoDB
├── frontend/       # React + Vite Client
├── blockchain/     # Solidity Smart Contracts
└── README.md
```

---

## License

Distributed under the MIT License. See `LICENSE` for more information.

---

## Contributing

Contributions are welcome.

1. Fork the repository
2. Create your feature branch

   ```bash
   git checkout -b feature/new-feature
   ```
3. Commit your changes

   ```bash
   git commit -m "Add new feature"
   ```
4. Push to your branch

   ```bash
   git push origin feature/new-feature
   ```
5. Open a Pull Request

---

## Future Enhancements

* AI-based evidence classification
* Multi-chain support
* Real-time case collaboration
* Advanced forensic analytics dashboard
* Court-ready evidence export reports

---

## Developed For

A secure and transparent digital forensic evidence management system for modern cybercrime investigation and legal compliance.
