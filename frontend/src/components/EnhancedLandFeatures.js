import React, { useState, useEffect } from 'react';
import {
  getLandHistory,
  getLandDocuments,
  getLeaseInfo,
  getEncumbranceCertificate,
  getTimeLockInfo,
  addDocument,
  raiseDispute,
  getLandUseTypeText,
  LAND_USE_TYPE
} from '../blockchain';

const EnhancedLandFeatures = ({ landId, currentAccount, lands }) => {
  const [activeTab, setActiveTab] = useState('history');
  const [history, setHistory] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [leaseInfo, setLeaseInfo] = useState(null);
  const [encumbrance, setEncumbrance] = useState(null);
  const [timeLock, setTimeLock] = useState(null);
  const [newDocHash, setNewDocHash] = useState(null);
  const [newDocType, setNewDocType] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (landId) {
      loadLandData();
    }
  }, [landId]);

  const loadLandData = async () => {
    try {
      const [hist, docs, lease, cert, lock] = await Promise.all([
        getLandHistory(landId),
        getLandDocuments(landId),
        getLeaseInfo(landId),
        getEncumbranceCertificate(landId),
        getTimeLockInfo(landId)
      ]);
      setHistory(hist);
      setDocuments(docs);
      setLeaseInfo(lease);
      setEncumbrance(cert);
      setTimeLock(lock);
    } catch (error) {
      console.error('Error loading land data:', error);
    }
  };

  const handleAddDocument = async () => {
    if (!newDocHash || !newDocType) {
      alert('Please select a file and enter document type');
      return;
    }

    try {
      setUploading(true);
      
      // Upload file to backend
      const formData = new FormData();
      formData.append('document', newDocHash);
      
      const response = await fetch('http://localhost:5000/upload', {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) {
        throw new Error('Failed to upload document');
      }
      
      const uploadResult = await response.json();
      const documentHash = uploadResult.hash;
      
      console.log('Uploading document with hash:', documentHash);
      
      // Add document hash to blockchain
      await addDocument(landId, documentHash, newDocType);
      
      alert('Document uploaded and added successfully! Refreshing...');
      
      // Clear form
      setNewDocHash(null);
      setNewDocType('');
      
      // Force reload documents
      setTimeout(async () => {
        await loadLandData();
      }, 2000);
      
    } catch (error) {
      console.error('Error adding document:', error);
      alert('Failed to add document: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleRaiseDispute = async () => {
    try {
      await raiseDispute(landId, disputeReason);
      alert('Dispute raised successfully!');
      setDisputeReason('');
      loadLandData();
    } catch (error) {
      alert('Failed to raise dispute: ' + error.message);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.tabs}>
        <button onClick={() => setActiveTab('history')} style={activeTab === 'history' ? styles.activeTab : styles.tab}>
          Ownership History
        </button>
        <button onClick={() => setActiveTab('documents')} style={activeTab === 'documents' ? styles.activeTab : styles.tab}>
          Documents
        </button>
        <button onClick={() => setActiveTab('lease')} style={activeTab === 'lease' ? styles.activeTab : styles.tab}>
          Lease Info
        </button>
        <button onClick={() => setActiveTab('certificate')} style={activeTab === 'certificate' ? styles.activeTab : styles.tab}>
          Encumbrance Certificate
        </button>
        <button onClick={() => setActiveTab('timelock')} style={activeTab === 'timelock' ? styles.activeTab : styles.tab}>
          Transfer Status
        </button>
        <button onClick={() => setActiveTab('dispute')} style={activeTab === 'dispute' ? styles.activeTab : styles.tab}>
          Dispute
        </button>
      </div>

      <div style={styles.content}>
        {activeTab === 'history' && (
          <div>
            <h3>Ownership History</h3>
            {history.length === 0 ? (
              <p>No ownership history available</p>
            ) : (
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Owner</th>
                    <th>Date</th>
                    <th>Price (ETH)</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((record, index) => (
                    <tr key={index}>
                      <td>{record.owner}</td>
                      <td>{new Date(record.timestamp * 1000).toLocaleString()}</td>
                      <td>{record.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'documents' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Land Documents</h3>
              <button onClick={loadLandData} style={styles.refreshButton}>
                🔄 Refresh
              </button>
            </div>
            {currentAccount && currentAccount.toLowerCase() === lands[landId]?.owner?.toLowerCase() && (
              <div style={styles.form}>
                <h4>Add New Document</h4>
                <input
                  type="file"
                  onChange={(e) => setNewDocHash(e.target.files[0])}
                  style={styles.input}
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                />
                <input
                  type="text"
                  placeholder="Document Type (e.g., Survey Report, Tax Receipt)"
                  value={newDocType}
                  onChange={(e) => setNewDocType(e.target.value)}
                  style={styles.input}
                />
                <button onClick={handleAddDocument} style={styles.button} disabled={!newDocHash || !newDocType || uploading}>
                  {uploading ? 'Uploading...' : 'Upload & Add Document'}
                </button>
                <p style={styles.note}>File will be uploaded and hash stored on blockchain</p>
              </div>
            )}
            {documents.length === 0 ? (
              <p>No documents available</p>
            ) : (
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Version</th>
                    <th>Type</th>
                    <th>Hash</th>
                    <th>Upload Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc, index) => (
                    <tr key={index}>
                      <td>{doc.version}</td>
                      <td>{doc.documentType}</td>
                      <td title={doc.documentHash}>{doc.documentHash.substring(0, 20)}...</td>
                      <td>{new Date(doc.uploadTime * 1000).toLocaleString()}</td>
                      <td>
                        {doc.verified ? (
                          <span style={styles.verified}>✓ Verified</span>
                        ) : (
                          <span style={styles.pending}>⏳ Pending</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div style={styles.info}>
              <p><strong>ℹ️ Document Security:</strong></p>
              <ul style={styles.list}>
                <li>All documents are cryptographically hashed</li>
                <li>Hashes stored on blockchain (immutable)</li>
                <li>Files accessible only to land owner</li>
                <li>Government verifies each document for authenticity</li>
                <li>Buyer gets access after successful purchase</li>
                <li>Only verified documents are trusted</li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'lease' && (
          <div>
            <h3>Lease Information</h3>
            {!leaseInfo || !leaseInfo.isActive ? (
              <p>No active lease</p>
            ) : (
              <div style={styles.info}>
                <p><strong>Landlord:</strong> {leaseInfo.landlord}</p>
                <p><strong>Tenant:</strong> {leaseInfo.tenant}</p>
                <p><strong>Monthly Rent:</strong> {leaseInfo.monthlyRent} ETH</p>
                <p><strong>Start Date:</strong> {new Date(leaseInfo.startTime * 1000).toLocaleString()}</p>
                <p><strong>End Date:</strong> {new Date(leaseInfo.endTime * 1000).toLocaleString()}</p>
                <p><strong>Status:</strong> {leaseInfo.isActive ? 'Active' : 'Expired'}</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'certificate' && (
          <div>
            <h3>Encumbrance Certificate</h3>
            {!encumbrance ? (
              <p>Loading certificate...</p>
            ) : (
              <div style={styles.certificate}>
                <h4>Certificate Status</h4>
                <p><strong>Verification Status:</strong> {encumbrance.isVerified ? '✓ Verified' : '✗ Not Verified'}</p>
                <p><strong>Active Disputes:</strong> {encumbrance.hasDisputes ? '⚠ Yes' : '✓ No'}</p>
                <p><strong>Active Lease:</strong> {encumbrance.hasActiveLease ? 'Yes' : 'No'}</p>
                <p><strong>Verification Expiry:</strong> {encumbrance.verificationExpiry > 0 ? new Date(encumbrance.verificationExpiry * 1000).toLocaleDateString() : 'N/A'}</p>
                <div style={encumbrance.hasDisputes || !encumbrance.isVerified ? styles.warning : styles.success}>
                  {encumbrance.hasDisputes || !encumbrance.isVerified ? 
                    '⚠ This land has encumbrances' : 
                    '✓ This land is free from encumbrances'}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'timelock' && (
          <div>
            <h3>Transfer Time-Lock Status</h3>
            {!timeLock || timeLock.landId === 0 ? (
              <p>No pending time-locked transfer</p>
            ) : (
              <div style={styles.info}>
                <p><strong>From:</strong> {timeLock.from}</p>
                <p><strong>To:</strong> {timeLock.to}</p>
                <p><strong>Unlock Time:</strong> {new Date(timeLock.unlockTime * 1000).toLocaleString()}</p>
                <p><strong>Status:</strong> {timeLock.executed ? 'Executed' : 'Pending'}</p>
                {!timeLock.executed && (
                  <p style={styles.warning}>
                    Transfer will be available after {new Date(timeLock.unlockTime * 1000).toLocaleString()}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'dispute' && (
          <div>
            <h3>Raise Dispute</h3>
            <div style={styles.form}>
              <textarea
                placeholder="Describe the reason for dispute..."
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                style={styles.textarea}
                rows="4"
              />
              <button onClick={handleRaiseDispute} style={styles.button}>Raise Dispute</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    marginTop: '20px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    overflow: 'hidden'
  },
  tabs: {
    display: 'flex',
    backgroundColor: '#f5f5f5',
    borderBottom: '1px solid #ddd'
  },
  tab: {
    flex: 1,
    padding: '12px',
    border: 'none',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    fontSize: '14px'
  },
  activeTab: {
    flex: 1,
    padding: '12px',
    border: 'none',
    backgroundColor: '#fff',
    borderBottom: '2px solid #007bff',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold'
  },
  content: {
    padding: '20px'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: '10px'
  },
  form: {
    marginBottom: '20px'
  },
  input: {
    width: '100%',
    padding: '10px',
    marginBottom: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px'
  },
  textarea: {
    width: '100%',
    padding: '10px',
    marginBottom: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px'
  },
  button: {
    padding: '10px 20px',
    backgroundColor: '#007bff',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  },
  info: {
    backgroundColor: '#f9f9f9',
    padding: '15px',
    borderRadius: '4px'
  },
  certificate: {
    backgroundColor: '#f9f9f9',
    padding: '15px',
    borderRadius: '4px'
  },
  success: {
    marginTop: '15px',
    padding: '10px',
    backgroundColor: '#d4edda',
    color: '#155724',
    borderRadius: '4px',
    textAlign: 'center'
  },
  warning: {
    marginTop: '15px',
    padding: '10px',
    backgroundColor: '#fff3cd',
    color: '#856404',
    borderRadius: '4px',
    textAlign: 'center'
  },
  note: {
    fontSize: '12px',
    color: '#666',
    marginTop: '5px',
    fontStyle: 'italic'
  },
  list: {
    textAlign: 'left',
    paddingLeft: '20px',
    margin: '10px 0'
  },
  verified: {
    color: '#28a745',
    fontWeight: 'bold'
  },
  pending: {
    color: '#ffc107',
    fontWeight: 'bold'
  },
  refreshButton: {
    padding: '8px 16px',
    backgroundColor: '#17a2b8',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px'
  }
};

export default EnhancedLandFeatures;
