# Blockchain-Based Digital Evidence Management System

## ABSTRACT
With the rapid advancement of digital technologies and the increasing number of cybercrimes, the management and protection of digital evidence have become critical challenges for law enforcement and forensic agencies. Traditional evidence management systems rely heavily on centralized databases, which are vulnerable to data tampering, unauthorized access, single points of failure, and lack of transparency. Ensuring integrity, traceability, and legal admissibility of digital evidence requires a secure, decentralized, and reliable solution.

This project presents a **Blockchain-Based Digital Evidence Management System** that leverages blockchain technology and decentralized storage mechanisms to provide a secure and tamper-proof framework for handling digital evidence. The system integrates IPFS (InterPlanetary File System) for decentralized file storage, where evidence files are stored using content-addressed mechanisms that generate unique Content Identifiers (CIDs). The cryptographic hash of each file is recorded on a blockchain network through smart contracts, ensuring immutability and enabling verification of file integrity at any stage of the investigation process.

MongoDB is utilized to store metadata, evidence status information, and user records, enabling efficient data retrieval and management. The system implements Role-Based Access Control (RBAC) and JWT-based authentication to ensure that only authorized users—such as police officers, administrators, investigators, and analysts—can access specific functionalities. Additionally, a comprehensive Chain of Custody module maintains a chronological log of all actions performed on the evidence, ensuring transparency, accountability, and compliance with legal standards.

The hybrid architecture combines centralized database efficiency with decentralized security advantages, providing scalability, integrity verification and enhanced trust in evidence handling. The developed system demonstrates improved resistance against tampering, better traceability and higher operational transparency compared to traditional approaches. This solution is suitable for modern forensic laboratories, cybercrime investigation units and judicial evidence management systems, contributing significantly to secure digital evidence lifecycle management.

***

## TABLE OF CONTENTS

| Sr.No | Contents | Pg.No |
| :---: | :--- | :---: |
| 1 | Introduction | 1 |
| 2 | Literature Survey | 2-4 |
| 3 | Project Scope | 5-7 |
| 4 | Methodology | 8-10 |
| 5 | Project Design & Process Workflow | 11-13 |
| 6 | Results & Applications | 14-17 |
| 7 | Conclusions & Future Scope | 18 |
| 8 | Reference & Bibliography | 19 |

***

## 1. Introduction

In modern law enforcement and forensic investigations, the proper handling of evidence is critical to ensuring justice, transparency, and accountability. Traditional evidence management methods, which often rely on manual documentation and physical storage systems, are prone to human error, data tampering, misplacement, and lack of real-time tracking. With the increasing complexity of criminal investigations and the growing volume of digital evidence, there is a strong need for a secure and automated system to manage evidence efficiently.

The Evidence Management System (ChainGuard) is a secure, role-based digital platform designed to streamline the process of collecting, storing, tracking, verifying, and archiving forensic evidence. The system ensures that every action performed on a piece of evidence is recorded and traceable, thereby maintaining a proper chain of custody. By integrating modern technologies such as React, Node.js, MongoDB, IPFS via Pinata, and Ethereum blockchain through Hardhat smart contracts, the system enhances data security, transparency, and integrity.

The platform supports four user roles: Admin, Police, Forensic, and Auditor, each with clearly defined responsibilities and access permissions. New users self-register and are activated only after admin approval, ensuring controlled access from the start. Users may authenticate via email and password or via MetaMask wallet signature verification, with both methods issuing a JWT token for secure session management. This structured workflow ensures that evidence moves systematically through different stages, from initial upload to final archival. Role-based dashboards provide each user with only the actions and data relevant to their role, improving operational clarity and security.

Overall, the Evidence Management System provides a reliable, secure, and user-friendly solution for managing forensic evidence. It demonstrates how modern web technologies, decentralized storage, and blockchain immutability can be combined to create a transparent and accountable digital evidence workflow suitable for academic demonstration and practical law enforcement implementation.

***

## 2. Literature Survey

A comprehensive review of existing academic research and industry-based implementations was conducted to understand current advancements in digital evidence management systems, identify security limitations, and determine the research gap that the proposed Evidence Management System aims to address. This survey focuses on the major technological pillars of the system: blockchain-based integrity, IPFS-based decentralized storage, chain of custody management, and role-based secure access control.

### 2.1 Review of Existing Works

