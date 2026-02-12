const { pool } = require("../db/connect");

const ChatSession = {
  create: async (userId, source = "web") => {
    const [result] = await pool.execute(
      "INSERT INTO chat_sessions (user_id, source) VALUES (?, ?)",
      [userId, source]
    );
    return { id: result.insertId, user_id: userId, source };
  },

  findById: async (id) => {
    const [rows] = await pool.execute("SELECT * FROM chat_sessions WHERE id = ?", [id]);
    return rows[0];
  },

  getByUser: async (userId) => {
    const [rows] = await pool.execute(
      "SELECT * FROM chat_sessions WHERE user_id = ? ORDER BY created_at DESC",
      [userId]
    );
    return rows;
  },

  endSession: async (id) => {
    await pool.execute("UPDATE chat_sessions SET ended_at = NOW() WHERE id = ?", [id]);
    return true;
  },
};

module.exports = ChatSession;
