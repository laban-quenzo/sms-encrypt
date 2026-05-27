const db = require("../config/db");

const User = {
  create: async (username, hashedPassword, isAdmin = false) => {
    const [result] = await db.query(
      "INSERT INTO users (username, password, is_admin, is_active) VALUES (?, ?, ?, ?)",
      [username, hashedPassword, isAdmin, false]
    );
    return result;
  },

  findByUsername: async (username) => {
    const [rows] = await db.query(
      "SELECT * FROM users WHERE username = ?",
      [username]
    );
    return rows[0]; 
  },

  findById: async (id) => {
    const [rows] = await db.query(
      "SELECT * FROM users WHERE id = ?",
      [id]
    );
    return rows[0];
  },

  findAll: async () => {
    const [rows] = await db.query(
      "SELECT id, username, is_admin, is_active, last_active FROM users"
    );
    return rows;
  },

  findAdminUser: async () => {
    const [rows] = await db.query(
      "SELECT * FROM users WHERE is_admin = true LIMIT 1"
    );
    return rows[0];
  },

  count: async () => {
    const [rows] = await db.query("SELECT COUNT(*) as count FROM users");
    return rows[0].count;
  },

  delete: async (id) => {
    const [result] = await db.query("DELETE FROM users WHERE id = ?", [id]);
    // Reorganize auto-increment IDs after deletion
    await User.reorganizeIds();
    return result;
  },

  reorganizeIds: async () => {
    try {
      const [rows] = await db.query("SELECT id FROM users ORDER BY id ASC");
      let newId = 1;
      
      // Disable foreign key checks temporarily
      await db.query("SET FOREIGN_KEY_CHECKS = 0");
      
      for (const row of rows) {
        if (row.id !== newId) {
          // Update user id in users table
          await db.query("UPDATE users SET id = ? WHERE id = ?", [newId, row.id]);
          // Update foreign keys in messages table
          await db.query("UPDATE messages SET sender_id = ? WHERE sender_id = ?", [newId, row.id]);
          await db.query("UPDATE messages SET receiver_id = ? WHERE receiver_id = ?", [newId, row.id]);
        }
        newId++;
      }
      
      // Re-enable foreign key checks
      await db.query("SET FOREIGN_KEY_CHECKS = 1");
      
      // Reset auto-increment
      await db.query("ALTER TABLE users AUTO_INCREMENT = ?", [newId]);
    } catch (err) {
      console.error("Error reorganizing user IDs:", err);
    }
  },

  setActive: async (id) => {
    const [result] = await db.query(
      "UPDATE users SET is_active = true, last_active = NOW() WHERE id = ?",
      [id]
    );
    return result;
  },

  setInactive: async (id) => {
    const [result] = await db.query(
      "UPDATE users SET is_active = false WHERE id = ?",
      [id]
    );
    return result;
  },

  saveRefreshToken: async (id, refreshToken) => {
    const [result] = await db.query(
      "UPDATE users SET refresh_token = ? WHERE id = ?",
      [refreshToken, id]
    );
    return result;
  },

  getRefreshToken: async (id) => {
    const [rows] = await db.query(
      "SELECT refresh_token FROM users WHERE id = ?",
      [id]
    );
    return rows[0]?.refresh_token;
  }
};

module.exports = User;
