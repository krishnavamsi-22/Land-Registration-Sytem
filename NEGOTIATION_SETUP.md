# Negotiation System Installation Guide

## Overview
This guide will help you install and set up the real-time negotiation system for the Land Registry application.

## Backend Dependencies

### Step 1: Install Backend Packages

Navigate to the backend directory and install the required packages:

```bash
cd backend
npm install better-sqlite3 socket.io
```

### Dependencies Installed:
- **better-sqlite3** (^9.2.0): SQLite database for storing negotiations and messages
- **socket.io** (^4.6.0): Real-time WebSocket communication

## Frontend Dependencies

### Step 2: Install Frontend Packages

Navigate to the frontend directory and install the required packages:

```bash
cd frontend
npm install socket.io-client
```

### Dependencies Installed:
- **socket.io-client** (^4.6.0): WebSocket client for real-time messaging

## Verification

### Step 3: Verify Installation

Check that all packages are installed correctly:

```bash
# In backend directory
npm list better-sqlite3 socket.io

# In frontend directory
npm list socket.io-client
```

## Database Setup

The SQLite database will be automatically created when you start the backend server for the first time. The database file will be located at:

```
backend/negotiations.db
```

## Running the System

### Step 4: Start Backend with Negotiation Support

```bash
cd backend
node server.js
```

You should see:
```
Backend server running on http://localhost:5000
Uploads directory: [path]
Socket.io enabled for real-time negotiations
Database initialized successfully
```

### Step 5: Start Frontend

```bash
cd frontend
npm start
```

## Features Enabled

Once installed, users can:

1. **Start Negotiations**: Buyers can initiate chat with sellers
2. **Real-time Messaging**: Instant message delivery
3. **Price Proposals**: Send and receive price offers in chat
4. **Negotiation History**: View all active negotiations
5. **Notifications**: Get alerts for new messages

## Troubleshooting

### Issue: better-sqlite3 installation fails

**Solution**: Install build tools:

**Windows:**
```bash
npm install --global windows-build-tools
```

**Mac:**
```bash
xcode-select --install
```

**Linux:**
```bash
sudo apt-get install build-essential
```

Then retry:
```bash
npm install better-sqlite3
```

### Issue: Socket connection fails

**Solution**: 
1. Ensure backend is running on port 5000
2. Check CORS settings in server.js
3. Verify firewall isn't blocking port 5000

### Issue: Database not created

**Solution**:
1. Check backend/database/db.js exists
2. Ensure write permissions in backend directory
3. Restart backend server

## File Structure

After installation, your project should have:

```
backend/
├── database/
│   ├── db.js           # Database setup
│   └── queries.js      # SQL queries
├── socket/
│   └── negotiation.js  # Socket.io handlers
├── server.js           # Updated with Socket.io
└── negotiations.db     # Auto-created SQLite database

frontend/
└── src/
    └── components/
        ├── NegotiationChat.js      # Chat interface
        ├── NegotiationChat.css     # Chat styles
        ├── NegotiationList.js      # Negotiations list
        ├── NegotiationList.css     # List styles
        ├── BuyerDashboard.js       # Updated with negotiation
        └── SellerDashboard.js      # Updated with negotiation
```

## Testing the System

1. Open two browser windows with different MetaMask accounts
2. In window 1 (Seller): Register and list a land for sale
3. In window 2 (Buyer): Browse marketplace and click "Start Negotiation"
4. Chat in real-time between both windows
5. Send price proposals and discuss terms
6. Once agreed, place formal offer on blockchain

## Next Steps

- The negotiation system is now fully integrated
- All existing features remain unchanged
- Start using negotiations to facilitate land sales!
