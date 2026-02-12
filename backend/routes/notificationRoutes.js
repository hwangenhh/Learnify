const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notificationController");
const { authRequired } = require("../middleware/authMiddleware");


// Teacher gửi thông báo
router.post("/send", authRequired, notificationController.sendNotification);

// User lấy thông báo của mình
router.get("/my", authRequired, notificationController.getMyNotifications);

// Đếm thông báo chưa đọc
router.get("/unread-count", authRequired, notificationController.getUnreadCount);

// Đánh dấu 1 thông báo đã đọc
router.put("/:id/read", authRequired, notificationController.markAsRead);

// Đánh dấu tất cả đã đọc
router.put("/read-all", authRequired, notificationController.markAllAsRead);

module.exports = router;
