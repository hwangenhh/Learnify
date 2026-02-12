const { pool } = require("../db/connect");

// Lấy tất cả khóa học (chưa xóa)
// teacherId: nếu có, lấy tất cả khóa học của giảng viên đó (kể cả draft)
exports.getAllCourses = async (excludeUserId = null, teacherId = null) => {
  let sql = "";
  let params = [];

  if (teacherId) {
    // Giảng viên xem khóa học của mình: lấy cả draft + số học viên
    sql = `
      SELECT c.*, 
        (SELECT COUNT(DISTINCT e.user_id) FROM enrollments e WHERE e.course_id = c.id AND e.status IN ('active', 'paid', 'completed')) as student_count
      FROM courses c 
      WHERE c.teacher_id = ? AND c.status != 'deleted'
      ORDER BY c.created_at DESC
    `;
    params.push(teacherId);
  } else {
    // Học viên/Guest: chỉ xem published
    sql = `
      SELECT c.*,
        (SELECT COUNT(DISTINCT e.user_id) FROM enrollments e WHERE e.course_id = c.id AND e.status IN ('active', 'paid', 'completed')) as student_count
      FROM courses c
      WHERE c.status = 'published'
    `;

    if (excludeUserId) {
      sql += " AND c.id NOT IN (SELECT course_id FROM enrollments WHERE user_id = ? AND status IN ('active', 'paid', 'completed'))";
      params.push(excludeUserId);
    }

    sql += " ORDER BY c.created_at DESC";
  }

  const [rows] = await pool.query(sql, params);
  return rows;
};

// Lấy khóa học theo ID
exports.getCourseById = async (id) => {
  const [rows] = await pool.query("SELECT * FROM courses WHERE id = ? AND status != 'deleted'", [id]);
  return rows[0];
};

// Lấy các khóa học nổi bật (dựa trên enrollments và rating)
exports.getFeaturedCourses = async (limit = 6) => {
  const [rows] = await pool.query(`
    SELECT c.*, u.full_name as teacher_name, 
      COUNT(DISTINCT e.id) as students_count, 
      0 as avg_rating,
      0 as review_count
    FROM courses c
    JOIN users u ON c.teacher_id = u.id
    LEFT JOIN enrollments e ON c.id = e.course_id
    -- LEFT JOIN reviews r ON c.id = r.course_id
    WHERE c.status = 'published'
    GROUP BY c.id
    ORDER BY students_count DESC
    LIMIT ?
  `, [limit]);
  return rows;
};

// Lấy khóa học theo category
exports.getCoursesByCategory = async (categoryId) => {
  const [rows] = await pool.query(
    "SELECT * FROM courses WHERE category_id = ? AND status = 'published'",
    [categoryId]
  );
  return rows;
};

// Lấy tất cả khóa học (chưa xóa)

// Thêm khóa học
exports.createCourse = async (course) => {
  const { teacher_id, category_id, title, description, price, status, cover_image } = course;
  try {
    const [result] = await pool.query(
      "INSERT INTO courses (teacher_id, category_id, title, description, price, status, cover_image) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [teacher_id, category_id, title, description, price, status || 'published', cover_image]
    );
    return result;
  } catch (error) {
    throw error;
  }
};

// Cập nhật khóa học
exports.updateCourse = async (id, course) => {
  const { teacher_id, category_id, title, description, price, status, cover_image } = course;
  try {
    const [result] = await pool.query(
      "UPDATE courses SET teacher_id=?, category_id=?, title=?, description=?, price=?, status=COALESCE(?, status), cover_image=? WHERE id=?",
      [teacher_id, category_id, title, description, price, status || null, cover_image, id]
    );
    return result;
  } catch (error) {
    throw error;
  }
};

// Xóa khóa học (Soft Delete)
exports.deleteCourse = async (id) => {
  try {
    // Thay vì DELETE, ta update status = 'deleted'
    const [result] = await pool.query("UPDATE courses SET status = 'deleted' WHERE id = ?", [id]);
    return result;
  } catch (error) {
    throw error;
  }
};
// --- Quản trị viên ---
// Lấy danh sách khóa học cho Admin (có thông tin giảng viên)
exports.getAdminCourses = async () => {
  const [rows] = await pool.query(`
    SELECT c.*, u.full_name as teacher_name, cat.name as category_name 
    FROM courses c
    JOIN users u ON c.teacher_id = u.id
    LEFT JOIN course_categories cat ON c.category_id = cat.id
    WHERE c.status != 'deleted'
    ORDER BY c.id DESC
  `);
  return rows;
};

// Cập nhật trạng thái khóa học (Duyệt/Từ chối)
exports.updateCourseStatus = async (id, status, reason = "") => {
  const [result] = await pool.query(
    "UPDATE courses SET status = ?, rejection_reason = ? WHERE id = ?",
    [status, reason, id]
  );
  return result;
};

// Đếm số lượng học viên đã đăng ký khóa học
exports.countEnrollments = async (courseId) => {
  const [rows] = await pool.query(
    "SELECT COUNT(*) as count FROM enrollments WHERE course_id = ?",
    [courseId]
  );
  return rows[0].count;
};

// Lấy thông tin khóa học bao gồm cả đã xóa (dành cho Admin)
exports.getCourseByIdIncludeDeleted = async (id) => {
  const [rows] = await pool.query("SELECT * FROM courses WHERE id = ?", [id]);
  return rows[0];
};

// Xóa cứng khóa học (Hard Delete - chỉ Admin)
exports.hardDeleteCourse = async (id) => {
  try {
    // Xóa các bản ghi liên quan trước (nếu không có foreign key constraint)
    await pool.query("DELETE FROM lessons WHERE course_id = ?", [id]);
    await pool.query("DELETE FROM enrollments WHERE course_id = ?", [id]);

    // Xóa khóa học
    const [result] = await pool.query("DELETE FROM courses WHERE id = ?", [id]);
    return result;
  } catch (error) {
    throw error;
  }
};

// Soft delete (ẩn khóa học) - cập nhật thêm deleted_at timestamp
exports.softDeleteCourse = async (id) => {
  try {
    const [result] = await pool.query(
      "UPDATE courses SET status = 'deleted', updated_at = NOW() WHERE id = ?",
      [id]
    );
    return result;
  } catch (error) {
    throw error;
  }
};
