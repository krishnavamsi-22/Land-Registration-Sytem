const db = require('./db');

// Negotiation queries
const createNegotiation = db.prepare(`
  INSERT INTO negotiations (land_id, buyer_address, seller_address)
  VALUES (?, ?, ?)
`);

const getNegotiationById = db.prepare(`
  SELECT * FROM negotiations WHERE id = ?
`);

const getNegotiationByLandAndBuyer = db.prepare(`
  SELECT * FROM negotiations 
  WHERE land_id = ? AND buyer_address = ? AND status = 'active'
`);

const getUserNegotiations = db.prepare(`
  SELECT * FROM negotiations 
  WHERE (buyer_address = ? OR seller_address = ?) AND status = 'active'
  ORDER BY updated_at DESC
`);

const updateNegotiationStatus = db.prepare(`
  UPDATE negotiations SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
`);

const updateNegotiationTimestamp = db.prepare(`
  UPDATE negotiations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?
`);

// Message queries
const createMessage = db.prepare(`
  INSERT INTO messages (negotiation_id, sender_address, message_type, content, proposed_price)
  VALUES (?, ?, ?, ?, ?)
`);

const getMessagesByNegotiation = db.prepare(`
  SELECT * FROM messages WHERE negotiation_id = ? ORDER BY timestamp ASC
`);

const markMessagesAsRead = db.prepare(`
  UPDATE messages SET is_read = 1 
  WHERE negotiation_id = ? AND sender_address != ? AND is_read = 0
`);

const getUnreadCount = db.prepare(`
  SELECT COUNT(*) as count FROM messages 
  WHERE negotiation_id = ? AND sender_address != ? AND is_read = 0
`);

// Land image queries
const saveLandImage = db.prepare(`
  INSERT INTO land_images (land_id, image_filename, image_url)
  VALUES (?, ?, ?)
`);

const getLandImages = db.prepare(`
  SELECT * FROM land_images WHERE land_id = ? ORDER BY uploaded_at DESC
`);

module.exports = {
  createNegotiation,
  getNegotiationById,
  getNegotiationByLandAndBuyer,
  getUserNegotiations,
  updateNegotiationStatus,
  updateNegotiationTimestamp,
  createMessage,
  getMessagesByNegotiation,
  markMessagesAsRead,
  getUnreadCount,
  saveLandImage,
  getLandImages
};