1. **Nakamoto (2008), “Bitcoin: A Peer-to-Peer Electronic Cash System”**
   Although originally designed for cryptocurrency, this foundational paper introduced blockchain technology as a decentralized and immutable ledger system. The study demonstrated how cryptographic hashing and distributed consensus prevent data tampering. Later research adapted this concept for forensic logging systems.
   *Limitation:* The model was not designed specifically for evidence management and does not address large file storage or role-based access control. Blockchain alone cannot efficiently store heavy digital evidence like images or videos due to high storage costs and scalability constraints.

2. **Benet (2014), “IPFS – Content Addressed, Versioned, P2P File System”**
   This research introduced IPFS (InterPlanetary File System), a decentralized storage mechanism where files are stored using cryptographic content identifiers (CIDs). The study showed that IPFS enhances file integrity, availability, and resistance to centralized server failures.
   *Limitation:* IPFS ensures file integrity but does not inherently provide access control, authentication, or legal chain-of-custody tracking. If not combined with additional verification systems, IPFS alone cannot guarantee controlled forensic usage.

3. **Kshetri (2018), “Blockchain’s Roles in Strengthening Cybersecurity and Protecting Privacy” (Telecommunications Policy Journal)**
   This study explored blockchain’s application in cybersecurity and digital forensics. It emphasized that blockchain enhances transparency, traceability, and tamper resistance in digital investigations. The research highlighted its usefulness for logging forensic actions and preserving digital evidence integrity.
   *Limitation:* The paper focused on conceptual advantages without providing a full-stack implementation integrating blockchain with modern web technologies and databases.

4. **Casey (2011), “Digital Evidence and Computer Crime”**
   This work examined the importance of maintaining a proper chain of custody in digital forensics. It stressed that chronological documentation of evidence handling is crucial for legal admissibility. Automated logging systems were recommended to reduce manual documentation errors.
   *Limitation:* The research primarily discussed procedural frameworks rather than implementing automated, blockchain-backed chain-of-custody systems.

5. **Sandhu et al. (1996), “Role-Based Access Control Models” (IEEE Computer)**
   This foundational research introduced Role-Based Access Control (RBAC), where system permissions are assigned based on user roles rather than individuals. RBAC improves accountability and minimizes unauthorized access in secure systems.
   *Limitation:* While RBAC enhances access security, it does not address data integrity, decentralized storage, or immutable logging mechanisms required in forensic systems.

6. **Christidis & Devetsikiotis (2016), “Blockchains and Smart Contracts for the Internet of Things” (IEEE Access)**
   This study explained how smart contracts automate verification and ensure data integrity without human intervention. Smart contracts can validate hashes and enforce workflow rules in decentralized systems.
   *Limitation:* The paper focused on IoT systems and did not specifically implement smart contracts for structured forensic evidence lifecycle management.

### 2.2 Identified Research Gaps and Synthesis

The collective analysis of these studies reveals several consistent gaps in existing digital evidence management approaches:
- Most systems focus either on blockchain integrity or on decentralized storage, but rarely combine both into a unified, secure workflow.
- Existing literature often addresses storage or logging but does not implement a full workflow covering upload, approval, assignment, analysis, and archival.
- While RBAC models exist, many proposed forensic systems do not integrate structured multi-role workflows (Police → Admin → Investigator → Analyst).
- Although the importance of chain of custody is widely acknowledged, few systems automate it with immutable logging mechanisms such as blockchain.

### 2.3 How the Proposed Evidence Management System Addresses These Gaps

The proposed Evidence Management System is designed to bridge the identified gaps through a fully integrated and practical architecture:

- **Integrated Multi-Layered Security:** The system combines IPFS for decentralized file storage and Ethereum blockchain for immutable hash logging via the `EvidenceStorage.sol` smart contract, ensuring both integrity and scalability. SHA-256 hashing is performed on every uploaded file to generate a unique cryptographic fingerprint before storage.
- **Automated Chain of Custody:** Every action performed on evidence — including upload, approval, assignment, verification, and archival — is automatically recorded with timestamps, user details, and role information in the MongoDB `AuditLog` collection, optionally anchored to the blockchain for tamper resistance.
- **Structured Role-Based Workflow:** The system implements four clearly defined roles — Admin, Police, Forensic, and Auditor — ensuring controlled access and accountability at each stage of the evidence lifecycle. New users must register and await admin approval before they can login, preventing unauthorized access from the start.
- **Dual Authentication Mechanism:** The system supports both JWT-based email and password authentication and MetaMask wallet-based cryptographic signature verification. Both methods issue a signed JWT token containing the user's identity and role, which is validated by backend middleware on every API request.

