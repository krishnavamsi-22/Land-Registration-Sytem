# Registration Fee Calculation - Implementation Details

## Overview
The registration fee system has been improved to use realistic Indian land registration rates with proper percentage-based calculations.

## Fee Structure

### Stamp Duty
- **Rate:** 6% of property value
- **Basis:** Market value or estimated value based on area
- **Minimum:** 1000 wei

### Registration Fee
- **Rate:** 1% of property value
- **Basis:** Market value or estimated value based on area
- **Minimum:** 100 wei

## Calculation Formula

```solidity
function calculateFees(uint256 _area, uint256 _value) public pure returns (uint256 stampDuty, uint256 registrationFee) {
    // If value not provided, estimate: 1000 wei per sq.m
    uint256 propertyValue = _value > 0 ? _value : _area * 1000;
    
    // Stamp Duty: 6% of property value
    stampDuty = (propertyValue * 6) / 100;
    
    // Registration Fee: 1% of property value
    registrationFee = (propertyValue * 1) / 100;
    
    // Minimum fees
    if (stampDuty < 1000) stampDuty = 1000;
    if (registrationFee < 100) registrationFee = 100;
}
```

## Payment Flow

### 1. Land Registration
```
User registers land → Fees calculated automatically → Stored in land record
```

### 2. Fee Payment
```
User pays fees → Funds transferred to admin (government treasury) → feePaid flag set to true
```

### 3. Verification
```
Government verifies → Checks feePaid = true → Approves land
```

## Smart Contract Changes

### Land Struct
```solidity
struct Land {
    ...
    uint256 stampDuty;        // Calculated stamp duty in wei
    uint256 registrationFee;  // Calculated registration fee in wei
    bool feePaid;             // Payment status
}
```

### Payment Function
```solidity
function payRegistrationFees(uint256 _landId) external payable {
    require(!land.feePaid, "Fees already paid");
    require(msg.value >= totalFees, "Insufficient payment");
    
    land.feePaid = true;
    payable(admin).transfer(msg.value);  // Transfer to government
    
    emit FeesPaid(_landId, stampDuty, registrationFee);
}
```

## Frontend Implementation

### Fee Display
```javascript
// Fees stored as wei strings for precision
stampDuty: "1000000000000000000"  // 1 ETH in wei
registrationFee: "100000000000000000"  // 0.1 ETH in wei

// Convert to ETH for display
const stampDutyEth = ethers.formatEther(land.stampDuty);
const registrationFeeEth = ethers.formatEther(land.registrationFee);
```

### Payment Process
```javascript
// Calculate total in wei (BigInt)
const totalFeesWei = BigInt(land.stampDuty) + BigInt(land.registrationFee);

// Pay fees
await payRegistrationFees(landId, totalFeesWei);
```

## Example Calculations

### Example 1: Small Residential Land
- **Area:** 1000 sq.m
- **Value:** Not provided (estimated)
- **Estimated Value:** 1000 × 1000 = 1,000,000 wei
- **Stamp Duty:** 1,000,000 × 6% = 60,000 wei
- **Registration Fee:** 1,000,000 × 1% = 10,000 wei
- **Total:** 70,000 wei

### Example 2: Commercial Land with Value
- **Area:** 5000 sq.m
- **Value:** 10,000,000 wei (provided)
- **Stamp Duty:** 10,000,000 × 6% = 600,000 wei
- **Registration Fee:** 10,000,000 × 1% = 100,000 wei
- **Total:** 700,000 wei

### Example 3: Minimum Fee Case
- **Area:** 1 sq.m
- **Value:** Not provided
- **Estimated Value:** 1 × 1000 = 1,000 wei
- **Calculated Stamp Duty:** 1,000 × 6% = 60 wei
- **Applied Stamp Duty:** 1,000 wei (minimum)
- **Calculated Registration Fee:** 1,000 × 1% = 10 wei
- **Applied Registration Fee:** 100 wei (minimum)
- **Total:** 1,100 wei

## Benefits

### 1. Realistic Rates
- Based on actual Indian land registration practices
- 6% stamp duty is average across states
- 1% registration fee is standard

### 2. Automatic Calculation
- No manual fee entry required
- Consistent across all registrations
- Transparent formula

### 3. Government Treasury
- Fees automatically transferred to admin
- Blockchain-recorded transactions
- Transparent fund management

### 4. Verification Enforcement
- Cannot verify without fee payment
- feePaid flag prevents double payment
- Clear payment status

## Testing

### Test Fee Calculation
```javascript
// Test with area only
const fees1 = await calculateFees(1000, 0);
// Expected: stampDuty = 60,000 wei, registrationFee = 10,000 wei

// Test with value
const fees2 = await calculateFees(1000, 5000000);
// Expected: stampDuty = 300,000 wei, registrationFee = 50,000 wei

// Test minimum fees
const fees3 = await calculateFees(1, 0);
// Expected: stampDuty = 1,000 wei, registrationFee = 100 wei
```

### Test Payment
```javascript
// Register land
await registerLand("Location", 1000, "hash", 0);

// Get land details
const land = await getLand(1);
console.log("Stamp Duty:", land.stampDuty);
console.log("Registration Fee:", land.registrationFee);
console.log("Fee Paid:", land.feePaid);  // false

// Pay fees
const total = BigInt(land.stampDuty) + BigInt(land.registrationFee);
await payRegistrationFees(1, { value: total });

// Verify payment
const updatedLand = await getLand(1);
console.log("Fee Paid:", updatedLand.feePaid);  // true
```

## UI Components

### FeePayment Component
- Displays fee breakdown
- Shows percentages (6% and 1%)
- Calculates total automatically
- Handles BigInt conversion
- Shows payment confirmation
- Indicates funds go to government

### Features
- ✓ Clear fee breakdown
- ✓ Percentage display
- ✓ Total calculation
- ✓ Payment button
- ✓ Loading state
- ✓ Success/error messages
- ✓ Government treasury indication

## Security

### Payment Validation
```solidity
require(!land.feePaid, "Fees already paid");
require(msg.value >= totalFees, "Insufficient payment");
```

### Fund Transfer
```solidity
payable(admin).transfer(msg.value);  // Secure transfer to government
```

### Verification Check
```solidity
require(lands[_landId].feePaid, "Registration fees not paid");
```

## Summary

The improved fee calculation system provides:
- ✅ Realistic percentage-based fees (6% + 1%)
- ✅ Automatic calculation on registration
- ✅ Secure payment to government treasury
- ✅ Verification enforcement
- ✅ Transparent blockchain recording
- ✅ Minimum fee protection
- ✅ Clear UI display
- ✅ Proper BigInt handling

All fees are calculated, paid, and recorded on the blockchain with full transparency and security.
