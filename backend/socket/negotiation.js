const {
  createNegotiation,
  getNegotiationById,
  getNegotiationByLandAndBuyer,
  getUserNegotiations,
  updateNegotiationStatus,
  updateNegotiationTimestamp,
  createMessage,
  getMessagesByNegotiation,
  markMessagesAsRead,
  getUnreadCount
} = require('../database/queries');

// Helper function to close negotiations for a land
const closeNegotiationsForLand = (io, landId) => {
  const db = require('../database/db');
  const getNegotiationsByLand = db.prepare(`
    SELECT * FROM negotiations WHERE land_id = ? AND status = 'active'
  `);
  const negotiations = getNegotiationsByLand.all(landId);
  
  negotiations.forEach(negotiation => {
    updateNegotiationStatus.run('closed', negotiation.id);
    io.to(negotiation.buyer_address).emit('negotiationClosed', { 
      negotiationId: negotiation.id,
      reason: 'Land transaction completed'
    });
    io.to(negotiation.seller_address).emit('negotiationClosed', { 
      negotiationId: negotiation.id,
      reason: 'Land transaction completed'
    });
  });
};

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Join user's personal room
    socket.on('join', (userAddress) => {
      socket.join(userAddress.toLowerCase());
      console.log(`User ${userAddress} joined their room`);
    });

    // Start negotiation
    socket.on('startNegotiation', ({ landId, buyerAddress, sellerAddress }) => {
      try {
        const buyer = buyerAddress.toLowerCase();
        const seller = sellerAddress.toLowerCase();

        // Check if negotiation already exists
        const existing = getNegotiationByLandAndBuyer.get(landId, buyer);
        
        if (existing) {
          socket.emit('negotiationStarted', { negotiationId: existing.id, existing: true });
          return;
        }

        // Create new negotiation
        const result = createNegotiation.run(landId, buyer, seller);
        const negotiationId = result.lastInsertRowid;

        // Notify both parties
        io.to(buyer).emit('negotiationStarted', { negotiationId, existing: false });
        io.to(seller).emit('newNegotiation', { negotiationId, landId, buyerAddress: buyer });

        console.log(`Negotiation ${negotiationId} started for land ${landId}`);
      } catch (error) {
        console.error('Error starting negotiation:', error);
        socket.emit('error', { message: 'Failed to start negotiation' });
      }
    });

    // Send message
    socket.on('sendMessage', ({ negotiationId, senderAddress, messageType, content, proposedPrice }) => {
      try {
        const sender = senderAddress.toLowerCase();
        
        // Create message
        createMessage.run(negotiationId, sender, messageType, content, proposedPrice || null);
        
        // Update negotiation timestamp
        updateNegotiationTimestamp.run(negotiationId);

        // Get negotiation details
        const negotiation = getNegotiationById.get(negotiationId);
        
        if (!negotiation) {
          socket.emit('error', { message: 'Negotiation not found' });
          return;
        }

        // Get all messages
        const messages = getMessagesByNegotiation.all(negotiationId);
        const lastMessage = messages[messages.length - 1];

        // Determine recipient
        const recipient = sender === negotiation.buyer_address 
          ? negotiation.seller_address 
          : negotiation.buyer_address;

        // Send to both parties
        io.to(sender).emit('messageReceived', { negotiationId, message: lastMessage });
        io.to(recipient).emit('messageReceived', { negotiationId, message: lastMessage });
        io.to(recipient).emit('newMessage', { negotiationId, landId: negotiation.land_id });

        console.log(`Message sent in negotiation ${negotiationId}`);
      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Get negotiations
    socket.on('getNegotiations', (userAddress) => {
      try {
        const user = userAddress.toLowerCase();
        const negotiations = getUserNegotiations.all(user, user);
        socket.emit('negotiationsList', negotiations);
      } catch (error) {
        console.error('Error getting negotiations:', error);
        socket.emit('error', { message: 'Failed to get negotiations' });
      }
    });

    // Get messages
    socket.on('getMessages', ({ negotiationId, userAddress }) => {
      try {
        const messages = getMessagesByNegotiation.all(negotiationId);
        
        // Mark messages as read
        markMessagesAsRead.run(negotiationId, userAddress.toLowerCase());
        
        socket.emit('messagesList', { negotiationId, messages });
      } catch (error) {
        console.error('Error getting messages:', error);
        socket.emit('error', { message: 'Failed to get messages' });
      }
    });

    // Close negotiation
    socket.on('closeNegotiation', ({ negotiationId, userAddress }) => {
      try {
        updateNegotiationStatus.run('closed', negotiationId);
        
        const negotiation = getNegotiationById.get(negotiationId);
        
        // Notify both parties
        io.to(negotiation.buyer_address).emit('negotiationClosed', { negotiationId });
        io.to(negotiation.seller_address).emit('negotiationClosed', { negotiationId });

        console.log(`Negotiation ${negotiationId} closed`);
      } catch (error) {
        console.error('Error closing negotiation:', error);
        socket.emit('error', { message: 'Failed to close negotiation' });
      }
    });

    // Close negotiations for a land (called after transaction)
    socket.on('closeNegotiationsForLand', ({ landId }) => {
      try {
        closeNegotiationsForLand(io, landId);
        console.log(`All negotiations closed for land ${landId}`);
      } catch (error) {
        console.error('Error closing negotiations for land:', error);
      }
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });
};
