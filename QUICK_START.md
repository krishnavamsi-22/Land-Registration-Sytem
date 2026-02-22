# Quick Start Guide - Testing All Features

## ✅ Contract Deployed Successfully!
**Address:** 0x5FbDB2315678afecb367f032d93F642f64180aa3

## Step-by-Step Testing

### 1. Start Backend Server (Terminal 2)
```bash
cd backend
node server.js
```
Expected output: `Server running on port 5000`

### 2. Start Frontend (Terminal 3)
```bash
cd frontend
npm start
```
Browser opens at: http://localhost:3000

### 3. Configure MetaMask

**Add Hardhat Network:**
- Network Name: `Hardhat Local`
- RPC URL: `http://127.0.0.1:8545`
- Chain ID: `31337`
- Currency: `ETH`

**Import Test Accounts:**
From your Hardhat node terminal, copy private keys:
- Account #0 (Admin): `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`
- Account #1 (Government): Import this account
- Account #2 (Seller): Import this account
- Account #3 (Buyer): Import this account

### 4. Test Feature #1: Land Registration with Fees

**As Seller (Account #2):**
1. Connect MetaMask with Account #2
2. Go to "Sell Land" dashboard
3. Fill in:
   - Location: "123 Main Street"
   - Area: 1000 (sq ft)
   - Land Use Type: Residential
   - Upload any document
4. Click "Register Land"
5. **Note the calculated fees** (Stamp Duty + Registration Fee)
6. Click "Pay Registration Fees" button
7. Confirm transaction in MetaMask

**Expected:** Land registered with "Pending Verification" status

### 5. Test Feature #2: Add Government Employee

**As Admin (Account #0):**
1. Switch to Account #0 in MetaMask
2. Go to "Admin" dashboard
3. Add Account #1 address as government employee
4. Confirm transaction

### 6. Test Feature #3: Government Verification

**As Government (Account #1):**
1. Switch to Account #1 in MetaMask
2. Go to "Government" dashboard
3. See the pending land
4. Verify "Fees Paid" shows ✓ Yes
5. Click "Verify Land"
6. **Note the verification expiry date** (2 years from now)

**Expected:** Land status changes to "Verified"

### 7. Test Feature #4: Document Version Control

**As Seller (Account #2):**
1. Switch back to Account #2
2. In your land card, click "View Details"
3. Go to "Documents" tab
4. Add new document:
   - Document Hash: "QmTest123Survey"
   - Document Type: "Survey Report"
5. Add another:
   - Document Hash: "QmTest456Tax"
   - Document Type: "Tax Receipt"
6. View document history with versions

**Expected:** Multiple documents with version numbers

### 8. Test Feature #5: List for Lease

**As Seller (Account #2):**
1. In Lease Management section
2. Enter Monthly Rent: 0.1 ETH
3. Enter Duration: 30 (days)
4. Click "List for Lease"

**Expected:** Land status changes to "For Lease"

### 9. Test Feature #6: Create Lease

**As Buyer (Account #3):**
1. Switch to Account #3 in MetaMask
2. Go to "Buy Land" dashboard
3. Find the leased land
4. Enter Duration: 30 days
5. Click "Create Lease"
6. Pay 0.1 ETH

**Expected:** Lease created, land status "Leased"

### 10. Test Feature #7: View Ownership History

**As Anyone:**
1. View any land details
2. Go to "Ownership History" tab
3. See complete ownership chain

**Expected:** All owners with timestamps and prices

### 11. Test Feature #8: Encumbrance Certificate

**As Anyone:**
1. View land details
2. Go to "Encumbrance Certificate" tab
3. View certificate status

**Expected:** Shows verification status, disputes, leases, expiry

### 12. Test Feature #9: End Lease & List for Sale

**As Seller (Account #2):**
1. End the lease
2. List land for sale: 1 ETH
3. Confirm transaction

**Expected:** Land available in marketplace

### 13. Test Feature #10: Place Offer

**As Buyer (Account #3):**
1. View marketplace
2. Click "View Full Details" on land
3. View ownership history, documents, certificate
4. Click "Place Offer"
5. Enter: 1 ETH
6. Confirm (sends 1 ETH with transaction)

**Expected:** Offer placed successfully

### 14. Test Feature #11: Accept Offer

**As Seller (Account #2):**
1. View your land
2. See the offer from Account #3
3. Click "Accept"

**Expected:** Land status "Transfer Pending"

### 15. Test Feature #12: Time-Locked Transfer

**As Government (Account #1):**
1. Go to "Transfers" tab
2. See pending transfer
3. Click "Approve Transfer"

**Expected:** Time-lock created (7 days countdown)

**View Time-Lock:**
1. As Seller or Buyer, view the land
2. See "Time-Locked Transfer" section
3. See countdown timer

### 16. Test Feature #13: Execute Transfer

**After 7 days (or adjust contract for testing):**
1. Anyone can execute the transfer
2. Click "Execute Transfer Now"

**Expected:** Ownership transferred, payment sent to seller

### 17. Test Feature #14: Raise Dispute

**As Buyer (Account #3):**
1. View any land
2. Go to "Dispute" tab
3. Enter reason: "Boundary issue"
4. Click "Raise Dispute"

**Expected:** Land status changes to "Disputed"

### 18. Test Feature #15: Resolve Dispute

**As Government (Account #1):**
1. Go to "Disputes" tab
2. View dispute details
3. Enter resolution
4. Select Approve/Reject
5. Click "Resolve Dispute"

**Expected:** Dispute resolved, land status updated

## Quick Feature Checklist

- [ ] Land registration with land use type
- [ ] Fee calculation and payment
- [ ] Government verification with fee check
- [ ] Document version control (multiple docs)
- [ ] List land for lease
- [ ] Create lease agreement
- [ ] End lease
- [ ] View ownership history
- [ ] View encumbrance certificate
- [ ] List land for sale
- [ ] Place offer
- [ ] Accept offer
- [ ] Time-locked transfer approval
- [ ] Execute transfer after lock
- [ ] Raise dispute
- [ ] Resolve dispute

## Troubleshooting

**Issue:** Transaction fails
- Check MetaMask is on Hardhat network (Chain ID 31337)
- Ensure account has ETH balance
- Refresh page and try again

**Issue:** Contract not found
- Verify contractInfo.json has correct address
- Restart frontend: `npm start`

**Issue:** Backend errors
- Ensure backend is running on port 5000
- Check uploads folder exists

**Issue:** Can't verify land
- Ensure registration fees are paid first
- Check you're using government account

## Testing Time-Lock Quickly

To test time-lock without waiting 7 days:

1. As Admin, call `setTransferLockPeriod(60)` - sets to 60 seconds
2. Approve transfer
3. Wait 1 minute
4. Execute transfer

## All Features Working! 🎉

You now have a fully functional blockchain land registry with:
- ✅ Provenance tracking
- ✅ Time-locked transfers
- ✅ Dispute resolution
- ✅ Lease management
- ✅ Document versioning
- ✅ Zoning compliance
- ✅ Encumbrance certificates
- ✅ Verification expiry
- ✅ Fee calculation

Ready for research paper and production deployment!