***

## 3. Project Scope

### 3.1 Overview
The scope of the proposed Evidence Management System is to design and implement a secure, transparent, and structured digital platform for managing forensic evidence throughout its complete lifecycle. The system focuses on ensuring integrity, accountability, and controlled access while addressing the limitations of traditional evidence handling methods. The project covers the development of a full-stack web application integrating decentralized storage (IPFS), blockchain-based hash verification, secure authentication mechanisms, and role-based workflow management.

### 3.2 Problem Statement
The growing volume of digital forensic evidence in criminal investigations has created significant challenges in secure storage, tracking, and verification. Traditional evidence handling systems, which rely on manual documentation or centralized digital databases, are vulnerable to tampering, unauthorized access, data loss, and poor traceability. These weaknesses can compromise the chain of custody and affect the legal admissibility of evidence in court. The core problem lies in the lack of a secure, transparent, and structured digital system that ensures evidence integrity, controlled access, and complete lifecycle tracking from upload to archival.

### 3.3 Core Challenges in Existing Systems:
1. **Vulnerability of Centralized Storage:** Most evidence systems store data in centralized databases, making them susceptible to insider manipulation, cyberattacks, or accidental deletion.
2. **Weak Chain of Custody Maintenance:** Manual or poorly automated logging systems fail to maintain tamper-proof chronological records of evidence handling.
3. **Lack of Immutable Verification:** Traditional databases allow modification of records, making it difficult to detect unauthorized alterations in evidence metadata.
4. **Incomplete Workflow Management:** Many systems do not implement a structured multi-role workflow (Police → Admin → Investigator → Analyst), leading to accountability gaps.
5. **Insufficient Access Control Mechanisms:** Systems without proper Role-Based Access Control (RBAC) risk unauthorized viewing, editing, or deletion of sensitive evidence.
6. **Scalability and File Storage Limitations:** Storing large multimedia evidence directly in databases is inefficient and increases storage costs.
7. **Limited Transparency and Auditability:** Existing systems often lack real-time tracking tools such as status indicators, progress monitoring, and action timelines.

### 3.4 Proposed Solution: Evidence Management System
The proposed Evidence Management System is designed to overcome these limitations by developing a secure, decentralized, and workflow-driven digital platform. The system addresses the identified problems through the following approach:
- **Decentralized File Storage:** Uses IPFS via Pinata to securely store evidence files with content-based addressing, generating a unique Content Identifier (CID) for each file.
- **Immutable Hash Logging:** Computes SHA-256 cryptographic hashes of evidence files and stores them on the Ethereum blockchain through the `EvidenceStorage.sol` smart contract, ensuring tamper detection.
- **Automated Chain of Custody:** Records every action performed on evidence with timestamps, user ID, role, and IP address in a dedicated `AuditLog` collection in MongoDB.
- **Role-Based Access Control:** Implements structured access for Admin, Police, Forensic, and Auditor roles, with admin-controlled user approval before any user can access the system.
- **Dual Authentication:** Supports email and password login as well as MetaMask wallet signature verification, both issuing JWT tokens for secure session management.
- **Structured Lifecycle Workflow:** Enables systematic evidence progression through stages — Uploaded, Approved, Assigned, Verified, and Archived — with each transition logged automatically.

By integrating decentralized storage, immutable verification, dual authentication, and secure rolebased workflows, the system ensures transparency, integrity, and accountability in digital evidence management.

### 3.5 Research Objectives
The primary aim of this research is to design, develop, and evaluate a secure, decentralized, and role-based Evidence Management System that ensures integrity, transparency, and accountability in forensic evidence handling. The specific objectives guiding this project are as follows:

