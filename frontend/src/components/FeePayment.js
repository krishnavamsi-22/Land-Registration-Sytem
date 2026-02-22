/* eslint-disable no-undef */
import React, { useState } from 'react';
import { payRegistrationFees } from '../blockchain';
import { ethers } from 'ethers';

const FeePayment = ({ land, onUpdate }) => {
  const [paying, setPaying] = useState(false);

  const handlePayFees = async () => {
    try {
      setPaying(true);
      // Calculate total fees in wei (BigInt)
      const totalFeesWei = BigInt(land.stampDuty) + BigInt(land.registrationFee);
      
      await payRegistrationFees(land.id, totalFeesWei);
      alert('Fees paid successfully! Funds transferred to government treasury.');
      if (onUpdate) onUpdate();
    } catch (error) {
      alert('Failed to pay fees: ' + error.message);
    } finally {
      setPaying(false);
    }
  };

  if (!land || land.feePaid) {
    return null;
  }

  // Convert wei to ETH for display
  const stampDutyEth = ethers.formatEther(land.stampDuty);
  const registrationFeeEth = ethers.formatEther(land.registrationFee);
  const totalFeesWei = BigInt(land.stampDuty) + BigInt(land.registrationFee);
  const totalFeesEth = ethers.formatEther(totalFeesWei);

  return (
    <div style={styles.container}>
      <h3>⚠ Registration Fees Required</h3>
      <div style={styles.feeBreakdown}>
        <div style={styles.feeItem}>
          <span>Stamp Duty (6% of property value):</span>
          <strong>{stampDutyEth} ETH</strong>
        </div>
        <div style={styles.feeItem}>
          <span>Registration Fee (1% of property value):</span>
          <strong>{registrationFeeEth} ETH</strong>
        </div>
        <div style={styles.totalFee}>
          <span>Total Amount:</span>
          <strong>{totalFeesEth} ETH</strong>
        </div>
      </div>
      <button 
        onClick={handlePayFees} 
        disabled={paying}
        style={styles.button}
      >
        {paying ? 'Processing Payment...' : 'Pay Registration Fees'}
      </button>
      <p style={styles.note}>
        ✓ Fees will be transferred to government treasury<br/>
        ✓ Payment required before land verification<br/>
        ✓ Transaction will be recorded on blockchain
      </p>
    </div>
  );
};

const styles = {
  container: {
    marginTop: '20px',
    padding: '20px',
    border: '2px solid #ffc107',
    borderRadius: '8px',
    backgroundColor: '#fff3cd'
  },
  feeBreakdown: {
    marginTop: '15px',
    marginBottom: '15px'
  },
  feeItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid #ddd'
  },
  totalFee: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '12px 0',
    fontSize: '18px',
    fontWeight: 'bold',
    borderTop: '2px solid #333',
    marginTop: '10px'
  },
  button: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#28a745',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold'
  },
  note: {
    marginTop: '10px',
    fontSize: '12px',
    color: '#856404',
    textAlign: 'center',
    lineHeight: '1.6'
  }
};

export default FeePayment;
