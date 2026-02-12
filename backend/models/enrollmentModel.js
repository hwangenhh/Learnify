const db = require("../db/connect");

// Lấy danh sách user đã đăng ký theo khóa học
exports.getEnrollmentsByCourse = (courseId) => {
  return db.promise().query(
    "SELECT * FROM enrollments WHERE course_id = ?",
    [courseId]
  );
};

// User đăng ký khóa học
exports.enrollCourse = (userId, courseId) => {
  return db.promise().query(
    "INSERT INTO enrollments (user_id, course_id, status) VALUES (?, ?, 'active')",
    [userId, courseId]
  );
};

// Cập nhật trạng thái (completed, dropped)
exports.updateEnrollmentStatus = (enrollmentId, status) => {
  return db.promise().query(
    "UPDATE enrollments SET status = ? WHERE id = ?",
    [status, enrollmentId]
  );
};

// Kiểm tra user đã đăng ký/thanh toán khóa học chưa
exports.checkUserEnrollment = (userId, courseId) => {
  return db.promise().query(
    "SELECT * FROM enrollments WHERE user_id = ? AND course_id = ? AND status IN ('active', 'paid', 'completed')",
    [userId, courseId]
  );
};

// Lấy tất cả enrollments của user
exports.getEnrollmentsByUser = (userId) => {
  return db.promise().query(
    "SELECT e.*, c.title as course_title, c.thumbnail, c.price FROM enrollments e JOIN courses c ON e.course_id = c.id WHERE e.user_id = ?",
    [userId]
  );
};
