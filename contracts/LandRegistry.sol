// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract LandRegistry {
    // Land status enum
    enum LandStatus {
        PENDING_VERIFICATION,
        VERIFIED,
        FOR_SALE,
        FOR_LEASE,
        LEASED,
        TRANSFER_PENDING,
        OWNERSHIP_TRANSFERRED,
        DISPUTED
    }

    // Land use type enum
    enum LandUseType {
        RESIDENTIAL,
        COMMERCIAL,
        AGRICULTURAL,
        INDUSTRIAL
    }

    // Dispute status enum
    enum DisputeStatus {
        OPEN,
        UNDER_REVIEW,
        RESOLVED,
        REJECTED
    }

    // Land structure
    struct Land {
        uint256 id;
        address owner;
        string location;
        uint256 area;
        string documentHash;
        LandStatus status;
        uint256 price;
        address buyer;
        uint256 registrationTime;
        LandUseType landUseType;
        uint256 verificationExpiry;
        uint256 stampDuty;
        uint256 registrationFee;
        bool feePaid;
    }

    // Ownership history structure
    struct OwnershipRecord {
        address owner;
        uint256 timestamp;
        uint256 price;
    }

    // Document structure
    struct Document {
        string documentHash;
        string documentType;
        uint256 uploadTime;
        uint256 version;
        bool verified;
        address verifiedBy;
        uint256 verificationTime;
    }

    // Lease structure
    struct Lease {
        uint256 landId;
        address landlord;
        address tenant;
        uint256 monthlyRent;
        uint256 startTime;
        uint256 endTime;
        bool isActive;
    }

    // Dispute structure
    struct Dispute {
        uint256 id;
        uint256 landId;
        address claimant;
        string reason;
        uint256 timestamp;
        DisputeStatus status;
        address[] governmentVotes;
        string resolution;
    }

    // Time-locked transfer structure
    struct TimeLockTransfer {
        uint256 landId;
        address from;
        address to;
        uint256 unlockTime;
        bool executed;
    }

    // Offer structure
    struct Offer {
        address buyer;
        uint256 amount;
        bool isActive;
    }

    // State variables
    address public admin;
    uint256 public landCounter;
    uint256 public disputeCounter;
    uint256 public verificationValidityPeriod = 730 days; // 2 years
    uint256 public transferLockPeriod = 7 days;
    
    mapping(address => bool) public governmentEmployees;
    mapping(uint256 => Land) public lands;
    mapping(uint256 => Offer[]) public landOffers;
    mapping(address => uint256[]) public ownerLands;
    mapping(uint256 => OwnershipRecord[]) public landHistory;
    mapping(uint256 => Document[]) public landDocuments;
    mapping(uint256 => Lease) public landLeases;
    mapping(uint256 => Dispute) public disputes;
    mapping(uint256 => TimeLockTransfer) public timeLockedTransfers;
    mapping(LandUseType => mapping(string => bool)) public zoningRules;

    // Events
    event LandRegistered(uint256 indexed landId, address indexed owner, string location);
    event LandVerified(uint256 indexed landId, address indexed verifier);
    event LandListedForSale(uint256 indexed landId, uint256 price);
    event OfferPlaced(uint256 indexed landId, address indexed buyer, uint256 amount);
    event OfferAccepted(uint256 indexed landId, address indexed buyer, uint256 amount);
    event OwnershipTransferred(uint256 indexed landId, address indexed from, address indexed to);
    event GovernmentEmployeeAdded(address indexed employee);
    event DocumentAdded(uint256 indexed landId, string documentHash, string documentType);
    event DocumentVerified(uint256 indexed landId, uint256 documentVersion, address indexed verifier);
    event LandListedForLease(uint256 indexed landId, uint256 monthlyRent);
    event LeaseCreated(uint256 indexed landId, address indexed tenant, uint256 duration);
    event LeaseExpired(uint256 indexed landId);
    event DisputeRaised(uint256 indexed disputeId, uint256 indexed landId, address indexed claimant);
    event DisputeResolved(uint256 indexed disputeId, string resolution);
    event VerificationExpired(uint256 indexed landId);
    event FeesPaid(uint256 indexed landId, uint256 stampDuty, uint256 registrationFee);
    event TransferTimeLocked(uint256 indexed landId, uint256 unlockTime);

    // Modifiers
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }

    modifier onlyGovernment() {
        require(governmentEmployees[msg.sender], "Only government employees can perform this action");
        _;
    }

    modifier onlyLandOwner(uint256 _landId) {
        require(lands[_landId].owner == msg.sender, "Only land owner can perform this action");
        _;
    }

    modifier landExists(uint256 _landId) {
        require(_landId > 0 && _landId <= landCounter, "Land does not exist");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    // Admin functions
    function addGovernmentEmployee(address _employee) external onlyAdmin {
        governmentEmployees[_employee] = true;
        emit GovernmentEmployeeAdded(_employee);
    }

    function removeGovernmentEmployee(address _employee) external onlyAdmin {
        governmentEmployees[_employee] = false;
    }

    // Land registration
    function registerLand(
        string memory _location,
        uint256 _area,
        string memory _documentHash,
        LandUseType _landUseType
    ) external {
        landCounter++;
        
        (uint256 stampDuty, uint256 regFee) = calculateFees(_area, 0);
        
        lands[landCounter] = Land({
            id: landCounter,
            owner: msg.sender,
            location: _location,
            area: _area,
            documentHash: _documentHash,
            status: LandStatus.PENDING_VERIFICATION,
            price: 0,
            buyer: address(0),
            registrationTime: block.timestamp,
            landUseType: _landUseType,
            verificationExpiry: 0,
            stampDuty: stampDuty,
            registrationFee: regFee,
            feePaid: false
        });

        ownerLands[msg.sender].push(landCounter);
        landHistory[landCounter].push(OwnershipRecord(msg.sender, block.timestamp, 0));
        landDocuments[landCounter].push(Document(_documentHash, "Initial Deed", block.timestamp, 1, false, address(0), 0));
        
        emit LandRegistered(landCounter, msg.sender, _location);
    }

    // Government verification
    function verifyLand(uint256 _landId) external onlyGovernment landExists(_landId) {
        require(lands[_landId].status == LandStatus.PENDING_VERIFICATION, "Land is not pending verification");
        require(lands[_landId].feePaid, "Registration fees not paid");
        
        lands[_landId].status = LandStatus.VERIFIED;
        lands[_landId].verificationExpiry = block.timestamp + verificationValidityPeriod;
        emit LandVerified(_landId, msg.sender);
    }

    // List land for sale
    function listLandForSale(uint256 _landId, uint256 _price) external onlyLandOwner(_landId) landExists(_landId) {
        require(lands[_landId].status == LandStatus.VERIFIED, "Land must be verified first");
        require(block.timestamp < lands[_landId].verificationExpiry, "Verification expired");
        require(_price > 0, "Price must be greater than 0");
        require(!hasActiveDispute(_landId), "Land has active dispute");
        
        lands[_landId].status = LandStatus.FOR_SALE;
        lands[_landId].price = _price;
        
        emit LandListedForSale(_landId, _price);
    }

    // Place offer
    function placeOffer(uint256 _landId) external payable landExists(_landId) {
        require(lands[_landId].status == LandStatus.FOR_SALE, "Land is not for sale");
        require(msg.value > 0, "Offer amount must be greater than 0");
        require(msg.sender != lands[_landId].owner, "Owner cannot place offer on own land");

        landOffers[_landId].push(Offer({
            buyer: msg.sender,
            amount: msg.value,
            isActive: true
        }));

        emit OfferPlaced(_landId, msg.sender, msg.value);
    }

    // Accept offer
    function acceptOffer(uint256 _landId, uint256 _offerIndex) external onlyLandOwner(_landId) landExists(_landId) {
        require(lands[_landId].status == LandStatus.FOR_SALE, "Land is not for sale");
        require(_offerIndex < landOffers[_landId].length, "Invalid offer index");
        require(landOffers[_landId][_offerIndex].isActive, "Offer is not active");

        Offer storage offer = landOffers[_landId][_offerIndex];
        lands[_landId].buyer = offer.buyer;
        lands[_landId].status = LandStatus.TRANSFER_PENDING;

        // Deactivate all offers
        for (uint256 i = 0; i < landOffers[_landId].length; i++) {
            landOffers[_landId][i].isActive = false;
        }

        emit OfferAccepted(_landId, offer.buyer, offer.amount);
    }

    // Government approve transfer (with time-lock)
    function approveTransfer(uint256 _landId) external onlyGovernment landExists(_landId) {
        require(lands[_landId].status == LandStatus.TRANSFER_PENDING, "Transfer is not pending");
        require(!hasActiveDispute(_landId), "Land has active dispute");
        
        Land storage land = lands[_landId];
        uint256 unlockTime = block.timestamp + transferLockPeriod;
        
        timeLockedTransfers[_landId] = TimeLockTransfer({
            landId: _landId,
            from: land.owner,
            to: land.buyer,
            unlockTime: unlockTime,
            executed: false
        });
        
        land.status = LandStatus.OWNERSHIP_TRANSFERRED;
        
        emit TransferTimeLocked(_landId, unlockTime);
    }

    // Execute time-locked transfer
    function executeTransfer(uint256 _landId) external landExists(_landId) {
        TimeLockTransfer storage transfer = timeLockedTransfers[_landId];
        require(!transfer.executed, "Transfer already executed");
        require(block.timestamp >= transfer.unlockTime, "Transfer still locked");
        require(!hasActiveDispute(_landId), "Land has active dispute");
        
        Land storage land = lands[_landId];
        address previousOwner = land.owner;
        address newOwner = land.buyer;

        // Transfer ownership
        land.owner = newOwner;
        land.status = LandStatus.VERIFIED;
        land.buyer = address(0);
        uint256 salePrice = land.price;
        land.price = 0;

        // Update owner mappings
        ownerLands[newOwner].push(_landId);
        
        // Remove from previous owner's list
        uint256[] storage prevOwnerLands = ownerLands[previousOwner];
        for (uint256 i = 0; i < prevOwnerLands.length; i++) {
            if (prevOwnerLands[i] == _landId) {
                prevOwnerLands[i] = prevOwnerLands[prevOwnerLands.length - 1];
                prevOwnerLands.pop();
                break;
            }
        }

        // Add to ownership history
        landHistory[_landId].push(OwnershipRecord(newOwner, block.timestamp, salePrice));

        // Transfer payment to previous owner
        uint256 paymentAmount = 0;
        for (uint256 i = 0; i < landOffers[_landId].length; i++) {
            if (landOffers[_landId][i].buyer == newOwner) {
                paymentAmount = landOffers[_landId][i].amount;
                break;
            }
        }

        if (paymentAmount > 0) {
            payable(previousOwner).transfer(paymentAmount);
        }

        transfer.executed = true;
        emit OwnershipTransferred(_landId, previousOwner, newOwner);
    }

    // View functions
    function getLand(uint256 _landId) external view landExists(_landId) returns (Land memory) {
        return lands[_landId];
    }

    function getLandOffers(uint256 _landId) external view landExists(_landId) returns (Offer[] memory) {
        return landOffers[_landId];
    }

    function getOwnerLands(address _owner) external view returns (uint256[] memory) {
        return ownerLands[_owner];
    }

    function getAllLands() external view returns (Land[] memory) {
        Land[] memory allLands = new Land[](landCounter);
        for (uint256 i = 1; i <= landCounter; i++) {
            allLands[i - 1] = lands[i];
        }
        return allLands;
    }

    function getPendingVerificationLands() external view returns (Land[] memory) {
        uint256 count = 0;
        for (uint256 i = 1; i <= landCounter; i++) {
            if (lands[i].status == LandStatus.PENDING_VERIFICATION) {
                count++;
            }
        }

        Land[] memory pendingLands = new Land[](count);
        uint256 index = 0;
        for (uint256 i = 1; i <= landCounter; i++) {
            if (lands[i].status == LandStatus.PENDING_VERIFICATION) {
                pendingLands[index] = lands[i];
                index++;
            }
        }
        return pendingLands;
    }

    function getMarketplaceLands() external view returns (Land[] memory) {
        uint256 count = 0;
        for (uint256 i = 1; i <= landCounter; i++) {
            if (lands[i].status == LandStatus.FOR_SALE) {
                count++;
            }
        }

        Land[] memory marketplaceLands = new Land[](count);
        uint256 index = 0;
        for (uint256 i = 1; i <= landCounter; i++) {
            if (lands[i].status == LandStatus.FOR_SALE) {
                marketplaceLands[index] = lands[i];
                index++;
            }
        }
        return marketplaceLands;
    }

    function isGovernmentEmployee(address _address) external view returns (bool) {
        return governmentEmployees[_address];
    }

    function isAdmin(address _address) external view returns (bool) {
        return _address == admin;
    }

    // Add document to land
    function addDocument(uint256 _landId, string memory _documentHash, string memory _documentType) 
        external onlyLandOwner(_landId) landExists(_landId) {
        uint256 version = landDocuments[_landId].length + 1;
        landDocuments[_landId].push(Document(_documentHash, _documentType, block.timestamp, version, false, address(0), 0));
        emit DocumentAdded(_landId, _documentHash, _documentType);
    }

    // Verify document (government only)
    function verifyDocument(uint256 _landId, uint256 _documentIndex) 
        external onlyGovernment landExists(_landId) {
        require(_documentIndex < landDocuments[_landId].length, "Invalid document index");
        Document storage doc = landDocuments[_landId][_documentIndex];
        require(!doc.verified, "Document already verified");
        
        doc.verified = true;
        doc.verifiedBy = msg.sender;
        doc.verificationTime = block.timestamp;
        
        emit DocumentVerified(_landId, doc.version, msg.sender);
    }

    // List land for lease
    function listLandForLease(uint256 _landId, uint256 _monthlyRent, uint256 /* _duration */) 
        external onlyLandOwner(_landId) landExists(_landId) {
        require(lands[_landId].status == LandStatus.VERIFIED, "Land must be verified");
        require(block.timestamp < lands[_landId].verificationExpiry, "Verification expired");
        require(_monthlyRent > 0, "Rent must be greater than 0");
        
        lands[_landId].status = LandStatus.FOR_LEASE;
        lands[_landId].price = _monthlyRent;
        emit LandListedForLease(_landId, _monthlyRent);
    }

    // Create lease
    function createLease(uint256 _landId, uint256 _duration) external payable landExists(_landId) {
        require(lands[_landId].status == LandStatus.FOR_LEASE, "Land not available for lease");
        require(msg.value >= lands[_landId].price, "Insufficient rent payment");
        
        landLeases[_landId] = Lease({
            landId: _landId,
            landlord: lands[_landId].owner,
            tenant: msg.sender,
            monthlyRent: lands[_landId].price,
            startTime: block.timestamp,
            endTime: block.timestamp + _duration,
            isActive: true
        });
        
        lands[_landId].status = LandStatus.LEASED;
        payable(lands[_landId].owner).transfer(msg.value);
        emit LeaseCreated(_landId, msg.sender, _duration);
    }

    // End lease
    function endLease(uint256 _landId) external landExists(_landId) {
        Lease storage lease = landLeases[_landId];
        require(lease.isActive, "No active lease");
        require(block.timestamp >= lease.endTime || msg.sender == lease.landlord, "Lease not expired");
        
        lease.isActive = false;
        lands[_landId].status = LandStatus.VERIFIED;
        emit LeaseExpired(_landId);
    }

    // Raise dispute
    function raiseDispute(uint256 _landId, string memory _reason) external landExists(_landId) {
        require(!hasActiveDispute(_landId), "Dispute already exists");
        
        disputeCounter++;
        disputes[disputeCounter] = Dispute({
            id: disputeCounter,
            landId: _landId,
            claimant: msg.sender,
            reason: _reason,
            timestamp: block.timestamp,
            status: DisputeStatus.OPEN,
            governmentVotes: new address[](0),
            resolution: ""
        });
        
        lands[_landId].status = LandStatus.DISPUTED;
        emit DisputeRaised(disputeCounter, _landId, msg.sender);
    }

    // Vote on dispute
    function voteOnDispute(uint256 _disputeId) external onlyGovernment {
        Dispute storage dispute = disputes[_disputeId];
        require(dispute.status == DisputeStatus.OPEN || dispute.status == DisputeStatus.UNDER_REVIEW, "Dispute not open");
        
        dispute.governmentVotes.push(msg.sender);
        dispute.status = DisputeStatus.UNDER_REVIEW;
    }

    // Resolve dispute
    function resolveDispute(uint256 _disputeId, string memory _resolution, bool _approved) 
        external onlyGovernment {
        Dispute storage dispute = disputes[_disputeId];
        require(dispute.status == DisputeStatus.UNDER_REVIEW, "Dispute not under review");
        
        dispute.resolution = _resolution;
        dispute.status = _approved ? DisputeStatus.RESOLVED : DisputeStatus.REJECTED;
        
        if (_approved) {
            lands[dispute.landId].status = LandStatus.VERIFIED;
        } else {
            lands[dispute.landId].status = LandStatus.VERIFIED;
        }
        
        emit DisputeResolved(_disputeId, _resolution);
    }

    // Pay registration fees
    function payRegistrationFees(uint256 _landId) external payable onlyLandOwner(_landId) landExists(_landId) {
        Land storage land = lands[_landId];
        require(!land.feePaid, "Fees already paid");
        
        uint256 totalFees = land.stampDuty + land.registrationFee;
        require(msg.value >= totalFees, "Insufficient fee payment");
        
        land.feePaid = true;
        
        // Transfer fees to admin (government treasury)
        payable(admin).transfer(msg.value);
        
        emit FeesPaid(_landId, land.stampDuty, land.registrationFee);
    }

    // Calculate fees (realistic Indian land registration rates)
    function calculateFees(uint256 _area, uint256 _value) public pure returns (uint256 stampDuty, uint256 registrationFee) {
        // Stamp Duty: 5-7% of property value (using 6% average)
        // If value is 0 (not provided), estimate based on area: 1000 wei per sq.m
        uint256 propertyValue = _value > 0 ? _value : _area * 1000;
        
        // Stamp Duty: 6% of property value
        stampDuty = (propertyValue * 6) / 100;
        
        // Registration Fee: 1% of property value (capped at reasonable amount)
        registrationFee = (propertyValue * 1) / 100;
        
        // Minimum fees to prevent zero fees
        if (stampDuty < 1000) stampDuty = 1000;
        if (registrationFee < 100) registrationFee = 100;
    }

    // Check if land has active dispute
    function hasActiveDispute(uint256 _landId) public view returns (bool) {
        for (uint256 i = 1; i <= disputeCounter; i++) {
            if (disputes[i].landId == _landId && 
                (disputes[i].status == DisputeStatus.OPEN || disputes[i].status == DisputeStatus.UNDER_REVIEW)) {
                return true;
            }
        }
        return false;
    }

    // Check verification expiry
    function checkVerificationExpiry(uint256 _landId) external landExists(_landId) {
        Land storage land = lands[_landId];
        if (land.verificationExpiry > 0 && block.timestamp >= land.verificationExpiry) {
            land.status = LandStatus.PENDING_VERIFICATION;
            land.verificationExpiry = 0;
            emit VerificationExpired(_landId);
        }
    }

    // Get land history
    function getLandHistory(uint256 _landId) external view landExists(_landId) returns (OwnershipRecord[] memory) {
        return landHistory[_landId];
    }

    // Get land documents
    function getLandDocuments(uint256 _landId) external view landExists(_landId) returns (Document[] memory) {
        return landDocuments[_landId];
    }

    // Get lease info
    function getLeaseInfo(uint256 _landId) external view landExists(_landId) returns (Lease memory) {
        return landLeases[_landId];
    }

    // Get dispute info
    function getDispute(uint256 _disputeId) external view returns (Dispute memory) {
        return disputes[_disputeId];
    }

    // Get encumbrance certificate data
    function getEncumbranceCertificate(uint256 _landId) external view landExists(_landId) 
        returns (bool hasDisputes, bool hasActiveLease, bool isVerified, uint256 verificationExpiry) {
        hasDisputes = hasActiveDispute(_landId);
        hasActiveLease = landLeases[_landId].isActive;
        
        // Land is considered verified if it's in any of these states
        LandStatus status = lands[_landId].status;
        isVerified = (status == LandStatus.VERIFIED || 
                     status == LandStatus.FOR_SALE || 
                     status == LandStatus.FOR_LEASE || 
                     status == LandStatus.LEASED || 
                     status == LandStatus.TRANSFER_PENDING ||
                     status == LandStatus.OWNERSHIP_TRANSFERRED);
        
        verificationExpiry = lands[_landId].verificationExpiry;
    }

    // Get time-locked transfer info
    function getTimeLockInfo(uint256 _landId) external view landExists(_landId) returns (TimeLockTransfer memory) {
        return timeLockedTransfers[_landId];
    }

    // Set zoning rules (admin only)
    function setZoningRule(LandUseType _landUseType, string memory _location, bool _allowed) external onlyAdmin {
        zoningRules[_landUseType][_location] = _allowed;
    }

    // Update verification validity period
    function setVerificationPeriod(uint256 _days) external onlyAdmin {
        verificationValidityPeriod = _days * 1 days;
    }

    // Update transfer lock period
    function setTransferLockPeriod(uint256 _days) external onlyAdmin {
        transferLockPeriod = _days * 1 days;
    }
}