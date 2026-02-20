# 🏥 MedChain - Blockchain-Based Personal Health Record Storage

## Problem Statement

Traditional health record systems suffer from several critical issues:

1. **Centralized Vulnerability**: Health records stored in centralized databases are prime targets for data breaches. In 2023 alone, over 133 million health records were exposed in the United States.

2. **Lack of Patient Control**: Patients have limited control over who accesses their medical data. Records are managed by hospitals and insurance companies, not by the patients themselves.

3. **Interoperability Issues**: Different healthcare providers use incompatible systems, making it difficult to share medical records across institutions.

4. **Data Integrity Concerns**: Centralized systems can be tampered with, and unauthorized modifications may go undetected, risking patient safety.

5. **No Audit Trail**: Traditional systems often lack comprehensive, tamper-proof audit trails of who accessed records and when.

## Solution

**MedChain** is a blockchain-based Personal Health Record (PHR) storage system built on Ethereum that addresses these problems:

### Key Features

| Feature | Description |
|---------|-------------|
| 🔒 **Patient-Controlled Access** | Only patients can grant/revoke access to their records |
| 📋 **Immutable Records** | Health records stored on blockchain cannot be tampered with |
| 📊 **Complete Audit Trail** | Every action (create, view, access changes) is logged on-chain |
| ✅ **Data Integrity Verification** | SHA-256 hashing ensures data hasn't been modified |
| 🩺 **Role-Based Access** | Separate roles for patients and doctors with granular permissions |
| 🌐 **Decentralized Architecture** | No single point of failure |
| 📎 **IPFS Integration Ready** | Support for off-chain document storage via IPFS hashes |

### Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Frontend (React.js)               │
│   ┌─────────┐  ┌──────────┐  ┌──────────────────┐  │
│   │ Patient  │  │  Doctor  │  │   Access Control │  │
│   │Dashboard │  │Dashboard │  │    Management    │  │
│   └────┬─────┘  └────┬─────┘  └───────┬──────────┘  │
│        │              │                │             │
│        └──────────────┼────────────────┘             │
│                       │                              │
│              ┌────────┴────────┐                     │
│              │   ethers.js     │                     │
│              └────────┬────────┘                     │
└───────────────────────┼──────────────────────────────┘
                        │
                ┌───────┴───────┐
                │   MetaMask    │
                └───────┬───────┘
                        │
┌───────────────────────┼──────────────────────────────┐
│          Ethereum Blockchain (Hardhat Local)          │
│                       │                              │
│         ┌─────────────┴──────────────┐               │
│         │  HealthRecordStorage.sol   │               │
│         │                            │               │
│         │  • Patient Registration    │               │
│         │  • Doctor Registration     │               │
│         │  • Record Management       │               │
│         │  • Access Control          │               │
│         │  • Audit Trail             │               │
│         │  • Data Integrity          │               │
│         └────────────────────────────┘               │
└──────────────────────────────────────────────────────┘
```

## Technology Stack

- **Blockchain**: Ethereum (Hardhat local network)
- **Smart Contracts**: Solidity ^0.8.20
- **Frontend**: React.js 18
- **Web3 Library**: ethers.js v6
- **Access Control**: OpenZeppelin AccessControl
- **Testing**: Hardhat + Chai + Mocha
- **Wallet**: MetaMask

## Project Structure

```
Project/
├── contracts/
│   └── HealthRecordStorage.sol    # Main smart contract
├── scripts/
│   └── deploy.js                   # Deployment script
├── test/
│   └── HealthRecordStorage.test.js # Smart contract tests
├── frontend/
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── components/
│       │   ├── ConnectWallet.js     # Wallet connection UI
│       │   ├── Dashboard.js         # Role selection
│       │   ├── PatientRegistration.js
│       │   ├── DoctorRegistration.js
│       │   ├── PatientDashboard.js  # Patient's main interface
│       │   └── DoctorDashboard.js   # Doctor's main interface
│       ├── contracts/               # Auto-generated after deployment
│       │   ├── contract-address.json
│       │   └── HealthRecordStorage.json
│       ├── App.js
│       ├── App.css
│       └── index.js
├── hardhat.config.js
├── package.json
└── README.md
```

## Setup & Installation

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** (v9 or higher)
- **MetaMask** browser extension

### Step 1: Install Dependencies

```bash
# Install smart contract dependencies
cd Project
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### Step 2: Start Local Blockchain

