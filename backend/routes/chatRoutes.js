const express = require("express");
const router = express.Router();
const chatController = require("../controllers/chatController");

// Phiên chat
router.post("/sessions", chatController.startSession);   // tạo phiên chat
router.get("/sessions/user/:user_id", chatController.getUserSessions); // lấy danh sách phiên chat của user
router.put("/sessions/:session_id/end", chatController.endSession); // kết thúc phiên chat

// Tin nhắn
router.post("/messages", chatController.sendMessage);  // gửi tin nhắn
router.get("/messages/:session_id", chatController.getMessages); // lấy lịch sử chat

module.exports = router;
