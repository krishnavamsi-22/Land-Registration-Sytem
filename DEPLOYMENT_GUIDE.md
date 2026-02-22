# Enhanced Features Deployment Guide

## Overview
This guide covers the deployment and testing of all new features added to the Land Registry System.

## New Features Summary

1. **Land History & Provenance Tracking** - Complete ownership chain
2. **Time-Locked Ownership Transfer** - 7-day cooling period
3. **Land Dispute Resolution System** - Government arbitration
4. **Land Lease/Rental System** - Temporary usage rights
5. **Document Version Control** - Multiple document versions
6. **Land Use Type & Zoning** - Categorization and compliance
7. **Encumbrance Certificate** - Status verification
8. **Verification Status Expiry** - 2-year validity period
9. **Stamp Duty & Registration Fee** - Auto-calculated fees

## Deployment Steps

### 1. Compile Updated Smart Contract

```bash
# From root directory
npx hardhat compile
```

### 2. Deploy to Local Network

```bash
# Terminal 1: Start Hardhat node
npx hardhat node

# Terminal 2: Deploy contract
npx hardhat run scripts/deploy.js --network localhost
```

### 3. Update Contract Info

Copy the deployed contract address and update `frontend/src/contractInfo.json`:

```json
{
  "address": "YOUR_DEPLOYED_CONTRACT_ADDRESS",
  "abi": [...]
}
```

### 4. Start Backend Server

```bash
cd backend
node server.js
```

### 5. Start Frontend

```bash
cd frontend
npm start
```

## Testing Guide

### Test 1: Land Registration with Fees

**Steps:**
1. Connect as seller account
2. Register new land with land use type (Residential/Commercial/Agricultural/Industrial)
3. Note the calculated stamp duty and registration fee
4. Pay the registration fees
5. Wait for government verification

**Expected Result:**
- Land registered with status "Pending Verification"
- Fees calculated based on area
- Fee payment required before verification

### Test 2: Government Verification with Fee Check

**Steps:**
1. Connect as government account
2. Navigate to Verification tab
3. Check that "Fees Paid" shows ✓ Yes
4. Verify the land
5. Note verification expiry date (2 years from now)

**Expected Result:**
- Land status changes to "Verified"
- Verification expiry date set
- Cannot verify if fees not paid

### Test 3: Document Version Control

**Steps:**
1. Connect as land owner
2. View land details
3. Navigate to "Documents" tab
4. Add additional documents (Survey Report, Tax Receipt, etc.)
5. View document history with versions

**Expected Result:**
- Multiple documents stored with version numbers
- Each document has upload timestamp
- Document type categorization

### Test 4: Land Lease System

**Steps:**
1. Connect as landlord (land owner)
2. List verified land for lease
3. Set monthly rent and duration
4. Connect as tenant account
5. Create lease by paying first month rent
6. View active lease information

**Expected Result:**
- Land status changes to "Leased"
- Lease details stored (landlord, tenant, rent, duration)
- Rent payment transferred to landlord

### Test 5: Ownership History Tracking

**Steps:**
1. View any land details
2. Navigate to "Ownership History" tab
3. View complete ownership chain

**Expected Result:**
- All previous owners listed
- Transfer timestamps shown
- Sale prices recorded

### Test 6: Time-Locked Transfer

**Steps:**
1. Seller lists land for sale
2. Buyer places offer
3. Seller accepts offer
4. Government approves transfer
5. View time-lock status (7-day countdown)
6. Wait for unlock time (or fast-forward in testing)
7. Execute transfer

**Expected Result:**
- Transfer locked for 7 days
- Countdown timer displayed
- Transfer executes only after lock period
- Ownership transferred after execution

### Test 7: Dispute Resolution

**Steps:**
1. Connect as any user
2. Raise dispute on a land with reason
3. Land status changes to "Disputed"
4. Connect as government account
5. Navigate to Disputes tab
6. Vote on dispute
7. Resolve dispute with decision

**Expected Result:**
- Dispute recorded with claimant and reason
- Government can vote and resolve
- Land status updated after resolution

### Test 8: Encumbrance Certificate

**Steps:**
1. View any land details
2. Navigate to "Encumbrance Certificate" tab
3. View certificate status

**Expected Result:**
- Shows verification status
- Lists active disputes (if any)
- Shows active leases (if any)
- Displays verification expiry
- Clear indication if land is encumbered

### Test 9: Verification Expiry

**Steps:**
1. Check land with verification expiry date
2. Call `checkVerificationExpiry()` after expiry
3. Land status reverts to "Pending Verification"

**Expected Result:**
- Expired verification detected
- Status changes to pending
- Re-verification required

### Test 10: Fee Calculation

