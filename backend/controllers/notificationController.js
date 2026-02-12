const Notification = require("../models/notificationModel");

// Gửi thông báo (Teacher)
exports.sendNotification = async (req, res) => {
    try {
        const { courseId, title, content } = req.body;
        const teacherId = req.user.sub; // Từ JWT token

        if (!title || !content) {
            return res.status(400).json({ message: "Tiêu đề và nội dung là bắt buộc" });
        }

        const count = await Notification.createNotification(teacherId, courseId, title, content);

        res.json({
            message: `Đã gửi thông báo đến ${count} học viên`,
            recipientCount: count
        });
    } catch (err) {
        console.error("❌ sendNotification error:", err);
        res.status(500).json({ message: "Lỗi khi gửi thông báo", error: err.message });
    }
};

// Lấy thông báo của user
exports.getMyNotifications = async (req, res) => {
    try {
        const userId = req.user.sub;
        const notifications = await Notification.getNotificationsByUser(userId);
        res.json(notifications);
    } catch (err) {
        console.error("❌ getMyNotifications error:", err);
        res.status(500).json({ message: "Lỗi khi lấy thông báo" });
    }
};

// Đánh dấu đã đọc
exports.markAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.sub;

        const success = await Notification.markAsRead(id, userId);
        if (success) {
            res.json({ message: "Đã đánh dấu đã đọc" });
        } else {
            res.status(404).json({ message: "Không tìm thấy thông báo" });
        }
    } catch (err) {
        console.error("❌ markAsRead error:", err);
        res.status(500).json({ message: "Lỗi khi cập nhật" });
    }
};

// Đánh dấu tất cả đã đọc
exports.markAllAsRead = async (req, res) => {
    try {
        const userId = req.user.sub;
        const count = await Notification.markAllAsRead(userId);
        res.json({ message: `Đã đánh dấu ${count} thông báo đã đọc` });
    } catch (err) {
        console.error("❌ markAllAsRead error:", err);
        res.status(500).json({ message: "Lỗi khi cập nhật" });
    }
};

// Đếm thông báo chưa đọc
exports.getUnreadCount = async (req, res) => {
    try {
        const userId = req.user.sub;
        const count = await Notification.countUnread(userId);
        res.json({ count });
    } catch (err) {
        console.error("❌ getUnreadCount error:", err);
        res.status(500).json({ message: "Lỗi khi đếm thông báo" });
    }
};
