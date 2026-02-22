# System Architecture - Enhanced Land Registry

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                          │
│                    (React Frontend - Port 3000)                 │
├─────────────────────────────────────────────────────────────────┤
│  Admin Dashboard  │  Government  │  Seller  │  Buyer Dashboard │
│                   │  Dashboard   │ Dashboard│                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    BLOCKCHAIN INTEGRATION                        │
│                      (blockchain.js)                            │
│  • 20+ Smart Contract Functions                                 │
│  • Web3 Provider (MetaMask)                                     │
│  • Event Listeners                                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    ▼                   ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│   SMART CONTRACT         │  │   BACKEND API            │
│   (LandRegistry.sol)     │  │   (Express - Port 5000)  │
│   Hardhat Network        │  │   • Document Upload      │
│   Port 8545              │  │   • Hash Verification    │
│                          │  │   • File Storage         │
└──────────────────────────┘  └──────────────────────────┘
```

## Component Architecture

### 1. Smart Contract Layer (Solidity)

```
LandRegistry.sol
├── Structs
│   ├── Land (14 fields)
│   ├── OwnershipRecord
│   ├── Document
│   ├── Lease
│   ├── Dispute
│   ├── TimeLockTransfer
│   └── Offer
│
├── Enums
│   ├── LandStatus (8 states)
│   ├── LandUseType (4 types)
│   └── DisputeStatus (4 states)
│
├── State Variables
│   ├── Mappings (9 types)
│   ├── Counters (2)
│   └── Config (2)
│
└── Functions (40+)
    ├── Core (7)
    ├── Enhanced (13)
    ├── View (15)
    └── Admin (5)
```

### 2. Frontend Layer (React)

```
frontend/src/
├── components/
│   ├── AdminDashboard.js
│   ├── GovernmentDashboard.js
│   │   └── DisputeManagement.js (new)
│   ├── SellerDashboard.js
│   │   ├── EnhancedLandFeatures.js (new)
│   │   ├── LeaseManagement.js (new)
│   │   ├── FeePayment.js (new)
│   │   └── TimeLockTransfer.js (new)
│   └── BuyerDashboard.js
│       └── EnhancedLandFeatures.js (shared)
│
├── blockchain.js (Integration Layer)
└── contractInfo.json (Contract ABI & Address)
```

### 3. Backend Layer (Node.js/Express)

```
backend/
├── server.js
│   ├── POST /upload (Document upload)
│   ├── POST /verify-hash (Hash verification)
│   ├── GET /file/:hash (Get file info)
│   └── GET /download/:filename (Download file)
│
└── uploads/ (Document storage)
```

## Data Flow Diagrams

### Feature 1: Land Registration with Fees

```
Seller → Frontend → Smart Contract
  │         │            │
  │         │            ├─ Calculate Fees
  │         │            ├─ Create Land Record
  │         │            ├─ Store Initial Document
  │         │            └─ Create History Entry
  │         │
  │         └─ Upload Document → Backend → Store File
  │                                │
  │                                └─ Return Hash
  │
  └─ Pay Fees → Smart Contract → Update feePaid
```

### Feature 2: Time-Locked Transfer

```
Government Approves Transfer
         │
         ▼
Smart Contract Creates TimeLock
         │
         ├─ Set unlock time (now + 7 days)
         ├─ Store transfer details
         └─ Emit event
         │
         ▼
Frontend Shows Countdown
         │
         ├─ Real-time timer
         └─ Execute button (disabled until unlock)
         │
         ▼
After Unlock Time
         │
         └─ Execute Transfer
             ├─ Transfer ownership
             ├─ Update history
             ├─ Send payment
             └─ Mark as executed
```

### Feature 3: Dispute Resolution

```
User Raises Dispute
         │
         ▼
Smart Contract
         │
         ├─ Create Dispute Record
         ├─ Set land status to DISPUTED
         └─ Emit DisputeRaised event
         │
         ▼
Government Dashboard
         │
         ├─ View dispute details
         ├─ Vote on dispute
         └─ Resolve dispute
             │
             ├─ Store resolution
             ├─ Update land status
             └─ Emit DisputeResolved event
```

## State Management

### Land Status Flow

```
PENDING_VERIFICATION
         │
         ├─ (Pay Fees)
         │
         ├─ (Government Verifies)
         ▼
    VERIFIED
         │
         ├─────────────┬─────────────┐
         │             │             │
         ▼             ▼             ▼
    FOR_SALE     FOR_LEASE      (Stays)
         │             │
         ▼             ▼
TRANSFER_PENDING   LEASED
         │             │
         ▼             ▼
