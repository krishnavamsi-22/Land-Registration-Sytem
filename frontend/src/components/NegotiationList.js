import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import './NegotiationList.css';

const NegotiationList = ({ currentUser, onSelectNegotiation }) => {
  const [negotiations, setNegotiations] = useState([]);
  const [newMessages, setNewMessages] = useState({});

  useEffect(() => {
    const newSocket = io('http://localhost:5000');

    newSocket.emit('join', currentUser);
    newSocket.emit('getNegotiations', currentUser);

    newSocket.on('negotiationsList', (negs) => {
      setNegotiations(negs);
    });

    newSocket.on('newNegotiation', ({ negotiationId, landId, buyerAddress }) => {
      newSocket.emit('getNegotiations', currentUser);
    });

    newSocket.on('newMessage', ({ negotiationId }) => {
      setNewMessages(prev => ({ ...prev, [negotiationId]: true }));
    });

    return () => newSocket.close();
  }, [currentUser]);

  const handleSelectNegotiation = (negotiation) => {
    setNewMessages(prev => ({ ...prev, [negotiation.id]: false }));
    onSelectNegotiation(negotiation);
  };

  if (negotiations.length === 0) {
    return null;
  }

  return (
    <div className="negotiation-list-container">
      <h4>💬 Active Negotiations ({negotiations.length})</h4>
      <div className="negotiations-list">
        {negotiations.map((neg) => {
          const isbuyer = neg.buyer_address.toLowerCase() === currentUser.toLowerCase();
          const otherParty = isbuyer ? neg.seller_address : neg.buyer_address;
          
          return (
            <div 
              key={neg.id} 
              className="negotiation-item"
              onClick={() => handleSelectNegotiation(neg)}
            >
              <div className="negotiation-info">
                <div className="negotiation-title">
                  <span className="land-badge">Land #{neg.land_id}</span>
                  {newMessages[neg.id] && <span className="new-badge">New</span>}
                </div>
                <p className="negotiation-party">
                  {isbuyer ? '🛒 Buying from' : '💰 Selling to'}: {otherParty.slice(0, 6)}...{otherParty.slice(-4)}
                </p>
                <p className="negotiation-time">
                  {new Date(neg.updated_at).toLocaleString()}
                </p>
              </div>
              <button className="open-chat-btn">Open Chat</button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default NegotiationList;
