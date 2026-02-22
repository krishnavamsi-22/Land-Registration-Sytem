import { ethers } from 'ethers';
import contractInfo from './contractInfo.json';
import { processLandData } from './utils/landDataProcessor';

// Contract configuration
export const CONTRACT_ADDRESS = contractInfo.address;
export const CONTRACT_ABI = contractInfo.abi;
export const CHAIN_ID = 31337; // Hardhat local network

// Initialize provider and contract
let provider = null;
let signer = null;
let contract = null;

// Connect to MetaMask
export const connectWallet = async () => {
  try {
    if (!window.ethereum) {
      throw new Error('MetaMask is not installed');
    }

    // Request account access
    await window.ethereum.request({ method: 'eth_requestAccounts' });
    
    // Create provider and signer
    provider = new ethers.BrowserProvider(window.ethereum);
    signer = await provider.getSigner();
    
    // Create contract instance
    contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
    
    // Get current account
    const address = await signer.getAddress();
    
    // Check if we're on the correct network
    const network = await provider.getNetwork();
    if (Number(network.chainId) !== CHAIN_ID) {
      throw new Error(`Please switch to Hardhat network (Chain ID: ${CHAIN_ID})`);
    }
    
    console.log('Wallet connected:', address);
    return address;
    
  } catch (error) {
    console.error('Wallet connection failed:', error);
    throw error;
  }
};

// Get current account
export const getCurrentAccount = async () => {
  try {
    if (!window.ethereum) return null;
    
    const accounts = await window.ethereum.request({ method: 'eth_accounts' });
    return accounts[0] || null;
  } catch (error) {
    console.error('Failed to get current account:', error);
    return null;
  }
};

// Get user roles
export const getUserRoles = async (address) => {
  try {
    if (!contract) {
      await connectWallet();
    }
    
    const isAdmin = await contract.isAdmin(address);
    const isGovernment = await contract.isGovernmentEmployee(address);
    
    return {
      isAdmin,
      isGovernment,
      isSeller: false, // Will be determined by owned lands
      isBuyer: true // Anyone can be a buyer
    };
  } catch (error) {
    console.error('Failed to get user roles:', error);
    return { isAdmin: false, isGovernment: false, isSeller: false, isBuyer: true };
  }
};

// Contract interaction functions
export const addGovernmentEmployee = async (employeeAddress) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    
    const tx = await contract.addGovernmentEmployee(employeeAddress);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to add government employee:', error);
    throw error;
  }
};

export const registerLand = async (location, area, documentHash, landUseType = 0) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    
    const tx = await contract.registerLand(location, area, documentHash, landUseType);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to register land:', error);
    throw error;
  }
};

export const verifyLand = async (landId) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    
    const tx = await contract.verifyLand(landId);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to verify land:', error);
    throw error;
  }
};

export const listLandForSale = async (landId, price) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    
    const priceInWei = ethers.parseEther(price.toString());
    const tx = await contract.listLandForSale(landId, priceInWei);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to list land for sale:', error);
    throw error;
  }
};

export const placeOffer = async (landId, offerAmount) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    
    const offerInWei = ethers.parseEther(offerAmount.toString());
    const tx = await contract.placeOffer(landId, { value: offerInWei });
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to place offer:', error);
    throw error;
  }
};

export const acceptOffer = async (landId, offerIndex) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    
    const tx = await contract.acceptOffer(landId, offerIndex);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to accept offer:', error);
    throw error;
  }
};

export const approveTransfer = async (landId) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    
    const tx = await contract.approveTransfer(landId);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to approve transfer:', error);
    throw error;
  }
};

// View functions
export const getAllLands = async () => {
  try {
    if (!contract) {
      await connectWallet();
    }
    
    const lands = await contract.getAllLands();
    console.log('Raw getAllLands data:', lands);
    const processedLands = lands.map(land => processLandData(land));
    console.log('Processed getAllLands:', processedLands);
    return processedLands;
  } catch (error) {
    console.error('Failed to get all lands:', error);
    return [];
  }
};

export const getOwnerLands = async (ownerAddress) => {
  try {
    if (!contract) {
      await connectWallet();
    }
    
    const landIds = await contract.getOwnerLands(ownerAddress);
    console.log('Land IDs for owner:', landIds);
    const lands = [];
    
    for (const landId of landIds) {
      const land = await contract.getLand(landId);
      console.log('Raw land data:', land);
      lands.push(processLandData(land));
    }
    
    console.log('Processed lands:', lands);
    return lands;
  } catch (error) {
    console.error('Failed to get owner lands:', error);
    return [];
  }
};

