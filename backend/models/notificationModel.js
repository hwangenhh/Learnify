const { pool } = require("../db/connect");

// Tạo thông báo mới
exports.createNotification = async (teacherId, courseId, title, content) => {
    // Nếu courseId = 'all', gửi cho tất cả học viên của giảng viên
    if (courseId === 'all') {
        // Lấy danh sách học viên đã enroll các khóa học của giảng viên này
        const [students] = await pool.query(
            `SELECT DISTINCT e.user_id 
             FROM enrollments e 
             JOIN courses c ON e.course_id = c.id 
             WHERE c.teacher_id = ? AND e.status IN ('active', 'paid', 'completed')`,
            [teacherId]
        );

        // Tạo notification cho từng học viên
        for (const student of students) {
            await pool.query(
                `INSERT INTO notifications (user_id, sender_id, course_id, title, content, type) 
                 VALUES (?, ?, NULL, ?, ?, 'announcement')`,
                [student.user_id, teacherId, title, content]
            );
        }

        return students.length;
    } else {
        // Gửi cho học viên của 1 khóa học cụ thể
        const [students] = await pool.query(
            `SELECT DISTINCT e.user_id 
             FROM enrollments e 
             WHERE e.course_id = ? AND e.status IN ('active', 'paid', 'completed')`,
            [courseId]
        );

        for (const student of students) {
            await pool.query(
                `INSERT INTO notifications (user_id, sender_id, course_id, title, content, type) 
                 VALUES (?, ?, ?, ?, ?, 'announcement')`,
                [student.user_id, teacherId, courseId, title, content]
            );
        }

        return students.length;
    }
};

// Gửi thông báo trực tiếp cho 1 user
exports.sendDirectNotification = async (userId, senderId, title, content, type = 'system', courseId = null) => {
    const [result] = await pool.query(
        `INSERT INTO notifications (user_id, sender_id, title, content, type, course_id) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, senderId, title, content, type, courseId]
    );
    return result.insertId;
};

// Lấy thông báo cho user
exports.getNotificationsByUser = async (userId) => {
    const [notifications] = await pool.query(
        `SELECT n.*, u.full_name as sender_name, c.title as course_title
         FROM notifications n
         LEFT JOIN users u ON n.sender_id = u.id
         LEFT JOIN courses c ON n.course_id = c.id
         WHERE n.user_id = ?
         ORDER BY n.created_at DESC
         LIMIT 50`,
        [userId]
    );
    return notifications;
};

// Đánh dấu đã đọc
exports.markAsRead = async (notificationId, userId) => {
    const [result] = await pool.query(
        `UPDATE notifications SET is_read = 1, read_at = NOW() 
         WHERE id = ? AND user_id = ?`,
        [notificationId, userId]
    );
    return result.affectedRows > 0;
};

// Đánh dấu tất cả đã đọc
exports.markAllAsRead = async (userId) => {
    const [result] = await pool.query(
        `UPDATE notifications SET is_read = 1, read_at = NOW() 
         WHERE user_id = ? AND is_read = 0`,
        [userId]
    );
    return result.affectedRows;
};

// Đếm thông báo chưa đọc
exports.countUnread = async (userId) => {
    const [rows] = await pool.query(
        `SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0`,
        [userId]
    );
    return rows[0].count;
};