(Time-Lock)    (Lease Ends)
         │             │
         ▼             ▼
    VERIFIED      VERIFIED

    (Any Status)
         │
         ├─ (Dispute Raised)
         ▼
    DISPUTED
         │
         ├─ (Dispute Resolved)
         ▼
    VERIFIED
```

## Security Architecture

### Access Control

```
┌─────────────────────────────────────────┐
│           Role-Based Access             │
├─────────────────────────────────────────┤
│ Admin                                   │
│  ├─ Add/Remove Government Employees     │
│  ├─ Set Verification Period             │
│  ├─ Set Transfer Lock Period            │
│  └─ Set Zoning Rules                    │
├─────────────────────────────────────────┤
│ Government                              │
│  ├─ Verify Lands                        │
│  ├─ Approve Transfers                   │
│  ├─ Vote on Disputes                    │
│  └─ Resolve Disputes                    │
├─────────────────────────────────────────┤
│ Land Owner                              │
│  ├─ Register Land                       │
│  ├─ Pay Fees                            │
│  ├─ Add Documents                       │
│  ├─ List for Sale/Lease                │
│  ├─ Accept Offers                       │
│  └─ End Leases                          │
├─────────────────────────────────────────┤
│ Any User                                │
│  ├─ View Lands                          │
│  ├─ Place Offers                        │
│  ├─ Create Leases                       │
│  ├─ Raise Disputes                      │
│  └─ Execute Transfers (after unlock)    │
└─────────────────────────────────────────┘
```

### Security Checks

```
Before Transfer:
├─ Verification not expired
├─ No active disputes
├─ No active leases
├─ Time-lock period completed
└─ All fees paid

Before Verification:
├─ Registration fees paid
└─ Government employee role

Before Listing:
├─ Land verified
├─ Verification not expired
├─ No active disputes
└─ Owner authorization
```

## Database Schema (Blockchain)

### Mappings Structure

```
lands[landId] → Land Struct
landHistory[landId][] → OwnershipRecord[]
landDocuments[landId][] → Document[]
landLeases[landId] → Lease
landOffers[landId][] → Offer[]
disputes[disputeId] → Dispute
timeLockedTransfers[landId] → TimeLockTransfer
ownerLands[address][] → landId[]
governmentEmployees[address] → bool
zoningRules[landUseType][location] → bool
```

## Event System

### Smart Contract Events

```
Land Lifecycle:
├─ LandRegistered
├─ LandVerified
├─ VerificationExpired
├─ LandListedForSale
└─ LandListedForLease

Transfer Flow:
├─ OfferPlaced
├─ OfferAccepted
├─ TransferTimeLocked
└─ OwnershipTransferred

Enhanced Features:
├─ DocumentAdded
├─ LeaseCreated
├─ LeaseExpired
├─ DisputeRaised
├─ DisputeResolved
├─ FeesPaid
└─ GovernmentEmployeeAdded
```

## Performance Considerations

### Gas Optimization
- Struct packing for storage efficiency
- Batch operations where possible
- View functions for read operations
- Event emission for off-chain indexing

### Frontend Optimization
- Component lazy loading
- State management with React hooks
- Memoization for expensive calculations
- Debounced blockchain calls

### Backend Optimization
- File streaming for large documents
- Hash-based file lookup
- Efficient file storage structure
- CORS configuration for security

## Scalability

### Current Capacity
- Unlimited lands (uint256 counter)
- Multiple documents per land
- Complete ownership history
- Unlimited disputes per land
- Concurrent leases (sequential)

### Future Enhancements
- IPFS integration for documents
- Layer 2 scaling solutions
- Multi-signature approvals
- Automated dispute resolution
- Oracle integration for real-world data

## Technology Stack

```
Frontend:
├─ React 18.2.0
├─ ethers.js 6.8.0
└─ CSS3

Smart Contract:
├─ Solidity ^0.8.19
├─ Hardhat 2.19.0
└─ OpenZeppelin (optional)

Backend:
├─ Node.js 18+
├─ Express 4.18.2
├─ Multer 1.4.5
└─ Crypto (built-in)

Blockchain:
├─ Hardhat Network (local)
├─ Ethereum-compatible
└─ MetaMask integration
```

## Deployment Architecture

```
Development:
├─ Hardhat Local Network
├─ Local Backend Server
└─ Local Frontend Dev Server

Production:
├─ Ethereum Mainnet / Testnet
├─ Cloud Backend (AWS/Azure)
├─ CDN Frontend Hosting
└─ IPFS for Documents
```

---

This architecture supports all 9 enhanced features while maintaining backward compatibility and scalability for future enhancements.