export const getPendingVerificationLands = async () => {
  try {
    if (!contract) {
      await connectWallet();
    }
    
    const lands = await contract.getPendingVerificationLands();
    console.log('Raw pending lands:', lands);
    return lands.map(land => processLandData(land));
  } catch (error) {
    console.error('Failed to get pending verification lands:', error);
    return [];
  }
};

export const getMarketplaceLands = async () => {
  try {
    if (!contract) {
      await connectWallet();
    }
    
    const lands = await contract.getMarketplaceLands();
    console.log('Raw marketplace lands:', lands);
    return lands.map(land => processLandData(land));
  } catch (error) {
    console.error('Failed to get marketplace lands:', error);
    return [];
  }
};

export const getLandOffers = async (landId) => {
  try {
    if (!contract) {
      await connectWallet();
    }
    
    const offers = await contract.getLandOffers(landId);
    return offers.map((offer, index) => ({
      index,
      buyer: offer[0] || offer.buyer,
      amount: (offer[1] || offer.amount) ? ethers.formatEther(offer[1] || offer.amount) : '0',
      isActive: offer[2] !== undefined ? offer[2] : offer.isActive
    }));
  } catch (error) {
    console.error('Failed to get land offers:', error);
    return [];
  }
};

// Land status constants
export const LAND_STATUS = {
  PENDING_VERIFICATION: 0,
  VERIFIED: 1,
  FOR_SALE: 2,
  FOR_LEASE: 3,
  LEASED: 4,
  TRANSFER_PENDING: 5,
  OWNERSHIP_TRANSFERRED: 6,
  DISPUTED: 7
};

export const LAND_USE_TYPE = {
  RESIDENTIAL: 0,
  COMMERCIAL: 1,
  AGRICULTURAL: 2,
  INDUSTRIAL: 3
};

export const DISPUTE_STATUS = {
  OPEN: 0,
  UNDER_REVIEW: 1,
  RESOLVED: 2,
  REJECTED: 3
};

export const getStatusText = (status) => {
  switch (status) {
    case LAND_STATUS.PENDING_VERIFICATION:
      return 'Pending Verification';
    case LAND_STATUS.VERIFIED:
      return 'Verified';
    case LAND_STATUS.FOR_SALE:
      return 'For Sale';
    case LAND_STATUS.FOR_LEASE:
      return 'For Lease';
    case LAND_STATUS.LEASED:
      return 'Leased';
    case LAND_STATUS.TRANSFER_PENDING:
      return 'Transfer Pending';
    case LAND_STATUS.OWNERSHIP_TRANSFERRED:
      return 'Ownership Transferred';
    case LAND_STATUS.DISPUTED:
      return 'Disputed';
    default:
      return 'Unknown';
  }
};

export const getLandUseTypeText = (type) => {
  switch (type) {
    case LAND_USE_TYPE.RESIDENTIAL: return 'Residential';
    case LAND_USE_TYPE.COMMERCIAL: return 'Commercial';
    case LAND_USE_TYPE.AGRICULTURAL: return 'Agricultural';
    case LAND_USE_TYPE.INDUSTRIAL: return 'Industrial';
    default: return 'Unknown';
  }
};

// New feature functions
export const addDocument = async (landId, documentHash, documentType) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.addDocument(landId, documentHash, documentType);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to add document:', error);
    throw error;
  }
};

export const verifyDocument = async (landId, documentIndex) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.verifyDocument(landId, documentIndex);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to verify document:', error);
    throw error;
  }
};

export const listLandForLease = async (landId, monthlyRent, duration) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    const rentInWei = ethers.parseEther(monthlyRent.toString());
    const tx = await contract.listLandForLease(landId, rentInWei, duration);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to list land for lease:', error);
    throw error;
  }
};

export const createLease = async (landId, duration, rentAmount) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    const rentInWei = ethers.parseEther(rentAmount.toString());
    const tx = await contract.createLease(landId, duration, { value: rentInWei });
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to create lease:', error);
    throw error;
  }
};

export const endLease = async (landId) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.endLease(landId);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to end lease:', error);
    throw error;
  }
};

export const raiseDispute = async (landId, reason) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.raiseDispute(landId, reason);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to raise dispute:', error);
    throw error;
  }
};

export const voteOnDispute = async (disputeId) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.voteOnDispute(disputeId);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to vote on dispute:', error);
    throw error;
  }
};

export const resolveDispute = async (disputeId, resolution, approved) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.resolveDispute(disputeId, resolution, approved);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to resolve dispute:', error);
    throw error;
  }
};

export const payRegistrationFees = async (landId, feeAmount) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.payRegistrationFees(landId, { value: feeAmount });
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to pay registration fees:', error);
    throw error;
  }
};

export const executeTransfer = async (landId) => {
  try {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.executeTransfer(landId);
    await tx.wait();
    return tx;
  } catch (error) {
    console.error('Failed to execute transfer:', error);
    throw error;
  }
};

