# Blockchain Land Registry System

A complete blockchain-based land registry system with smart contracts, backend API, and React frontend.

## Prerequisites

- **Node.js**: v16.0.0 or higher
- **npm**: v8.0.0 or higher
- **Git**: Latest version
- **MetaMask**: Browser extension

## Project Structure

```
LandRegistryQ/
├── contracts/          # Smart contracts
├── backend/           # Express.js API server
├── frontend/          # React application
├── scripts/           # Deployment scripts
└── hardhat.config.js  # Hardhat configuration
```

## Dependencies

### Root Level Dependencies
```json
{
  "hardhat": "^2.19.0",
  "@nomicfoundation/hardhat-toolbox": "^4.0.0",
  "ethers": "^6.8.0"
}
```

### Backend Dependencies
```json
{
  "express": "^4.18.2",
  "multer": "^1.4.5-lts.1",
  "cors": "^2.8.5",
  "crypto": "built-in",
  "better-sqlite3": "^9.2.0",
  "socket.io": "^4.6.0"
}
```

### Frontend Dependencies
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "react-scripts": "5.0.1",
  "ethers": "^6.8.0",
  "socket.io-client": "^4.6.0"
}
```

## Setup Instructions

### 1. Clone and Install Root Dependencies

```bash
# Clone the project
git clone <repository-url>
cd LandRegistryQ

# Install root dependencies
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
npm install ethers
```

### 2. Setup Backend

```bash
# Navigate to backend directory
cd backend

# Initialize package.json if not exists
npm init -y

# Install backend dependencies
npm install express multer cors better-sqlite3 socket.io

# Create uploads directory
mkdir uploads
```

### 3. Setup Frontend

```bash
# Navigate to frontend directory (from root)
cd frontend

# Install React dependencies
npm install react react-dom react-scripts ethers socket.io-client

# Install additional dependencies if needed
npm install web-vitals @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

## Running the System

### Step 1: Start Hardhat Local Network

```bash
# From root directory
npx hardhat node
```
*Keep this terminal running. Note the displayed accounts and private keys.*

### Step 2: Deploy Smart Contract

```bash
# Open new terminal in root directory
npx hardhat run scripts/deploy.js --network localhost
```
*Copy the deployed contract address to frontend/src/contractInfo.json*

### Step 3: Start Backend Server

```bash
# Open new terminal
cd backend
node server.js
```
*Backend runs on http://localhost:5000*

### Step 4: Start Frontend Application

```bash
# Open new terminal
cd frontend
npm start
```
*Frontend runs on http://localhost:3000*

## MetaMask Configuration

### Add Local Network
- **Network Name**: Hardhat Local
- **RPC URL**: http://127.0.0.1:8545
- **Chain ID**: 31337
- **Currency Symbol**: ETH

### Import Test Accounts
Import private keys from Hardhat node output to MetaMask for testing.

## System Usage

### Admin Functions
- Add government employees
- View all system activity
- Set zoning rules
- Configure verification and transfer lock periods

### Government Functions  
- Verify land registrations
- Approve ownership transfers
- Manage disputes (vote and resolve)
- Review time-locked transfers

### Seller Functions
- Register new lands with land use type
- Pay registration fees (stamp duty + registration fee)
- Add multiple documents to lands
- **Receive and respond to buyer negotiations**
- **Chat with potential buyers in real-time**
- List lands for sale or lease
- Accept/reject offers
- View ownership history
- End leases

### Buyer Functions
- Browse marketplace
- **Start real-time negotiations with sellers**
- **Chat and propose prices before placing offers**
- View land history and provenance
- Place offers on lands
- Create leases for rental lands
- Download documents after purchase
- Verify document authenticity
- View encumbrance certificates
- Raise disputes

## API Endpoints

- `POST /upload` - Upload land documents
- `POST /verify-hash` - Verify document authenticity  
- `GET /file/:hash` - Get file by document hash
- `GET /download/:filename` - Download file
- `GET /health` - Health check

## Smart Contract Functions

