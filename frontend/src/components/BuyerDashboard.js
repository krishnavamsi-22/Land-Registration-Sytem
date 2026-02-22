import React, { useState, useEffect } from 'react';
import { 
  getMarketplaceLands, 
  placeOffer,
  getOwnerLands,
  getLandOffers,
  getStatusText,
  getLandUseTypeText,
  LAND_STATUS,
  getAllLands,
  getTimeLockInfo
} from '../blockchain';
import EnhancedLandFeatures from './EnhancedLandFeatures';
import NegotiationChat from './NegotiationChat';
import NegotiationList from './NegotiationList';
import TimeLockTransfer from './TimeLockTransfer';
import LandImageDisplay from './LandImageDisplay';
import io from 'socket.io-client';
import { toast } from 'react-toastify';

const BuyerDashboard = ({ account }) => {
  const [marketplaceLands, setMarketplaceLands] = useState([]);
  const [ownedLands, setOwnedLands] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Offer state
  const [offerAmount, setOfferAmount] = useState('');
  const [selectedLandForOffer, setSelectedLandForOffer] = useState(null);
  const [landsWithOffers, setLandsWithOffers] = useState(new Set());
  
  // Document verification state
  const [verificationFile, setVerificationFile] = useState(null);
  const [expectedHash, setExpectedHash] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [selectedLandDetails, setSelectedLandDetails] = useState(null);
  
  // Negotiation state
  const [activeNegotiation, setActiveNegotiation] = useState(null);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (account) {
      console.log('BuyerDashboard - Current account:', account);
      loadMarketplaceData();
      
      // Initialize socket
      const newSocket = io('http://localhost:5000');
      setSocket(newSocket);
      newSocket.emit('join', account);
      
      // Listen for negotiation closed events
      newSocket.on('negotiationClosed', ({ negotiationId, reason }) => {
        if (reason === 'Land transaction completed') {
          toast.success('Negotiations closed - Transaction completed');
          setActiveNegotiation(null);
        }
      });
      
      return () => newSocket.close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account]);

  const loadMarketplaceData = async () => {
    try {
      setLoading(true);
      
      // Load marketplace lands (FOR_SALE status only)
      const marketplace = await getMarketplaceLands();
      setMarketplaceLands(marketplace);
      
      // Load owned lands - Show all lands owned by buyer
      const allOwnedLands = await getOwnerLands(account);
      
      // Also get lands in TRANSFER_PENDING or OWNERSHIP_TRANSFERRED where buyer is the new owner
      const allLands = await getAllLands();
      const pendingTransferLands = allLands.filter(land => 
        land.status === LAND_STATUS.TRANSFER_PENDING || land.status === LAND_STATUS.OWNERSHIP_TRANSFERRED
      );
      
      // Check time lock info for pending transfers to find buyer's lands
      const buyerPendingLands = [];
      for (const land of pendingTransferLands) {
        try {
          const timeLockInfo = await getTimeLockInfo(land.id);
          if (timeLockInfo && timeLockInfo.to.toLowerCase() === account.toLowerCase()) {
            buyerPendingLands.push(land);
          }
        } catch (error) {
          console.log('No time lock for land', land.id);
        }
      }
      
      // Combine owned lands and pending transfer lands
      const combinedLands = [...allOwnedLands, ...buyerPendingLands];
      // Remove duplicates based on land ID
      const uniqueLands = combinedLands.filter((land, index, self) =>
        index === self.findIndex((l) => l.id === land.id)
      );
      setOwnedLands(uniqueLands);
      
      // Check which lands already have offers from this account
      const landsWithUserOffers = new Set();
      for (const land of marketplace) {
        const offers = await getLandOffers(land.id);
        const hasUserOffer = offers.some(offer => 
          offer.buyer.toLowerCase() === account.toLowerCase() && offer.isActive
        );
        if (hasUserOffer) {
          landsWithUserOffers.add(land.id);
        }
      }
      setLandsWithOffers(landsWithUserOffers);
      
    } catch (error) {
      console.error('Failed to load marketplace data:', error);
      toast.error('Failed to load marketplace data');
    } finally {
      setLoading(false);
    }
  };

  const handlePlaceOffer = async (landId) => {
    if (!offerAmount) {
      toast.error('Please enter an offer amount');
      return;
    }

    try {
      setLoading(true);
      
      await placeOffer(landId, parseFloat(offerAmount));
      
      toast.success('Offer placed successfully!');
      setOfferAmount('');
      setSelectedLandForOffer(null);
      
      // Add this land to the set of lands with offers
      setLandsWithOffers(prev => new Set([...prev, landId]));
      
      await loadMarketplaceData();
    } catch (error) {
      toast.error(`Failed to place offer: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadDocument = async (documentHash) => {
    try {
      toast.info('Looking up document...');
      
      // Get filename from hash
      const response = await fetch(`http://localhost:5000/file/${documentHash}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Document not found');
      }
      
      const fileInfo = await response.json();
      
      // Download the file
      const downloadUrl = `http://localhost:5000/download/${fileInfo.filename}`;
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileInfo.originalName || 'land-document';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('Document downloaded successfully!');
      
    } catch (error) {
      console.error('Download error:', error);
      toast.error(`Download failed: ${error.message}`);
    }
  };

  const handleVerifyDocument = async (e) => {
    e.preventDefault();
    
    if (!verificationFile || !expectedHash) {
      toast.error('Please select a file and enter the expected hash');
      return;
    }

    try {
      setVerifying(true);
      setVerificationResult(null);
      
      const formData = new FormData();
      formData.append('document', verificationFile);
      formData.append('expectedHash', expectedHash);
      
      const response = await fetch('http://localhost:5000/verify-hash', {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) {
        throw new Error('Failed to verify document');
      }
      
      const result = await response.json();
      setVerificationResult(result);
      
    } catch (error) {
      toast.error(`Document verification failed: ${error.message}`);
    } finally {
      setVerifying(false);
    }
  };

  const handleStartNegotiation = (land) => {
    if (!socket) return;
    
    socket.emit('startNegotiation', {
      landId: land.id,
      buyerAddress: account,
      sellerAddress: land.owner
    });

    socket.once('negotiationStarted', ({ negotiationId }) => {
      setActiveNegotiation({
        id: negotiationId,
        landId: land.id,
        otherParty: land.owner
      });
    });
  };

  const handleSelectNegotiation = (negotiation) => {
    const isBuyer = negotiation.buyer_address.toLowerCase() === account.toLowerCase();
    setActiveNegotiation({
      id: negotiation.id,
      landId: negotiation.land_id,
      otherParty: isBuyer ? negotiation.seller_address : negotiation.buyer_address
    });
  };

  return (
    <div className="dashboard">
      <h2>🛒 Buy Land - Marketplace</h2>
      <p className="account-indicator">Connected as: {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : 'Loading...'}</p>

      {/* Active Negotiations */}
      <NegotiationList 
        currentUser={account} 
        onSelectNegotiation={handleSelectNegotiation}
      />

      {/* Negotiation Chat Modal */}
      {activeNegotiation && (
        <NegotiationChat
          negotiationId={activeNegotiation.id}
          landId={activeNegotiation.landId}
          currentUser={account}
          otherParty={activeNegotiation.otherParty}
          onClose={() => setActiveNegotiation(null)}
        />
      )}

      {/* Marketplace Section */}
      <div className="section">
        <h3>Lands for Sale ({marketplaceLands.length})</h3>
        
        {loading && <p>Loading marketplace...</p>}
        
        {marketplaceLands.length === 0 && !loading && (
          <div className="info">
            <p>No lands available for sale at the moment.</p>
          </div>
        )}
        
        <div className="cards-grid">
          {marketplaceLands.map((land) => (
            <div key={land.id} className="card">
              <h4>Land #{land.id}</h4>
              <LandImageDisplay landId={land.id} />
              <div className="card-info">
                <p><strong>Owner:</strong> {land.owner ? `${land.owner.slice(0, 6)}...${land.owner.slice(-4)}` : 'N/A'}</p>
                <p><strong>Location:</strong> {land.location}</p>
                <p><strong>Area:</strong> {land.area} sq ft</p>
                <p><strong>Land Use:</strong> {getLandUseTypeText(land.landUseType)}</p>
                <p><strong>Price:</strong> {land.price} ETH</p>
                <p><strong>Status:</strong> 
                  <span className="status-badge for-sale">
                    {getStatusText(land.status)}
                  </span>
                </p>
                {land.verificationExpiry > 0 && (
                  <p><strong>Verification Valid Until:</strong> {new Date(land.verificationExpiry * 1000).toLocaleDateString()}</p>
                )}
                <p><strong>Document Hash:</strong></p>
                <div className="hash-display">{land.documentHash}</div>
                <button 
                  className="btn secondary" 
                  onClick={() => setSelectedLandDetails(selectedLandDetails === land.id ? null : land.id)}
                  style={{ marginTop: '10px' }}
                >
                  {selectedLandDetails === land.id ? 'Hide Details' : 'View Full Details'}
                </button>
              </div>
              
              {selectedLandDetails === land.id && (
                <EnhancedLandFeatures landId={land.id} currentAccount={account} lands={{ [land.id]: land }} />
              )}
              
              {/* Offer Section */}
              {land.owner.toLowerCase() !== account.toLowerCase() && (
                <div className="offer-section">
                  <button 
                    className="btn secondary" 
                    onClick={() => handleStartNegotiation(land)}
                    style={{ marginBottom: '10px', width: '100%' }}
                  >
                    💬 Start Negotiation
                  </button>
                  {landsWithOffers.has(land.id) ? (
                    <div className="success">
                      <p>✅ You have already placed an offer on this land</p>
                    </div>
                  ) : selectedLandForOffer === land.id ? (
                    <div>
                      <div className="form-group">
                        <input
                          type="number"
                          step="0.01"
                          value={offerAmount}
                          onChange={(e) => setOfferAmount(e.target.value)}
                          placeholder="Offer amount in ETH"
                        />
                      </div>
                      <button 
                        className="btn success" 
                        onClick={() => handlePlaceOffer(land.id)}
                        disabled={loading}
                      >
                        Confirm Offer
                      </button>
                      <button 
                        className="btn secondary" 
                        onClick={() => setSelectedLandForOffer(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button 
                      className="btn" 
                      onClick={() => setSelectedLandForOffer(land.id)}
                    >
                      Place Offer
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Owned Lands Section */}
      {ownedLands.length > 0 && (
        <div className="section">
          <h3>Your Purchased Lands ({ownedLands.length})</h3>
          
          <div className="cards-grid">
            {ownedLands.map((land) => (
              <div key={land.id} className="card">
                <h4>Land #{land.id}</h4>
                <LandImageDisplay landId={land.id} />
                <div className="card-info">
                  <p><strong>Location:</strong> {land.location}</p>
                  <p><strong>Area:</strong> {land.area} sq ft</p>
                  <p><strong>Land Use:</strong> {getLandUseTypeText(land.landUseType)}</p>
                  <p><strong>Status:</strong> 
                    <span className={`status-badge ${getStatusText(land.status).toLowerCase().replace(' ', '-')}`}>
                      {getStatusText(land.status)}
                    </span>
                  </p>
                  <p><strong>Document Hash:</strong></p>
                  <div className="hash-display">{land.documentHash}</div>
                  <button 
                    className="btn secondary" 
                    onClick={() => setSelectedLandDetails(selectedLandDetails === land.id ? null : land.id)}
                    style={{ marginTop: '10px' }}
                  >
                    {selectedLandDetails === land.id ? 'Hide Details' : 'View Full Details'}
                  </button>
                </div>
                
                {selectedLandDetails === land.id && (
                  <EnhancedLandFeatures landId={land.id} currentAccount={account} lands={{ [land.id]: land }} />
                )}
                
                {land.status === LAND_STATUS.OWNERSHIP_TRANSFERRED && (
                  <div className="success">
                    <p>✅ You now own this land! You can download and verify the documents.</p>
                    <button 
                      className="btn success" 
                      onClick={() => handleDownloadDocument(land.documentHash)}
                    >
                      📄 Download Document
                    </button>
                  </div>
                )}
                
                {land.status === LAND_STATUS.TRANSFER_PENDING && (
                  <div className="info">
                    <p>⏳ Transfer in progress - Cooling period active</p>
                    <p>Ownership will be transferred after the cooling period expires.</p>
                    <TimeLockTransfer landId={land.id} onUpdate={loadMarketplaceData} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Document Verification Section */}
      <div className="verification-section">
        <h3>Document Verification</h3>
        <p>Verify the authenticity of land documents using their hash.</p>
        
        <form onSubmit={handleVerifyDocument}>
          <div className="form-group">
            <label htmlFor="expectedHash">Expected Document Hash:</label>
            <input
              type="text"
              id="expectedHash"
              value={expectedHash}
              onChange={(e) => setExpectedHash(e.target.value)}
              placeholder="Enter the document hash from blockchain"
              disabled={verifying}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="verificationFile">Document to Verify:</label>
            <input
              type="file"
              id="verificationFile"
              onChange={(e) => setVerificationFile(e.target.files[0])}
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              disabled={verifying}
            />
          </div>
          
          <button type="submit" className="btn" disabled={verifying || !verificationFile || !expectedHash}>
            {verifying && <span className="loading-spinner"></span>}
            Verify Document
          </button>
        </form>
        
        {verificationResult && (
          <div className={`verification-result ${verificationResult.isValid ? 'valid' : 'invalid'}`}>
            <h4>{verificationResult.isValid ? '✅ Document is Authentic' : '❌ Document is Invalid'}</h4>
            <p>{verificationResult.message}</p>
            <div className="hash-comparison">
              <p><strong>Expected Hash:</strong></p>
              <div className="hash-display">{verificationResult.expectedHash}</div>
              <p><strong>Actual Hash:</strong></p>
              <div className="hash-display">{verificationResult.actualHash}</div>
            </div>
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="info">
        <h4>How to Buy Land:</h4>
        <ol>
          <li>Browse available lands in the marketplace above</li>
          <li>Click "Place Offer" on a land you're interested in</li>
          <li>Enter your offer amount in ETH and confirm</li>
          <li>Wait for the seller to accept your offer</li>
          <li>Once accepted, wait for government approval</li>
          <li>After approval, you'll own the land and can access documents</li>
        </ol>
      </div>

      <div className="info">
        <h4>Document Verification:</h4>
        <p>You can verify any land document's authenticity by:</p>
        <ol>
          <li>Copy the document hash from the land details</li>
          <li>Upload the document file you want to verify</li>
          <li>Click "Verify Document" to check if it matches the blockchain record</li>
        </ol>
      </div>
    </div>
  );
};

export default BuyerDashboard;