- **To Design and Develop a Secure Evidence Management Architecture:** To engineer a robust system architecture integrating a React frontend, Node.js/Express backend, MongoDB database, IPFS storage, and blockchain logging. The objective is to ensure secure upload, tracking, and archival of evidence through a structured workflow.
- **To Implement Decentralized Evidence Storage:** To integrate IPFS for secure and scalable storage of digital evidence files using content-based hashing, ensuring file integrity and reduced dependency on centralized servers.
- **To Implement Immutable Evidence Verification:** To store cryptographic hashes of evidence files on a blockchain network, ensuring tamper detection and transparency in forensic investigations.
- **To Automate Chain of Custody Tracking:** To design an automated logging mechanism that records every action (upload, approval, assignment, analysis, archival) with timestamps and user details, maintaining a legally valid digital chain of custody.
- **To Implement Role-Based Access Control (RBAC):** To enforce strict role-based permissions for Police, Admin, Investigator, and Analyst, ensuring controlled access and accountability at each stage of the evidence lifecycle.
- **To Ensure Secure Authentication and System Protection:** To implement JWT-based authentication along with backend security mechanisms such as input validation, rate limiting, CORS configuration, and CSRF protection to safeguard sensitive forensic data.
- **To Fulfill Core Information Security Principles (CIA Triad):**
  1. *Confidentiality:* Ensuring only authorized roles can access evidence data.
  2. *Integrity:* Maintaining tamper-proof evidence verification through blockchain hash validation.
  3. *Availability:* Providing reliable access through decentralized IPFS storage and scalable backend infrastructure.
- **To Develop a Functional and Deployment-Ready Prototype:** To build a fully functional web-based prototype with role-aware dashboards, visual status tracking (timeline and progress bars), and Docker-based deployment support for practical demonstration and realworld applicability.
- **To Implement Dual Authentication Mechanisms:** To support both email and password authentication and MetaMask wallet-based cryptographic authentication, where the user signs a challenge message using their Ethereum private key and the backend verifies the signature using the `ethers.js` library before issuing a JWT token. This provides flexible and highly secure login options for all user roles without compromising access control.

***

## 4. Methodology

### 4.1 Introduction to Methodology
This chapter describes the systematic approach adopted for designing and implementing the Evidence Management System. The methodology focuses on secure system development, modular implementation, decentralized storage integration, blockchain verification, and structured workflow management to ensure transparency and integrity in evidence handling.

### 4.2 Development Model
The project follows a modular and incremental development approach. The system was divided into independent functional modules, each developed and tested separately before integration. The major development phases include:
1. Requirement Analysis
2. System Design
3. Module Development
4. Integration
5. Testing
6. Deployment Preparation

This structured approach ensures reliability, maintainability, and scalability.

### 4.3 System Architecture Approach
The system follows a Client–Server Architecture integrated with decentralized components.

1. **Frontend Layer**
   - Developed using React and Vite
   - Styled using Tailwind CSS
   - Provides role-based dashboards
   - Displays evidence status using progress bars and timelines

2. **Backend Layer**
   - Developed using Node.js and Express.js
   - Implements REST APIs
   - Handles authentication and authorization
   - Validates user roles through middleware

3. **Database Layer**
   - MongoDB stores: User data, Evidence metadata, Chain of custody log

4. **Decentralized Storage Layer**
   - IPFS stores evidence files
   - Generates unique Content Identifier (CID)

5. **Blockchain Layer**
   - Stores cryptographic hash of evidence
   - Ensures tamper-proof verification

### 4.4 Functional Methodology
The system processes evidence using the following structured method:

- **Step 1: Authentication**
  Users log in using one of two supported methods. In email-based authentication, the user submits their email and password, which are validated against the bcrypt-hashed password stored in MongoDB. In wallet-based authentication, the user connects their MetaMask wallet, signs a cryptographic challenge message using their Ethereum private key, and the backend verifies the signature using the `ethers.js` library. Upon successful verification by either method, a JSON Web Token (JWT) is issued containing the user's ID and role. Role-based middleware validates this token on every subsequent API request.

- **Step 2: Evidence Upload (Police)**
  Police officers upload digital evidence files through the secure upload form. The backend validates the file type and size (maximum 100MB). A SHA-256 cryptographic hash is computed from the file buffer using Node.js's built-in `crypto` module. The file is then uploaded to IPFS via the Pinata API, which returns a unique Content Identifier (CID). The SHA-256 hash, CID, evidence ID, and case ID are submitted to the `EvidenceStorage.sol` smart contract on the Ethereum blockchain via the `ethers.js` library. Evidence metadata including filename, file type, file size, SHA-256 hash, IPFS CID, blockchain transaction hash, and uploader details is stored in MongoDB.

- **Step 3: File Storage**
  File is uploaded to IPFS via Pinata API. A unique Content Identifier (CID) is generated by IPFS based on the file content. The CID is stored in both MongoDB and the blockchain smart contract.

