// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title EvidenceStorage
 * @dev Blockchain-based forensic evidence hash storage for tamper-proof audit trail
 * @author Blockchain Evidence Management System
 */
contract EvidenceStorage {

    struct Evidence {
        string fileHash;      // SHA-256 hash of the file
        string ipfsCID;       // IPFS Content Identifier
        string caseId;        // MongoDB Case ID reference
        address uploader;     // Ethereum address that uploaded
        uint256 timestamp;    // Unix timestamp of storage
        bool exists;          // Record existence flag
    }

    // evidenceId => Evidence struct
    mapping(string => Evidence) private evidenceRecords;

    // Total evidence count
    uint256 public evidenceCount;

    // Contract owner (deployer)
    address public owner;

    // Authorized uploaders (backend service wallets)
    mapping(address => bool) public authorizedUploaders;

    // Events
    event EvidenceStored(
        string indexed evidenceId,
        string fileHash,
        string ipfsCID,
        address indexed uploader,
        uint256 timestamp
    );

    event UploaderAuthorized(address indexed uploader, bool status);

    event EvidenceVerified(
        string indexed evidenceId,
        bool integrityPassed,
        address indexed verifier,
        uint256 timestamp
    );

    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }

    modifier onlyAuthorized() {
        require(
            msg.sender == owner || authorizedUploaders[msg.sender],
            "Not authorized to store evidence"
        );
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedUploaders[msg.sender] = true;
        emit UploaderAuthorized(msg.sender, true);
    }

    /**
     * @dev Store evidence hash on blockchain
     * @param evidenceId Unique evidence identifier (from backend)
     * @param fileHash SHA-256 hash of the evidence file
     * @param ipfsCID IPFS Content Identifier where file is stored
     * @param caseId Case ID this evidence belongs to
     */
    function storeEvidenceHash(
        string calldata evidenceId,
        string calldata fileHash,
        string calldata ipfsCID,
        string calldata caseId
    ) external onlyAuthorized {
        require(bytes(evidenceId).length > 0, "Evidence ID cannot be empty");
        require(bytes(fileHash).length > 0, "File hash cannot be empty");
        require(bytes(ipfsCID).length > 0, "IPFS CID cannot be empty");
        require(!evidenceRecords[evidenceId].exists, "Evidence ID already exists");

        evidenceRecords[evidenceId] = Evidence({
            fileHash: fileHash,
            ipfsCID: ipfsCID,
            caseId: caseId,
            uploader: msg.sender,
            timestamp: block.timestamp,
            exists: true
        });

        evidenceCount++;

        emit EvidenceStored(
            evidenceId,
            fileHash,
            ipfsCID,
            msg.sender,
            block.timestamp
        );
    }

    /**
     * @dev Retrieve evidence hash from blockchain
     * @param evidenceId Unique evidence identifier
     * @return fileHash The stored SHA-256 hash
     * @return ipfsCID The stored IPFS CID
     * @return caseId The associated case ID
     * @return uploader Address that stored the evidence
     * @return timestamp When the evidence was stored
     * @return exists Whether the record exists
     */
    function getEvidenceHash(string calldata evidenceId)
        external
        view
        returns (
            string memory fileHash,
            string memory ipfsCID,
            string memory caseId,
            address uploader,
            uint256 timestamp,
            bool exists
        )
    {
        Evidence memory e = evidenceRecords[evidenceId];
        return (e.fileHash, e.ipfsCID, e.caseId, e.uploader, e.timestamp, e.exists);
    }

    /**
     * @dev Verify evidence integrity by comparing hashes
     * @param evidenceId Unique evidence identifier
     * @param currentHash Current hash to verify against stored hash
     * @return isValid Whether hashes match (evidence not tampered)
     */
    function verifyEvidence(string calldata evidenceId, string calldata currentHash)
        external
        onlyAuthorized
        returns (bool isValid)
    {
        require(evidenceRecords[evidenceId].exists, "Evidence record not found");

        isValid = keccak256(abi.encodePacked(evidenceRecords[evidenceId].fileHash))
                  == keccak256(abi.encodePacked(currentHash));

        emit EvidenceVerified(evidenceId, isValid, msg.sender, block.timestamp);
        return isValid;
    }

    /**
     * @dev Authorize or revoke an uploader address
     */
    function setUploaderAuthorization(address uploader, bool status) external onlyOwner {
        authorizedUploaders[uploader] = status;
        emit UploaderAuthorized(uploader, status);
    }

    /**
     * @dev Check if evidence exists
     */
    function evidenceExists(string calldata evidenceId) external view returns (bool) {
        return evidenceRecords[evidenceId].exists;
    }

    /**
     * @dev Transfer contract ownership
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "New owner cannot be zero address");

        address previousOwner = owner;

        authorizedUploaders[previousOwner] = false;
        emit UploaderAuthorized(previousOwner, false);

        owner = newOwner;

        authorizedUploaders[newOwner] = true;
        emit UploaderAuthorized(newOwner, true);

    }
}