### Core Functions
- `registerLand()` - Register new land with land use type
- `verifyLand()` - Government verification
- `listForSale()` - List land on marketplace
- `placeOffer()` - Place purchase offer
- `acceptOffer()` - Accept buyer offer
- `approveTransfer()` - Government approval (creates time-lock)
- `executeTransfer()` - Complete ownership transfer after lock period

### Enhanced Features
- `addDocument()` - Add versioned documents to land
- `listLandForLease()` - List land for rental
- `createLease()` - Create lease agreement
- `endLease()` - Terminate lease
- `raiseDispute()` - Raise ownership dispute
- `voteOnDispute()` - Government vote on dispute
- `resolveDispute()` - Resolve dispute with decision
- `payRegistrationFees()` - Pay stamp duty and registration fees
- `getLandHistory()` - Get complete ownership chain
- `getLandDocuments()` - Get all document versions
- `getEncumbranceCertificate()` - Get encumbrance status
- `getTimeLockInfo()` - Get transfer lock status
- `calculateFees()` - Calculate required fees

## File Structure Details

### Key Files
- `contracts/LandRegistry.sol` - Main smart contract
- `backend/server.js` - Express API server
- `frontend/src/blockchain.js` - Blockchain integration
- `frontend/src/contractInfo.json` - Contract deployment info
- `hardhat.config.js` - Hardhat configuration

### Component Files
- `AdminDashboard.js` - Admin interface
- `GovernmentDashboard.js` - Government interface  
- `SellerDashboard.js` - Seller interface
- `BuyerDashboard.js` - Buyer interface

## Troubleshooting

### Common Issues

1. **Contract not deployed**: Ensure Hardhat network is running and contract is deployed
2. **MetaMask connection**: Check network configuration and account import
3. **File upload errors**: Verify backend server is running on port 5000
4. **Transaction failures**: Ensure sufficient ETH balance in MetaMask

### Port Configuration
- Hardhat Network: 8545
- Backend Server: 5000  
- Frontend App: 3000

## Development Notes

- Files are stored locally in `backend/uploads/` (temporary)
- Document hashes are permanently stored on blockchain
- System uses role-based access control
- All transactions require MetaMask confirmation

## New Features

### 1. Real-Time Negotiation System (NEW!)
- Buyer-seller chat before formal offers
- Price proposal system within chat
- Real-time message delivery via WebSockets
- Negotiation history tracking
- Notification badges for new messages
- Off-chain messaging (cost-free)
- Final agreed price recorded on blockchain

### 2. Land History & Provenance Tracking
- Complete ownership chain with timestamps
- Transfer history with prices
- Immutable provenance records

### 2. Time-Locked Ownership Transfer
- 7-day cooling period before transfer completes
- Allows time for legal verification
- Prevents rushed fraudulent transfers

### 3. Land Dispute Resolution System
- Users can raise disputes on land ownership
- Government arbitration with voting mechanism
- Time-bound dispute resolution
- Transparent dispute tracking

### 4. Land Lease/Rental System
- Temporary land usage rights without ownership transfer
- Lease duration and monthly rent tracking
- Auto-expiry of leases
- Landlord and tenant management

### 5. Document Version Control & Amendment
- Upload multiple documents per land
- Track document updates with version history
- Immutable audit trail of all document changes
- Document type categorization

### 6. Land Use Type & Zoning Compliance
- Categorize land (residential, commercial, agricultural, industrial)
- Government-set zoning rules
- Compliance verification before transfer

### 7. Encumbrance Certificate Generation
- Auto-generate certificate showing land status
- List all liens, disputes, and active leases
- Required before sale
- Blockchain-verified certificate data

### 8. Land Verification Status Expiry
- Government verification valid for 2 years
- Auto-expire and require re-verification
- Prevents outdated information
- Notification system for expiry

### 9. Stamp Duty & Registration Fee Calculation
- Auto-calculate based on land area and value
- Payment proof stored on blockchain
- Required before government verification
- Transparent fee structure

## Security Features

- Document hash verification
- Role-based permissions
- Government approval workflow
- Immutable blockchain records
- Time-locked transfers for fraud prevention
- Dispute resolution mechanism
- Verification expiry management
- Fee payment enforcement