- **Step 4: Hash Generation**
  SHA-256 hash is generated from the file buffer using Node.js built-in `crypto` module before upload, serving as a unique digital fingerprint for integrity verification.

- **Step 5: Blockchain Logging**
  The SHA-256 hash, IPFS CID, evidence ID, and case ID are automatically stored on the Ethereum blockchain by calling the `storeEvidenceHash()` function of the `EvidenceStorage.sol` smart contract. The returned transaction hash and block number are saved in MongoDB for reference.

- **Step 6: Metadata Storage**
  Complete evidence metadata including name, type, size, SHA-256 hash, IPFS CID, blockchain transaction hash, block number, uploader identity, case association, and verification status is stored in MongoDB for fast retrieval and management.

- **Step 7: Workflow Execution**
  - **Admin:** Reviews submissions, approves or rejects evidence, manages user accounts and roles
  - **Police:** Creates cases, uploads evidence, views own cases
  - **Forensic:** Verifies evidence integrity by comparing current file hash against blockchain-stored hash, flags tampered evidence
  - **Auditor:** Views complete audit logs and blockchain events in read-only mode

- **Step 8: Chain of Custody Logging**
  Every action across all roles is automatically recorded in the `AuditLog` collection with timestamp, action type, performing user ID, user email, user role, target resource, severity level, and IP address.

*(Note: Flowchart for working should be inserted here)*

***

## 5. Project Design & Process Workflow

### 5.1 System Design Overview
The proposed system follows a three-tier architecture:

1. **Presentation Layer**
   - React.js frontend built with Vite
   - Styled using Tailwind CSS with dark glassmorphism design
   - Role-based dashboards for Admin, Police, Forensic, and Auditor
   - Dual login interface supporting Email/Password and MetaMask wallet tabs
   - Evidence status tracking with chain of custody timeline

2. **Application Layer**
   - Node.js and Express.js backend
   - REST APIs for auth, cases, evidence, admin, and audit routes
   - JWT authentication middleware with role-based authorization
   - Rate limiting (200 requests per 15 minutes), CORS configuration, Morgan logging

3. **Data Layer**
   - MongoDB for user records, case metadata, evidence metadata, and audit logs
   - IPFS via Pinata for decentralized evidence file storage
   - Ethereum blockchain via Hardhat for immutable hash storage through `EvidenceStorage.sol` smart contract

### 5.2 Architectural Design
The system integrates centralized and decentralized technologies:
- Evidence files → Stored in IPFS
- Cryptographic hash → Stored in Blockchain
- Metadata & status → Stored in MongoDB

This ensures: Tamper resistance, Transparency, Scalability, and Secure access control.

### 5.3 Process Workflow

- **Step 1: User Registration and Authentication**
  - New user registers at `/register` with name, email, password, role selection (Police / Forensic / Auditor), and optionally links a MetaMask wallet address.
  - Account is created with `isActive: false` — user cannot login until admin approves.
  - Admin logs into Admin Panel, reviews pending registrations, clicks Approve.
  - Approved user logs in via Email tab (email + password) or MetaMask tab (wallet signature).
  - JWT token issued containing user ID and role.
  - All subsequent API calls include the JWT in Authorization header, validated by backend middleware.

- **Step 2: Evidence Upload (Police)**
  - Police officer creates a case with title, description, type, and priority.
  - Uploads evidence file with metadata through the Upload Evidence form.
  - Backend computes SHA-256 hash from file buffer.
  - File uploaded to IPFS via Pinata API — CID returned.
  - `storeEvidenceHash()` called on `EvidenceStorage.sol` smart contract — transaction hash returned.
  - Evidence metadata saved in MongoDB with status PENDING.
  - Audit log entry created automatically.

- **Step 3: Admin Review**
  - Admin views all cases and evidence in the Admin Panel.
  - Verifies submission completeness.
  - Approves or rejects evidence.
  - Manages user accounts, roles, and activations.
  - All admin actions are logged in `AuditLog` with HIGH severity.

- **Step 4: Forensic Verification**
  - Forensic expert views assigned cases and evidence.
  - Downloads evidence file from IPFS via CID.
  - System computes SHA-256 hash of the downloaded file.
  - Hash compared against the hash stored in `EvidenceStorage.sol` smart contract via `getEvidenceHash()`.
  - If hashes match: evidence marked VERIFIED.
  - If hashes differ: evidence flagged as TAMPERED with red alert.
  - Forensic expert adds verification notes and report.