Open a terminal and start the Hardhat local node:

```bash
npx hardhat node
```

This will start a local Ethereum network at `http://127.0.0.1:8545` with 20 pre-funded test accounts.

### Step 3: Deploy Smart Contract

In a new terminal:

```bash
npm run deploy
```

This will:
- Deploy the `HealthRecordStorage` contract
- Register demo patient and doctor
- Save contract address and ABI to `frontend/src/contracts/`

### Step 4: Configure MetaMask

1. Open MetaMask
2. Add a new network:
   - **Network Name**: Hardhat Local
   - **RPC URL**: `http://127.0.0.1:8545`
   - **Chain ID**: `31337`
   - **Currency Symbol**: ETH
3. Import test accounts using private keys from the Hardhat node output

### Step 5: Start Frontend

```bash
npm start
```

The application will open at `http://localhost:3000`.

## Smart Contract Details

### HealthRecordStorage.sol

The main contract implements:

#### Structs
- **Patient**: Stores patient profile (name, DOB, blood group, allergies)
- **Doctor**: Stores doctor profile (name, specialization, hospital, license)
- **HealthRecord**: Stores medical record metadata (type, title, description, IPFS hash, data hash)
- **AccessLog**: Immutable audit trail entry

#### Key Functions

| Function | Access | Description |
|----------|--------|-------------|
| `registerPatient()` | Public | Register a new patient |
| `registerDoctor()` | Public | Register a new doctor |
| `grantAccess(doctor)` | Patient only | Grant a doctor access to records |
| `revokeAccess(doctor)` | Patient only | Revoke a doctor's access |
| `createRecord(patient, ...)` | Authorized | Create a new health record |
| `getRecord(id)` | Authorized | View a specific record |
| `getPatientRecordIds(patient)` | Authorized | Get all record IDs for a patient |
| `deactivateRecord(id)` | Patient only | Soft-delete a record |
| `getAccessLogs(patient)` | Patient/Admin | View audit trail |
| `verifyRecordIntegrity(id, hash)` | Public | Verify data hasn't been tampered |

### Security Features

1. **Role-Based Access Control**: Using OpenZeppelin's AccessControl
2. **Patient-Only Operations**: Only patients can grant/revoke access and deactivate records
3. **Authorization Checks**: Every record operation verifies the caller is authorized
4. **Immutable Audit Trail**: All actions are permanently logged on-chain
5. **Data Integrity**: SHA-256 hashing for tamper detection

## Testing

Run the complete test suite:

```bash
npm test
```

The tests cover:
- ✅ Patient registration (5 tests)
- ✅ Doctor registration (5 tests)
- ✅ Access control (6 tests)
- ✅ Health record CRUD (8 tests)
- ✅ Audit trail (3 tests)
- ✅ Utility functions (2 tests)

## Usage Workflow

### For Patients:
1. Connect MetaMask wallet
2. Register as a patient with personal details
3. View the Patient Dashboard
4. Grant access to trusted doctors (using their wallet address)
5. Add self-reported health records
6. View all health records (created by self or doctors)
7. Monitor the audit trail for all access activity
8. Revoke access from doctors when needed

### For Doctors:
1. Connect MetaMask wallet
2. Register as a doctor with credentials
3. View the Doctor Dashboard
4. Search for a patient by wallet address
5. View patient records (if access is granted)
6. Create new health records for patients
7. View network-wide statistics

## How Blockchain Solves the Problem

| Traditional System Problem | Blockchain Solution |
|---------------------------|-------------------|
| Centralized data breaches | Distributed ledger — no single point of attack |
| No patient control | Smart contract enforces patient-only access management |
| Data tampering | Immutable blockchain — records cannot be altered |
| No audit trail | Every transaction is permanently recorded on-chain |
| Interoperability issues | Universal access via Ethereum address — no vendor lock-in |
| Trust in intermediaries | Trustless system — smart contract enforces rules automatically |

## License

MIT License
