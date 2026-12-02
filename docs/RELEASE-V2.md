# ChainGuard V2 — Beta Release Candidate

## Application improvements

- Redesigned role-specific investigation dashboards.
- Interactive, isolated demonstration workspaces.
- Evidence upload, download and integrity verification.
- Forensic examination and findings management.
- Case assignment and investigation workflows.
- Compliance incident reporting and resolution.
- Ethereum Sepolia and encrypted IPFS storage.

## Security improvements

- AES-256-GCM authenticated encryption.
- Verification of retrieved evidence against recorded hashes.
- Case-level authorization and workspace-bound JWTs.
- Expiring, single-use wallet authentication challenges.
- Restricted smart contract verification operations.
- HTTP security headers and input validation.
- Evidence quotas and operation rate limits.
- Removal of embedded credentials and obsolete code.

## Assessment results

- Security unit tests: 24/24 passed.
- API security tests: 15/15 passed before final quota changes.
- Backend production dependency audit: zero reported vulnerabilities.
- Frontend dependency audit: zero reported vulnerabilities.
- Gitleaks staged scan: no leaks detected.
- Production frontend build: successful.
- Semgrep: one remaining warning and one partial parsing error.
- Slither: three findings reviewed, including compiler risk.
- OWASP ZAP: passive assessment and partial remediation.

## Release limitations

This is an educational security engineering project, not a
certified forensic evidence platform.

Outstanding work includes credential rotation confirmation,
compiler remediation, individual evidence isolation testing,
runtime quota validation and production security verification.

Resource limits are process-local or count-based and do not
constitute guaranteed spending limits.

Only synthetic evidence should be used. Public access must
remain restricted until deployment safeguards are validated.
