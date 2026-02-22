import React, { useState, useEffect } from 'react';
import { listLandForLease, createLease, endLease, getLeaseInfo, LAND_STATUS } from '../blockchain';

const LeaseManagement = ({ land, currentAccount, onUpdate }) => {
  const [monthlyRent, setMonthlyRent] = useState('');
  const [duration, setDuration] = useState('');
  const [leaseInfo, setLeaseInfo] = useState(null);

  useEffect(() => {
    if (land) {
      loadLeaseInfo();
    }
  }, [land]);

  const loadLeaseInfo = async () => {
    try {
      const info = await getLeaseInfo(land.id);
      setLeaseInfo(info);
    } catch (error) {
      console.error('Error loading lease info:', error);
    }
  };

  const handleListForLease = async () => {
    try {
      const durationInSeconds = parseInt(duration) * 24 * 60 * 60; // Convert days to seconds
      await listLandForLease(land.id, monthlyRent, durationInSeconds);
      alert('Land listed for lease successfully!');
      setMonthlyRent('');
      setDuration('');
      if (onUpdate) onUpdate();
    } catch (error) {
      alert('Failed to list land for lease: ' + error.message);
    }
  };

  const handleCreateLease = async () => {
    try {
      const durationInSeconds = parseInt(duration) * 24 * 60 * 60;
      await createLease(land.id, durationInSeconds, land.price);
      alert('Lease created successfully!');
      if (onUpdate) onUpdate();
    } catch (error) {
      alert('Failed to create lease: ' + error.message);
    }
  };

  const handleEndLease = async () => {
    try {
      await endLease(land.id);
      alert('Lease ended successfully!');
      if (onUpdate) onUpdate();
    } catch (error) {
      alert('Failed to end lease: ' + error.message);
    }
  };

  const isOwner = land && land.owner.toLowerCase() === currentAccount.toLowerCase();
  const isForLease = land && land.status === LAND_STATUS.FOR_LEASE;
  const isLeased = land && land.status === LAND_STATUS.LEASED;

  return (
    <div style={styles.container}>
      <h3>Lease Management</h3>
      
      {isOwner && land.status === LAND_STATUS.VERIFIED && (
        <div style={styles.section}>
          <h4>List Land for Lease</h4>
          <input
            type="number"
            placeholder="Monthly Rent (ETH)"
            value={monthlyRent}
            onChange={(e) => setMonthlyRent(e.target.value)}
            style={styles.input}
          />
          <input
            type="number"
            placeholder="Lease Duration (days)"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            style={styles.input}
          />
          <button onClick={handleListForLease} style={styles.button}>
            List for Lease
          </button>
        </div>
      )}

      {!isOwner && isForLease && (
        <div style={styles.section}>
          <h4>Create Lease</h4>
          <p><strong>Monthly Rent:</strong> {land.price} ETH</p>
          <input
            type="number"
            placeholder="Lease Duration (days)"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            style={styles.input}
          />
          <button onClick={handleCreateLease} style={styles.button}>
            Create Lease
          </button>
        </div>
      )}

      {isLeased && leaseInfo && leaseInfo.isActive && (
        <div style={styles.section}>
          <h4>Active Lease</h4>
          <p><strong>Tenant:</strong> {leaseInfo.tenant}</p>
          <p><strong>Monthly Rent:</strong> {leaseInfo.monthlyRent} ETH</p>
          <p><strong>End Date:</strong> {new Date(leaseInfo.endTime * 1000).toLocaleString()}</p>
          {(isOwner || currentAccount.toLowerCase() === leaseInfo.tenant.toLowerCase()) && (
            <button onClick={handleEndLease} style={styles.button}>
              End Lease
            </button>
          )}
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    marginTop: '20px',
    padding: '20px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    backgroundColor: '#f9f9f9'
  },
  section: {
    marginTop: '15px'
  },
  input: {
    width: '100%',
    padding: '10px',
    marginBottom: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px'
  },
  button: {
    padding: '10px 20px',
    backgroundColor: '#28a745',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  }
};

export default LeaseManagement;
