# ChainGuard — Digital Forensics & Evidence Management

## Latest release: V2.0 Beta

The security-hardened V2 release is available on the [V2 branch](https://github.com/rugvedi-patil/chainguard/tree/redesign/chainguard-v2). This default branch preserves the sanitized V1 academic baseline.

- [Interactive beta](https://chainguard-ashen.vercel.app)
- [Release notes and downloads](https://github.com/rugvedi-patil/chainguard/releases/tag/v2.0.0-beta)
- [Security assessment PDF](https://github.com/rugvedi-patil/chainguard/releases/download/v2.0.0-beta/ChainGuard-V2-Expanded-Security-Assessment.pdf)
- [Source ZIP](https://github.com/rugvedi-patil/chainguard/releases/download/v2.0.0-beta/ChainGuard-V2-Beta.zip)

V2 introduces AES-256-GCM encrypted evidence storage, retrieved-byte integrity verification, case-level authorization, wallet challenges, isolated demonstration workspaces and forensic and compliance workflows.

Both versions are experimental. Use fictional evidence only. Production isolation, resource limits and remaining security findings require further validation.

## V1 academic baseline

See the [preliminary V1 security assessment](docs/SECURITY-ASSESSMENT-V1.md). The original implementation is preserved for comparison, not recommended for deployment.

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


## Academic attribution

Original team project: Rugvedi Patil, Shruti Rotti and Anju Sharma, guided by Dr. Vaishali Ramtekkar. V2 is a subsequent independent modernization.
