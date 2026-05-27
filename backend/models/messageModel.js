const db = require("../config/db");

const Message = {
  create: async (senderId, receiverId, message, isEncrypted = false) => {
    const [result] = await db.query(
      "INSERT INTO messages (sender_id, receiver_id, message, is_encrypted) VALUES (?, ?, ?, ?)",
      [senderId, receiverId, message, isEncrypted]
    );
    return result;
  },

  findBySenderId: async (senderId) => {
    const [rows] = await db.query(
      "SELECT m.*, u.username as sender_name FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.sender_id = ? ORDER BY m.created_at DESC",
      [senderId]
    );
    return rows;
  },

  findByReceiverIdAndSenderId: async (receiverId, senderId) => {
    const [rows] = await db.query(
      "SELECT m.*, u.username as sender_name FROM messages m JOIN users u ON m.sender_id = u.id WHERE (m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?) ORDER BY m.created_at ASC",
      [senderId, receiverId, receiverId, senderId]
    );
    return rows;
  },

  findAll: async () => {
    const [rows] = await db.query(
      "SELECT m.*, u.username as sender_name FROM messages m JOIN users u ON m.sender_id = u.id ORDER BY m.created_at DESC"
    );
    return rows;
  },

  delete: async (id) => {
    const [result] = await db.query("DELETE FROM messages WHERE id = ?", [id]);
    // Reorganize auto-increment IDs after deletion
    await Message.reorganizeIds();
    return result;
  },

  reorganizeIds: async () => {
    try {
      const [rows] = await db.query("SELECT id FROM messages ORDER BY id ASC");
      let newId = 1;
      
      for (const row of rows) {
        if (row.id !== newId) {
          await db.query("UPDATE messages SET id = ? WHERE id = ?", [newId, row.id]);
        }
        newId++;
      }
      
      // Reset auto-increment
      await db.query("ALTER TABLE messages AUTO_INCREMENT = ?", [newId]);
    } catch (err) {
      console.error("Error reorganizing message IDs:", err);
    }
  }
};

module.exports = Message;