- **Step 5: Audit Monitoring (Auditor)**
  - Auditor views complete audit logs filtered by date, action type, user, or severity.
  - Views blockchain events from `EvidenceStorage.sol` smart contract.
  - All views are read-only — auditor cannot modify any data.
  - Provides oversight and compliance monitoring.

### 5.4 Module Interaction Explanation
The system consists of interconnected modules that ensure secure evidence management. The Authentication Module verifies users and enforces role-based access, while the Evidence Module handles file upload and download. Files are stored in IPFS with a generated CID, and the hash is recorded on the blockchain to ensure immutability. Meanwhile, MongoDB stores metadata and status details, and the Chain of Custody Module logs every action to maintain transparency, integrity, and legal admissibility.

### 5.5 Security Design
The system implements a comprehensive multi-layered security architecture:
- **Authentication:** Dual authentication supporting email and password login with bcrypt password hashing (12 salt rounds) and MetaMask wallet-based cryptographic signature verification using the `ethers.js` library. Both methods issue a signed JWT token with an 8-hour expiry.
- **Authorization:** Role-Based Access Control (RBAC) enforced through Express middleware on every API route. Each route specifies which roles are permitted. Unauthorized access attempts return HTTP 403 Forbidden.
- **Data Integrity:** SHA-256 cryptographic hashing performed on every evidence file. Hash stored immutably on the Ethereum blockchain via the `EvidenceStorage.sol` smart contract. Any tampering with the file is immediately detectable by comparing the current file hash against the blockchain record.
- **Access Control:** New users are created with `isActive: false` by default. They cannot login until an Admin explicitly approves their account, preventing unauthorized system access.
- **Network Security:** Rate limiting enforced at 200 requests per 15 minutes per IP address. CORS configured to allow only trusted frontend origins. Morgan HTTP request logging for monitoring.
- **Password Security:** All passwords hashed using bcrypt with 12 salt rounds before storage. Plain text passwords are never stored or logged anywhere in the system.

### 5.6 Design Advantages
- Prevents evidence tampering
- Ensures accountability
- Provides decentralized storage
- Reduces dependency on centralized servers
- Improves legal admissibility

***

## 6. Results and Discussion

### 6.1 Results
*(Insert project dashboard screenshots, transaction receipts, audit logs, and status timelines here)*

### 6.2 System Implementation Result
The proposed Blockchain-Based Digital Evidence Management System (ChainGuard) was successfully developed and tested as a full-stack web application. The system enables secure user registration with admin-controlled approval, dual authentication via email/password and MetaMask wallet, decentralized evidence storage, blockchain-based integrity verification, and complete lifecycle management of digital forensic evidence. Role-based dashboards functioned correctly for Admin, Police, Forensic, and Auditor users, with each role seeing only the features and data relevant to their permissions. Evidence files were successfully uploaded to IPFS via Pinata, SHA-256 hashes were computed and stored on the local Ethereum blockchain network through the `EvidenceStorage.sol` smart contract, and complete audit logs were maintained in MongoDB for every system action.

### 6.3 Functional Results
The system achieved the following outcomes:
- Successful user registration with admin approval workflow
- Dual authentication: email/password via JWT and MetaMask wallet via cryptographic signature verification
- Secure evidence file upload with SHA-256 hash generation
- Successful IPFS upload via Pinata API with CID generation
- Automatic blockchain hash storage via `EvidenceStorage.sol` smart contract with transaction hash returned
- Evidence metadata storage in MongoDB with case associations
- Proper evidence status transitions: Uploaded → Approved → Assigned → Verified → Archived
- Forensic hash verification comparing live file hash against blockchain-stored hash
- Tamper detection flagging evidence as TAMPERED when hashes do not match
- Complete chain of custody tracking in `AuditLog` collection
- Role-based access restrictions enforced on all API routes

### 6.4 Security Validation
The system was tested for:
- Unauthorized access attempts
- Hash mismatch detection
- Role-based access restrictions
- Hash comparison between blockchain records and IPFS files confirmed that any modification attempt could be detected immediately.

### 6.5 Performance Observation
- IPFS ensured decentralized file availability.
- Blockchain storage only stored hashes, reducing cost and improving efficiency.
- MongoDB allowed fast metadata retrieval.
- The hybrid architecture provided a balance between decentralization and system performance.

