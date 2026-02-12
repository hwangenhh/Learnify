const { pool } = require("../db/connect");

const ChatMessage = {
  create: async (sessionId, sender, content, meta = null) => {
    const [result] = await pool.execute(
      "INSERT INTO chat_messages (session_id, sender, content, meta) VALUES (?, ?, ?, ?)",
      [sessionId, sender, content, meta ? JSON.stringify(meta) : null]
    );
    return { id: result.insertId, session_id: sessionId, sender, content };
  },

  getBySession: async (sessionId) => {
    const [rows] = await pool.execute(
      "SELECT * FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC",
      [sessionId]
    );
    return rows;
  },
};

module.exports = ChatMessage;
