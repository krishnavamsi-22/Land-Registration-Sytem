import React, { useState, useEffect } from 'react';
import { 
  getPendingVerificationLands, 
  getAllLands,
  verifyLand, 
  approveTransfer,
  getStatusText,
  getLandUseTypeText,
  LAND_STATUS 
} from '../blockchain';
import DisputeManagement from './DisputeManagement';
import DocumentVerification from './DocumentVerification';

const GovernmentDashboard = ({ account }) => {
  const [pendingLands, setPendingLands] = useState([]);
  const [transferPendingLands, setTransferPendingLands] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [activeTab, setActiveTab] = useState('verification');

  useEffect(() => {
    if (account) {
      loadPendingLands();
    }
  }, [account]);

  const loadPendingLands = async () => {
    try {
      setLoading(true);
      
      // Get pending verification lands
      const pending = await getPendingVerificationLands();
      setPendingLands(pending);
      
      // Get all lands and filter for transfer pending
      const allLands = await getAllLands();
      const transferPending = allLands.filter(land => land.status === LAND_STATUS.TRANSFER_PENDING);
      setTransferPendingLands(transferPending);
      
    } catch (error) {
      console.error('Failed to load pending lands:', error);
      setMessage('Failed to load pending lands');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLand = async (landId) => {
    try {
      setLoading(true);
      setMessage('');
      
      await verifyLand(landId);
      
      setMessage(`Land #${landId} verified successfully!`);
      setMessageType('success');
      
      await loadPendingLands();
    } catch (error) {
      setMessage(`Failed to verify land: ${error.message}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveTransfer = async (landId) => {
    try {
      setLoading(true);
      setMessage('');
      
      await approveTransfer(landId);
      
      setMessage(`Transfer for Land #${landId} approved successfully!`);
      setMessageType('success');
      
      await loadPendingLands();
    } catch (error) {
      setMessage(`Failed to approve transfer: ${error.message}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <h2>Government Dashboard</h2>
      <p>Review and approve land registrations, transfers, and disputes.</p>
      
      <div style={styles.tabs}>
        <button onClick={() => setActiveTab('verification')} style={activeTab === 'verification' ? styles.activeTab : styles.tab}>
          Verification
        </button>
        <button onClick={() => setActiveTab('transfers')} style={activeTab === 'transfers' ? styles.activeTab : styles.tab}>
          Transfers
        </button>
        <button onClick={() => setActiveTab('documents')} style={activeTab === 'documents' ? styles.activeTab : styles.tab}>
          Documents
        </button>
        <button onClick={() => setActiveTab('disputes')} style={activeTab === 'disputes' ? styles.activeTab : styles.tab}>
          Disputes
        </button>
      </div>
      
      {message && (
        <div className={messageType === 'error' ? 'error' : 'success'}>
          {message}
        </div>
      )}

      {activeTab === 'verification' && (
      <div className="section">
        <h3>Lands Pending Verification ({pendingLands.length})</h3>
        
        {loading && <p>Loading pending lands...</p>}
        
        {pendingLands.length === 0 && !loading && (
          <div className="info">
            <p>No lands pending verification at the moment.</p>
          </div>
        )}
        
        <div className="cards-grid">
          {pendingLands.map((land) => (
            <div key={land.id} className="card">
              <h4>Land #{land.id}</h4>
              <div className="card-info">
                <p><strong>Owner:</strong> {land.owner ? `${land.owner.slice(0, 6)}...${land.owner.slice(-4)}` : 'N/A'}</p>
                <p><strong>Location:</strong> {land.location || 'N/A'}</p>
                <p><strong>Area:</strong> {land.area || 0} sq ft</p>
                <p><strong>Land Use:</strong> {getLandUseTypeText(land.landUseType)}</p>
                <p><strong>Fees Paid:</strong> {land.feePaid ? '✓ Yes' : '✗ No'}</p>
                <p><strong>Status:</strong> 
                  <span className="status-badge pending">
                    {getStatusText(land.status)}
                  </span>
                </p>
                <p><strong>Registration Date:</strong> {land.registrationTime ? new Date(land.registrationTime * 1000).toLocaleDateString() : 'N/A'}</p>
                <p><strong>Document Hash:</strong></p>
                <div className="hash-display">{land.documentHash || 'N/A'}</div>
              </div>
              
              <div className="card-actions">
                <button 
                  className="btn success" 
                  onClick={() => handleVerifyLand(land.id)}
                  disabled={loading || !land.feePaid}
                  title={!land.feePaid ? 'Registration fees must be paid first' : ''}
                >
                  {loading && <span className="loading-spinner"></span>}
                  Verify Land
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {activeTab === 'transfers' && (
      <div className="section">
        <h3>Transfers Pending Approval ({transferPendingLands.length})</h3>
        
        {transferPendingLands.length === 0 && !loading && (
          <div className="info">
            <p>No transfers pending approval at the moment.</p>
          </div>
        )}
        
        <div className="cards-grid">
          {transferPendingLands.map((land) => (
            <div key={land.id} className="card">
              <h4>Land #{land.id}</h4>
              <div className="card-info">
                <p><strong>Current Owner:</strong> {land.owner ? `${land.owner.slice(0, 6)}...${land.owner.slice(-4)}` : 'N/A'}</p>
                <p><strong>Buyer:</strong> {land.buyer && land.buyer !== '0x0000000000000000000000000000000000000000' ? `${land.buyer.slice(0, 6)}...${land.buyer.slice(-4)}` : 'N/A'}</p>
                <p><strong>Location:</strong> {land.location || 'N/A'}</p>
                <p><strong>Area:</strong> {land.area || 0} sq ft</p>
                <p><strong>Sale Price:</strong> {land.price || 0} ETH</p>
                <p><strong>Status:</strong> 
                  <span className="status-badge transfer-pending">
                    {getStatusText(land.status)}
                  </span>
                </p>
                <p><strong>Document Hash:</strong></p>
                <div className="hash-display">{land.documentHash || 'N/A'}</div>
              </div>
              
              <div className="card-actions">
                <button 
                  className="btn success" 
                  onClick={() => handleApproveTransfer(land.id)}
                  disabled={loading}
                >
                  {loading && <span className="loading-spinner"></span>}
                  Approve Transfer
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {activeTab === 'documents' && (
        <DocumentVerification onUpdate={loadPendingLands} />
      )}

      {activeTab === 'disputes' && (
        <DisputeManagement onUpdate={loadPendingLands} />
      )}

      {activeTab === 'verification' && (
      <div className="info">
        <h4>Government Employee Responsibilities:</h4>
        <ul>
          <li><strong>Land Verification:</strong> Review land registration documents and verify authenticity before approving</li>
          <li><strong>Transfer Approval:</strong> Ensure all legal requirements are met before approving ownership transfers</li>
          <li><strong>Document Review:</strong> Check document hashes to ensure document integrity</li>
          <li><strong>Due Diligence:</strong> Verify that the land details match official records</li>
          <li><strong>Fee Verification:</strong> Ensure registration fees are paid before verification</li>
        </ul>
      </div>
      )}

      {activeTab === 'verification' && (
      <div className="info">
        <h4>Verification Process:</h4>
        <ol>
          <li>Review the land details and document hash</li>
          <li>Verify the authenticity of the submitted documents</li>
          <li>Check against official land records</li>
          <li>Click "Verify Land" if everything is in order</li>
          <li>The land will then be available for sale by the owner</li>
        </ol>
      </div>
      )}
    </div>
  );
};

const styles = {
  tabs: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    borderBottom: '2px solid #ddd'
  },
  tab: {
    padding: '12px 24px',
    border: 'none',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    fontSize: '16px',
    borderBottom: '2px solid transparent'
  },
  activeTab: {
    padding: '12px 24px',
    border: 'none',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    fontSize: '16px',
    borderBottom: '2px solid #007bff',
    fontWeight: 'bold',
    color: '#007bff'
  }
};

export default GovernmentDashboard;