### 6.6 Applications
- **Criminal Investigations:** Secure storage and systematic management of digital evidence collected, ensuring safe handling.
- **Tamper-Proof Verification:** Enabling quick detection of any unauthorized modifications using blockchain-based hash validation.
- **Legal Admissibility:** Maintenance of a transparent and legally admissible chain of custody, recording every action performed on evidence.
- **Cybercrime Data:** Efficient management of cybercrime-related digital data such as system logs, images, videos, and forensic reports.
- **Compliance Sectors:** Deployment in organizations requiring secure, traceable, and immutable record-keeping systems.
- **Controlled Sharing:** Secure collaboration among stakeholders such as investigators, analysts, and administrators.
- **Long-Term Archival:** Decentralized storage reducing dependency on centralized servers and minimizing the risk of data loss.
- **Smart Contract Integration:** Automated verification and validation processes, improving efficiency and reducing manual intervention.

***

## 7. Conclusions and Future Scope

### 7.1 Conclusion
The Blockchain-Based Digital Evidence Management System was successfully designed and implemented to address the challenges of evidence tampering, lack of transparency, and centralized data vulnerabilities. By integrating IPFS for decentralized file storage, blockchain for immutable hash recording, and MongoDB for metadata management, the system ensures secure, transparent, and efficient evidence handling.

Role-Based Access Control and JWT authentication provide secure access, while chain of custody tracking maintains accountability throughout the evidence lifecycle. The hybrid architecture balances decentralization with performance, making the system practical for real-world forensic applications.

Overall, the proposed solution enhances data integrity, legal admissibility, and operational efficiency in digital evidence management.

### 7.2 Future Scope
The system can be further enhanced by:
- Integrating AI-based evidence analysis for automated pattern detection and report generation.
- Deploying the system on a secure cloud infrastructure for large-scale national implementation.
- Developing a mobile application for field officers to upload evidence directly from crime scenes.
- Integrating biometric authentication for enhanced user security.
- Connecting with judicial databases for automated court verification processes.
- Implementing advanced encryption mechanisms for higher security compliance.
- Implementing multi-chain blockchain support to enhance scalability and interoperability across different forensic and governmental systems.
- Integrating real-time audit dashboards with analytics to monitor evidence flow, detect suspicious activity patterns, and improve administrative oversight.
- Incorporating advanced access control mechanisms such as Zero-Trust Architecture to further strengthen security in high-risk investigative environments.

***

## 8. References & Bibliography

### 8.1 References
[1] S. Nakamoto, “Bitcoin: A Peer-to-Peer Electronic Cash System,” 2008.
[2] M. Crosby, P. Pattanayak, S. Verma, and V. Kalyanaraman, “Blockchain Technology: Beyond Bitcoin,” Applied Innovation Review, no. 2, pp. 6–19, 2016.
[3] J. Benet, “IPFS – Content Addressed, Versioned, P2P File System,” arXiv preprint arXiv:1407.3561, 2014.
[4] N. Kshetri, “Blockchain’s roles in meeting key supply chain management objectives,” International Journal of Information Management, vol. 39, pp. 80–89, 2018.
[5] E. Casey, Digital Evidence and Computer Crime: Forensic Science, Computers and the Internet, 3rd ed. Academic Press, 2011.
[6] W. Stallings, Cryptography and Network Security: Principles and Practice, 7th ed. Pearson, 2017.
[7] V. Buterin, “A Next-Generation Smart Contract and Decentralized Application Platform,” Ethereum White Paper, 2014.
[8] R. Sandhu, D. Ferraiolo, and R. Kuhn, “The NIST Model for Role-Based Access Control: Towards a Unified Standard,” in Proceedings of the 5th ACM Workshop on Role-Based Access Control, 2000, pp. 47–63.
[9] A. Dorri, S. S. Kanhere, and R. Jurdak, “Blockchain in Internet of Things: Challenges and Solutions,” arXiv preprint arXiv:1608.05187, 2016.
[10] P. Mell and T. Grance, “The NIST Definition of Cloud Computing,” National Institute of Standards and Technology (NIST), Special Publication 800-145, 2011.

### 8.2 Bibliography
- Research papers from IEEE Xplore Digital Library
- Research articles from Google Scholar
- Official documentation of IPFS (InterPlanetary File System)
- Ethereum and Smart Contract documentation
- MongoDB Official Documentation
- Node.js and Express.js Official Documentation