**Steps:**
1. Register land with different areas
2. Note calculated fees
3. Verify fee formula: 
   - Stamp Duty = (area * 100) + (value * 5%)
   - Registration Fee = (area * 10) + (value * 1%)

**Expected Result:**
- Fees calculated automatically
- Based on area and value
- Displayed before payment

## Component Integration

### New Components Created

1. **EnhancedLandFeatures.js** - Tabbed interface for:
   - Ownership History
   - Documents
   - Lease Info
   - Encumbrance Certificate
   - Transfer Status
   - Dispute Raising

2. **LeaseManagement.js** - Lease operations:
   - List for lease
   - Create lease
   - End lease

3. **DisputeManagement.js** - Government dispute handling:
   - View disputes
   - Vote on disputes
   - Resolve disputes

4. **FeePayment.js** - Fee payment interface:
   - Display fee breakdown
   - Pay registration fees

5. **TimeLockTransfer.js** - Transfer status:
   - Countdown timer
   - Execute transfer button

### Updated Components

1. **SellerDashboard.js** - Added:
   - Land use type selection
   - Fee payment section
   - Enhanced land features
   - Lease management

2. **GovernmentDashboard.js** - Added:
   - Tab navigation
   - Dispute management tab
   - Fee verification check
   - Land use type display

3. **BuyerDashboard.js** - Added:
   - Enhanced land details viewer
   - Land use type display
   - Verification expiry display

## Smart Contract Enums

### LandStatus
- PENDING_VERIFICATION (0)
- VERIFIED (1)
- FOR_SALE (2)
- FOR_LEASE (3)
- LEASED (4)
- TRANSFER_PENDING (5)
- OWNERSHIP_TRANSFERRED (6)
- DISPUTED (7)

### LandUseType
- RESIDENTIAL (0)
- COMMERCIAL (1)
- AGRICULTURAL (2)
- INDUSTRIAL (3)

### DisputeStatus
- OPEN (0)
- UNDER_REVIEW (1)
- RESOLVED (2)
- REJECTED (3)

## Configuration Parameters

### Admin Configurable
- `verificationValidityPeriod` - Default: 730 days (2 years)
- `transferLockPeriod` - Default: 7 days
- Zoning rules per land use type

### Fee Calculation
- Stamp Duty: (area * 100 wei) + (value * 5%)
- Registration Fee: (area * 10 wei) + (value * 1%)

## Troubleshooting

### Issue: Verification fails
**Solution:** Ensure registration fees are paid first

### Issue: Cannot list for sale
**Solution:** Check verification hasn't expired

### Issue: Transfer not executing
**Solution:** Wait for time-lock period to complete

### Issue: Cannot create lease
**Solution:** Ensure land status is FOR_LEASE and payment is sufficient

### Issue: Dispute not resolving
**Solution:** Ensure government account has voted and is resolving

## Testing Checklist

- [ ] Land registration with all land use types
- [ ] Fee calculation and payment
- [ ] Government verification with fee check
- [ ] Document addition and versioning
- [ ] List land for sale
- [ ] List land for lease
- [ ] Create and end lease
- [ ] Place and accept offers
- [ ] Time-locked transfer approval
- [ ] Transfer execution after lock period
- [ ] Raise dispute
- [ ] Vote on dispute
- [ ] Resolve dispute
- [ ] View ownership history
- [ ] View encumbrance certificate
- [ ] Check verification expiry
- [ ] Download documents
- [ ] Verify document authenticity

## Research Angles

Each feature addresses a specific research angle:

1. **Immutable Land Provenance Chain** - Complete ownership tracking
2. **Time-Bound Security Mechanisms** - Fraud prevention through delays
3. **Blockchain-Based Transparent Dispute Arbitration** - Decentralized resolution
4. **Temporary Land Rights Management** - Lease without ownership transfer
5. **Versioned Document Management** - Audit trail for all documents
6. **Smart Contract-Enforced Zoning Regulations** - Automated compliance
7. **Automated Legal Certificate Generation** - Blockchain-verified certificates
8. **Time-Bound Verification Lifecycle** - Prevents stale data
9. **Automated Regulatory Fee Assessment** - Transparent fee calculation

## Next Steps

1. Test all features thoroughly
2. Adjust time-lock periods for production
3. Configure fee rates based on jurisdiction
4. Set up zoning rules for different locations
5. Add more document types as needed
6. Implement notification system for expiries
7. Add dispute escalation mechanisms
8. Integrate with external payment systems for fees

## Notes

- All features maintain backward compatibility
- Existing workflow remains unchanged
- New features are additive, not disruptive
- Time-lock can be adjusted via admin functions
- Fee calculation can be customized per jurisdiction
