import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import './NegotiationChat.css';

const NegotiationChat = ({ negotiationId, landId, currentUser, otherParty, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [proposedPrice, setProposedPrice] = useState('');
  const [showPriceInput, setShowPriceInput] = useState(false);
  const [socket, setSocket] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    newSocket.emit('join', currentUser);
    newSocket.emit('getMessages', { negotiationId, userAddress: currentUser });

    newSocket.on('messagesList', ({ negotiationId: negId, messages: msgs }) => {
      if (negId === negotiationId) {
        setMessages(msgs);
      }
    });

    newSocket.on('messageReceived', ({ negotiationId: negId, message }) => {
      if (negId === negotiationId) {
        setMessages(prev => [...prev, message]);
      }
    });

    return () => newSocket.close();
  }, [negotiationId, currentUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() && !showPriceInput) return;

    const messageType = showPriceInput ? 'price_proposal' : 'text';
    const content = showPriceInput ? `Proposed price: ${proposedPrice} ETH` : newMessage;

    socket.emit('sendMessage', {
      negotiationId,
      senderAddress: currentUser,
      messageType,
      content,
      proposedPrice: showPriceInput ? proposedPrice : null
    });

    setNewMessage('');
    setProposedPrice('');
    setShowPriceInput(false);
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  return (
    <div className="negotiation-chat-overlay">
      <div className="negotiation-chat-container">
        <div className="chat-header">
          <div>
            <h3>💬 Negotiation - Land #{landId}</h3>
            <p className="chat-subtitle">
              Chatting with: {otherParty.slice(0, 6)}...{otherParty.slice(-4)}
            </p>
          </div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="chat-messages">
          {messages.map((msg, index) => {
            const isCurrentUser = msg.sender_address.toLowerCase() === currentUser.toLowerCase();
            const showDate = index === 0 || 
              formatDate(messages[index - 1].timestamp) !== formatDate(msg.timestamp);

            return (
              <React.Fragment key={msg.id}>
                {showDate && (
                  <div className="date-divider">
                    <span>{formatDate(msg.timestamp)}</span>
                  </div>
                )}
                <div className={`message ${isCurrentUser ? 'sent' : 'received'}`}>
                  <div className="message-content">
                    {msg.message_type === 'price_proposal' && (
                      <div className="price-badge">💰 Price Proposal</div>
                    )}
                    <p>{msg.content}</p>
                    <span className="message-time">{formatTime(msg.timestamp)}</span>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-container">
          {showPriceInput ? (
            <form onSubmit={handleSendMessage} className="price-form">
              <input
                type="number"
                step="0.01"
                value={proposedPrice}
                onChange={(e) => setProposedPrice(e.target.value)}
                placeholder="Enter price in ETH"
                autoFocus
              />
              <button type="submit" className="send-btn" disabled={!proposedPrice}>
                Send Offer
              </button>
              <button 
                type="button" 
                className="cancel-btn" 
                onClick={() => setShowPriceInput(false)}
              >
                Cancel
              </button>
            </form>
          ) : (
            <form onSubmit={handleSendMessage} className="message-form">
              <button
                type="button"
                className="price-btn"
                onClick={() => setShowPriceInput(true)}
                title="Propose a price"
              >
                💰
              </button>
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
              />
              <button type="submit" className="send-btn" disabled={!newMessage.trim()}>
                Send
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default NegotiationChat;
