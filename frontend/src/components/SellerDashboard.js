import React, { useState, useEffect } from 'react';
import { 
  registerLand, 
  getOwnerLands, 
  listLandForSale, 
  getLandOffers, 
  acceptOffer,
  getStatusText,
  getLandUseTypeText,
  LAND_STATUS,
  LAND_USE_TYPE
} from '../blockchain';
import EnhancedLandFeatures from './EnhancedLandFeatures';
import LeaseManagement from './LeaseManagement';
import FeePayment from './FeePayment';
import TimeLockTransfer from './TimeLockTransfer';
import NegotiationChat from './NegotiationChat';
import NegotiationList from './NegotiationList';
import LandImageDisplay from './LandImageDisplay';
import io from 'socket.io-client';
import { toast } from 'react-toastify';

const SellerDashboard = ({ account }) => {
  const [lands, setLands] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Registration form state
  const [location, setLocation] = useState('');
  const [area, setArea] = useState('');
  const [documents, setDocuments] = useState([]);
  const [landImages, setLandImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [registering, setRegistering] = useState(false);
  const [landUseType, setLandUseType] = useState(LAND_USE_TYPE.RESIDENTIAL);
  const [selectedLandDetails, setSelectedLandDetails] = useState(null);
  
  // Sale form state
  const [salePrice, setSalePrice] = useState('');
  const [selectedLandForSale, setSelectedLandForSale] = useState(null);
  
  // Offers state
  const [landOffers, setLandOffers] = useState({});
  
  // Negotiation state
  const [activeNegotiation, setActiveNegotiation] = useState(null);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (account) {
      console.log('SellerDashboard - Current account:', account);
      loadOwnerLands();
      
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

  const loadOwnerLands = async () => {
    try {
      setLoading(true);
      console.log('Loading lands for account:', account);
      const ownerLands = await getOwnerLands(account);
      console.log('Owner lands result:', ownerLands);
      setLands(ownerLands);
      
      // Load offers for lands that are for sale
      const offersData = {};
      for (const land of ownerLands) {
        if (land.status === LAND_STATUS.FOR_SALE || land.status === LAND_STATUS.TRANSFER_PENDING) {
          const offers = await getLandOffers(land.id);
          offersData[land.id] = offers;
        }
      }
      setLandOffers(offersData);
    } catch (error) {
      console.error('Failed to load lands:', error);
      toast.error('Failed to load your lands');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setDocuments(files);
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setLandImages(files);
    
    // Create previews for all images
    const previews = [];
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        previews.push(reader.result);
        if (previews.length === files.length) {
          setImagePreviews([...previews]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRegisterLand = async (e) => {
    e.preventDefault();
    
    if (!location || !area || documents.length === 0) {
      toast.error('Please fill all fields and upload at least one document');
      return;
    }

    try {
      setRegistering(true);
      toast.info('Uploading documents...');
      
      // Upload all documents and get their hashes
      const documentHashes = [];
      for (const doc of documents) {
        const formData = new FormData();
        formData.append('document', doc);
        
        const response = await fetch('http://localhost:5000/upload', {
          method: 'POST',
          body: formData
        });
        
        if (!response.ok) {
          throw new Error('Failed to upload document');
        }
        
        const uploadResult = await response.json();
        documentHashes.push(uploadResult.hash);
      }
      
      // Use first document hash for blockchain registration
      const primaryDocumentHash = documentHashes[0];
      console.log('Documents uploaded, primary hash:', primaryDocumentHash);
      
      // Upload all land images if provided
      const imageUrls = [];
      if (landImages.length > 0) {
        toast.info(`Uploading ${landImages.length} images...`);
        for (const image of landImages) {
          const imageFormData = new FormData();
          imageFormData.append('image', image);
          
          const imageResponse = await fetch('http://localhost:5000/upload-image', {
            method: 'POST',
            body: imageFormData
          });
          
          if (imageResponse.ok) {
            const imageResult = await imageResponse.json();
            imageUrls.push({ filename: image.name, url: imageResult.url });
          }
        }
        console.log('Images uploaded:', imageUrls.length);
      }
      
      toast.info('Registering land on blockchain...');
      
      // Register land on blockchain
      const tx = await registerLand(location, parseInt(area), primaryDocumentHash, landUseType);
      console.log('Land registration transaction:', tx);
      
      // Get the land ID from the transaction receipt
      const receipt = await tx.wait();
      const landRegisteredEvent = receipt.logs.find(log => {
        try {
          return log.fragment && log.fragment.name === 'LandRegistered';
        } catch { return false; }
      });
      
      if (landRegisteredEvent) {
        const landId = landRegisteredEvent.args[0];
        
        // Save all image references to database
        for (const imageData of imageUrls) {
          await fetch('http://localhost:5000/save-land-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              landId: landId.toString(),
              imageFilename: imageData.filename,
              imageUrl: imageData.url
            })
          });
        }
      }
      
      toast.success(`Land registered successfully with ${documents.length} document(s) and ${landImages.length} image(s)!`);
      
      // Reset form
      setLocation('');
      setArea('');
      setDocuments([]);
      setLandImages([]);
      setImagePreviews([]);
      setLandUseType(LAND_USE_TYPE.RESIDENTIAL);
      
      // Reload lands
      await loadOwnerLands();
      
    } catch (error) {
      console.error('Land registration error:', error);
      toast.error(`Failed to register land: ${error.message}`);
    } finally {
      setRegistering(false);
    }
  };

  const handleListForSale = async (landId) => {
    if (!salePrice) {
      toast.error('Please enter a sale price');
      return;
    }

    try {
      setLoading(true);
      await listLandForSale(landId, parseFloat(salePrice));
      
      toast.success('Land listed for sale successfully!');
      setSalePrice('');
      setSelectedLandForSale(null);
      
      await loadOwnerLands();
    } catch (error) {
      toast.error(`Failed to list land for sale: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptOffer = async (landId, offerIndex) => {
    try {
      setLoading(true);
      await acceptOffer(landId, offerIndex);
      
      toast.success('Offer accepted! Waiting for government approval for transfer.');
      
      // Close all negotiations for this land
      if (socket) {
        socket.emit('closeNegotiationsForLand', { landId });
      }
      
      await loadOwnerLands();
    } catch (error) {
      toast.error(`Failed to accept offer: ${error.message}`);
    } finally {
      setLoading(false);
    }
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
      <h2>📋 Sell Land - My Registered Lands</h2>
      <p className="account-indicator">Viewing lands for: {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : 'Loading...'}</p>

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

      {/* Land Registration Form */}
      <div className="form-section">
        <h3>Register New Land</h3>
        <form onSubmit={handleRegisterLand}>
          <div className="form-group">
            <label htmlFor="location">Location:</label>
            <input
              type="text"
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Enter land location"
              disabled={registering}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="area">Area (sq ft):</label>
            <input
              type="number"
              id="area"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Enter area in square feet"
              disabled={registering}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="landUseType">Land Use Type:</label>
            <select
              id="landUseType"
              value={landUseType}
              onChange={(e) => setLandUseType(parseInt(e.target.value))}
              disabled={registering}
            >
              <option value={LAND_USE_TYPE.RESIDENTIAL}>Residential</option>
              <option value={LAND_USE_TYPE.COMMERCIAL}>Commercial</option>
              <option value={LAND_USE_TYPE.AGRICULTURAL}>Agricultural</option>
              <option value={LAND_USE_TYPE.INDUSTRIAL}>Industrial</option>
            </select>
          </div>
          
          <div className="form-group">
            <label htmlFor="document">Land Documents:</label>
            <input
              type="file"
              id="document"
              onChange={handleFileChange}
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              disabled={registering}
              multiple
            />
            {documents.length > 0 && (
              <p>Selected: {documents.length} document(s)</p>
            )}
          </div>
          
          <div className="form-group">
            <label htmlFor="landImage">Land Images (Optional):</label>
            <input
              type="file"
              id="landImage"
              onChange={handleImageChange}
              accept="image/*"
              disabled={registering}
              multiple
            />
            {imagePreviews.length > 0 && (
              <div style={{ marginTop: '10px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {imagePreviews.map((preview, index) => (
                  <img 
                    key={index}
                    src={preview} 
                    alt={`Preview ${index + 1}`}
                    style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '8px', border: '2px solid #ddd' }}
                  />
                ))}
                <p style={{ width: '100%', margin: '5px 0 0 0' }}>{landImages.length} image(s) selected</p>
              </div>
            )}
          </div>
          
          <button type="submit" className="btn" disabled={registering}>
            {registering && <span className="loading-spinner"></span>}
            Register Land
          </button>
        </form>
      </div>

      {/* Owned Lands */}
      <div className="lands-section">
        <h3>Your Registered Lands ({lands.length})</h3>
        
        {loading && <p>Loading your lands...</p>}
        
        {lands.length === 0 && !loading && (
          <p>You haven't registered any lands yet. Use the form above to register your first land.</p>
        )}
        
        <div className="cards-grid">
          {lands.map((land) => (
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
                {land.price > 0 && (
                  <p><strong>Listed Price:</strong> {land.price} ETH</p>
                )}
                {land.verificationExpiry > 0 && (
                  <p><strong>Verification Expires:</strong> {new Date(land.verificationExpiry * 1000).toLocaleDateString()}</p>
                )}
                <p><strong>Document Hash:</strong></p>
                <div className="hash-display">{land.documentHash}</div>
                <button 
                  className="btn secondary" 
                  onClick={() => setSelectedLandDetails(selectedLandDetails === land.id ? null : land.id)}
                  style={{ marginTop: '10px' }}
                >
                  {selectedLandDetails === land.id ? 'Hide Details' : 'View Details'}
                </button>
              </div>
              
              {/* Fee Payment */}
              <FeePayment land={land} onUpdate={loadOwnerLands} />
              
              {/* Time-Locked Transfer */}
              <TimeLockTransfer landId={land.id} onUpdate={loadOwnerLands} />
              
              {/* Enhanced Features */}
              {selectedLandDetails === land.id && (
                <EnhancedLandFeatures landId={land.id} currentAccount={account} lands={{ [land.id]: land }} />
              )}
              
              {/* Lease Management */}
              <LeaseManagement land={land} currentAccount={account} onUpdate={loadOwnerLands} />
              
              {/* Actions based on land status */}
              {land.status === LAND_STATUS.VERIFIED && (
                <div className="land-actions">
                  {selectedLandForSale === land.id ? (
                    <div>
                      <div className="form-group">
                        <input
                          type="number"
                          step="0.01"
                          value={salePrice}
                          onChange={(e) => setSalePrice(e.target.value)}
                          placeholder="Price in ETH"
                        />
                      </div>
                      <button 
                        className="btn success" 
                        onClick={() => handleListForSale(land.id)}
                        disabled={loading}
                      >
                        Confirm List for Sale
                      </button>
                      <button 
                        className="btn secondary" 
                        onClick={() => setSelectedLandForSale(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button 
                      className="btn" 
                      onClick={() => setSelectedLandForSale(land.id)}
                    >
                      List for Sale
                    </button>
                  )}
                </div>
              )}
              
              {/* Show offers for lands that are for sale */}
              {(land.status === LAND_STATUS.FOR_SALE || land.status === LAND_STATUS.TRANSFER_PENDING) && landOffers[land.id] && (
                <div className="offers-section">
                  <h5>Offers ({landOffers[land.id].filter(offer => offer.isActive).length})</h5>
                  {landOffers[land.id].filter(offer => offer.isActive).map((offer) => (
                    <div key={offer.index} className="offer-item">
                      <div className="offer-info">
                        <p><strong>Buyer:</strong> {offer.buyer.slice(0, 6)}...{offer.buyer.slice(-4)}</p>
                        <p><strong>Amount:</strong> {offer.amount} ETH</p>
                      </div>
                      {land.status === LAND_STATUS.FOR_SALE && (
                        <div className="offer-actions">
                          <button 
                            className="btn success" 
                            onClick={() => handleAcceptOffer(land.id, offer.index)}
                            disabled={loading}
                          >
                            Accept
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {landOffers[land.id].filter(offer => offer.isActive).length === 0 && (
                    <p>No active offers yet.</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SellerDashboard;