export const getLandHistory = async (landId) => {
  try {
    if (!contract) await connectWallet();
    const history = await contract.getLandHistory(landId);
    return history.map(record => ({
      owner: record[0] || record.owner,
      timestamp: Number(record[1] || record.timestamp),
      price: (record[2] || record.price) ? ethers.formatEther(record[2] || record.price) : '0'
    }));
  } catch (error) {
    console.error('Failed to get land history:', error);
    return [];
  }
};

export const getLandDocuments = async (landId) => {
  try {
    if (!contract) await connectWallet();
    console.log('Fetching documents for land ID:', landId);
    const docs = await contract.getLandDocuments(landId);
    console.log('Raw documents from contract:', docs);
    const processed = docs.map(doc => ({
      documentHash: doc[0] || doc.documentHash,
      documentType: doc[1] || doc.documentType,
      uploadTime: Number(doc[2] || doc.uploadTime),
      version: Number(doc[3] || doc.version),
      verified: doc[4] !== undefined ? doc[4] : doc.verified,
      verifiedBy: doc[5] || doc.verifiedBy,
      verificationTime: Number(doc[6] || doc.verificationTime)
    }));
    console.log('Processed documents:', processed);
    return processed;
  } catch (error) {
    console.error('Failed to get land documents:', error);
    return [];
  }
};

export const getLeaseInfo = async (landId) => {
  try {
    if (!contract) await connectWallet();
    const lease = await contract.getLeaseInfo(landId);
    return {
      landId: Number(lease[0] || lease.landId),
      landlord: lease[1] || lease.landlord,
      tenant: lease[2] || lease.tenant,
      monthlyRent: (lease[3] || lease.monthlyRent) ? ethers.formatEther(lease[3] || lease.monthlyRent) : '0',
      startTime: Number(lease[4] || lease.startTime),
      endTime: Number(lease[5] || lease.endTime),
      isActive: lease[6] !== undefined ? lease[6] : lease.isActive
    };
  } catch (error) {
    console.error('Failed to get lease info:', error);
    return null;
  }
};

export const getDispute = async (disputeId) => {
  try {
    if (!contract) await connectWallet();
    const dispute = await contract.getDispute(disputeId);
    return {
      id: Number(dispute[0] || dispute.id),
      landId: Number(dispute[1] || dispute.landId),
      claimant: dispute[2] || dispute.claimant,
      reason: dispute[3] || dispute.reason,
      timestamp: Number(dispute[4] || dispute.timestamp),
      status: Number(dispute[5] || dispute.status),
      governmentVotes: dispute[6] || dispute.governmentVotes,
      resolution: dispute[7] || dispute.resolution
    };
  } catch (error) {
    console.error('Failed to get dispute:', error);
    return null;
  }
};

export const getEncumbranceCertificate = async (landId) => {
  try {
    if (!contract) await connectWallet();
    const cert = await contract.getEncumbranceCertificate(landId);
    return {
      hasDisputes: cert[0] !== undefined ? cert[0] : cert.hasDisputes,
      hasActiveLease: cert[1] !== undefined ? cert[1] : cert.hasActiveLease,
      isVerified: cert[2] !== undefined ? cert[2] : cert.isVerified,
      verificationExpiry: Number(cert[3] || cert.verificationExpiry)
    };
  } catch (error) {
    console.error('Failed to get encumbrance certificate:', error);
    return null;
  }
};

export const getTimeLockInfo = async (landId) => {
  try {
    if (!contract) await connectWallet();
    const info = await contract.getTimeLockInfo(landId);
    return {
      landId: Number(info[0] || info.landId),
      from: info[1] || info.from,
      to: info[2] || info.to,
      unlockTime: Number(info[3] || info.unlockTime),
      executed: info[4] !== undefined ? info[4] : info.executed
    };
  } catch (error) {
    console.error('Failed to get time lock info:', error);
    return null;
  }
};

export const calculateFees = async (area, value) => {
  try {
    if (!contract) await connectWallet();
    const fees = await contract.calculateFees(area, value);
    return {
      stampDuty: fees[0] || fees.stampDuty,
      registrationFee: fees[1] || fees.registrationFee,
      total: (fees[0] || fees.stampDuty) + (fees[1] || fees.registrationFee)
    };
  } catch (error) {
    console.error('Failed to calculate fees:', error);
    return { stampDuty: 0n, registrationFee: 0n, total: 0n };
  }
};

// Listen for account changes
export const setupAccountChangeListener = (callback) => {
  if (window.ethereum) {
    window.ethereum.on('accountsChanged', (accounts) => {
      if (accounts.length === 0) {
        callback(null);
      } else {
        callback(accounts[0]);
      }
    });
  }
};