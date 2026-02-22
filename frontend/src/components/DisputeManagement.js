import React, { useState, useEffect } from 'react';
import { getDispute, voteOnDispute, resolveDispute, getAllLands, LAND_STATUS } from '../blockchain';

const DisputeManagement = ({ onUpdate }) => {
  const [disputes, setDisputes] = useState([]);
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [resolution, setResolution] = useState('');
  const [approved, setApproved] = useState(true);

  useEffect(() => {
    loadDisputes();
  }, []);

  const loadDisputes = async () => {
    try {
      const lands = await getAllLands();
      const disputedLands = lands.filter(land => land.status === LAND_STATUS.DISPUTED);
      
      // In a real implementation, you'd have a way to get all dispute IDs
      // For now, we'll just show disputed lands
      setDisputes(disputedLands);
    } catch (error) {
      console.error('Error loading disputes:', error);
    }
  };

  const handleVote = async (disputeId) => {
    try {
      await voteOnDispute(disputeId);
      alert('Vote recorded successfully!');
      loadDisputes();
      if (onUpdate) onUpdate();
    } catch (error) {
      alert('Failed to vote: ' + error.message);
    }
  };

  const handleResolve = async (disputeId) => {
    try {
      await resolveDispute(disputeId, resolution, approved);
      alert('Dispute resolved successfully!');
      setResolution('');
      setSelectedDispute(null);
      loadDisputes();
      if (onUpdate) onUpdate();
    } catch (error) {
      alert('Failed to resolve dispute: ' + error.message);
    }
  };

  return (
    <div style={styles.container}>
      <h2>Dispute Management</h2>
      
      {disputes.length === 0 ? (
        <p>No active disputes</p>
      ) : (
        <div>
          <h3>Disputed Lands</h3>
          <table style={styles.table}>
            <thead>
              <tr>
                <th>Land ID</th>
                <th>Location</th>
                <th>Owner</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {disputes.map((land) => (
                <tr key={land.id}>
                  <td>{land.id}</td>
                  <td>{land.location}</td>
                  <td>{land.owner.substring(0, 10)}...</td>
                  <td>
                    <button 
                      onClick={() => setSelectedDispute(land)} 
                      style={styles.button}
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedDispute && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <h3>Dispute Details - Land #{selectedDispute.id}</h3>
            <p><strong>Location:</strong> {selectedDispute.location}</p>
            <p><strong>Owner:</strong> {selectedDispute.owner}</p>
            <p><strong>Area:</strong> {selectedDispute.area} sq.m</p>
            
            <div style={styles.section}>
              <h4>Resolve Dispute</h4>
              <textarea
                placeholder="Enter resolution details..."
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                style={styles.textarea}
                rows="4"
              />
              <div style={styles.radioGroup}>
                <label>
                  <input
                    type="radio"
                    checked={approved}
                    onChange={() => setApproved(true)}
                  />
                  Approve (Resolve in favor)
                </label>
                <label>
                  <input
                    type="radio"
                    checked={!approved}
                    onChange={() => setApproved(false)}
                  />
                  Reject (Dismiss dispute)
                </label>
              </div>
              <div style={styles.buttonGroup}>
                <button 
                  onClick={() => handleResolve(selectedDispute.id)} 
                  style={styles.resolveButton}
                >
                  Resolve Dispute
                </button>
                <button 
                  onClick={() => setSelectedDispute(null)} 
                  style={styles.cancelButton}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    padding: '20px'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: '20px'
  },
  button: {
    padding: '8px 16px',
    backgroundColor: '#007bff',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  },
  modal: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: '30px',
    borderRadius: '8px',
    maxWidth: '600px',
    width: '90%',
    maxHeight: '80vh',
    overflow: 'auto'
  },
  section: {
    marginTop: '20px'
  },
  textarea: {
    width: '100%',
    padding: '10px',
    marginBottom: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px'
  },
  radioGroup: {
    marginBottom: '15px'
  },
  buttonGroup: {
    display: 'flex',
    gap: '10px'
  },
  resolveButton: {
    padding: '10px 20px',
    backgroundColor: '#28a745',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  },
  cancelButton: {
    padding: '10px 20px',
    backgroundColor: '#6c757d',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  }
};

export default DisputeManagement;
