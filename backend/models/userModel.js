const { pool } = require("../db/connect");

async function findByEmail(email) {
  const [rows] = await pool.query(
    "SELECT id, email, password, full_name, role, status FROM users WHERE email = ? AND is_deleted = 0 LIMIT 1",
    [email]
  );
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.query(
    "SELECT id, email, full_name, role FROM users WHERE id = ? AND is_deleted = 0 LIMIT 1",
    [id]
  );
  return rows[0] || null;
}

async function createUser({ fullName, email, password, role = "student" }) {
  const [result] = await pool.query(
    "INSERT INTO users (full_name, email, password, role) VALUES (?,?,?,?)",
    [fullName, email, password, role]
  );
  return result.insertId;
}

async function getTeachersWithCourses() {
  // Lấy danh sách giảng viên với thông tin mở rộng
  const [rows] = await pool.query(`
    SELECT 
      u.id, 
      u.full_name, 
      u.email,
      COUNT(DISTINCT c.id) as total_courses,
      GROUP_CONCAT(DISTINCT c.title ORDER BY c.id SEPARATOR '|||') as course_titles,
      GROUP_CONCAT(DISTINCT c.id ORDER BY c.id SEPARATOR '|||') as course_ids,
      GROUP_CONCAT(DISTINCT c.category_id ORDER BY c.category_id SEPARATOR '|||') as category_ids
    FROM users u
    LEFT JOIN courses c ON u.id = c.teacher_id AND c.status = 'published'
    WHERE u.role = 'teacher' AND u.is_deleted = 0
    GROUP BY u.id, u.full_name, u.email
    ORDER BY u.id
  `);

  // Add mock data in JavaScript layer
  return rows.map(teacher => ({
    ...teacher,
    avatar: null, // Will use default avatar
    bio: null, // Will use default bio text
    // Mock rating (4.0-5.0) - later can calculate from reviews table
    rating: (4.0 + (Math.random() * 1.0)).toFixed(1),
    // Mock specialties based on id - can store in users table later
    specialties: teacher.id % 3 === 0 ? 'Web Development,JavaScript' :
      teacher.id % 3 === 1 ? 'UI/UX Design,Figma' :
        'Digital Marketing,SEO',
    // Mock total students (50-500) - later calculate from enrollments
    total_students: 50 + (teacher.id * 37) % 450
  }));
}

async function updateUserPassword(userId, newPassword) {
  const [result] = await pool.query(
    "UPDATE users SET password = ? WHERE id = ?",
    [newPassword, userId]
  );
  return result;
}

async function updateProfile(userId, { full_name, bio, avatar }) {
  // Xây dựng câu query động tùy theo field nào có dữ liệu
  let fields = [];
  let values = [];

  if (full_name !== undefined) {
    fields.push("full_name = ?");
    values.push(full_name);
  }
  // Nếu sau này database có cột bio/avatar thì uncomment
  /*
  if (bio !== undefined) {
      fields.push("bio = ?");
      values.push(bio);
  }
  if (avatar !== undefined) {
      fields.push("avatar = ?");
      values.push(avatar);
  }
  */

  if (fields.length === 0) return { affectedRows: 0 };

  values.push(userId);
  const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;

  const [result] = await pool.query(sql, values);
  return result;
}

async function getUserProfile(userId) {
  // Loại password khỏi kết quả
  const [rows] = await pool.query(
    "SELECT id, email, full_name, role, created_at, status FROM users WHERE id = ?",
    [userId]
  );
  return rows[0];
}

async function getAllUsers() {
  const [rows] = await pool.query(`
    SELECT id, full_name, email, role, created_at, 
    IFNULL(status, 'active') as status 
    FROM users 
    WHERE is_deleted = 0
    ORDER BY created_at DESC
  `);
  return rows;
}

async function updateUserStatus(userId, status) {
  const [result] = await pool.query(
    "UPDATE users SET status = ? WHERE id = ?",
    [status, userId]
  );
  return result;
}

async function getUserSecrets(userId) {
  const [rows] = await pool.query(
    "SELECT id, password FROM users WHERE id = ?",
    [userId]
  );
  return rows[0];
}

async function updateUserById(id, { full_name, email, role, status, password }) {
  let fields = [];
  let values = [];

  if (full_name !== undefined) {
    fields.push("full_name = ?");
    values.push(full_name);
  }
  if (email !== undefined) {
    fields.push("email = ?");
    values.push(email);
  }
  if (role !== undefined) {
    fields.push("role = ?");
    values.push(role);
  }
  if (status !== undefined) {
    fields.push("status = ?");
    values.push(status);
  }
  if (password !== undefined) {
    fields.push("password = ?");
    values.push(password);
  }

  if (fields.length === 0) return { affectedRows: 0 };

  values.push(id);
  const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;

  const [result] = await pool.query(sql, values);
  return result;
}

async function deleteUserById(id) {
  const [result] = await pool.query(
    "UPDATE users SET is_deleted = 1 WHERE id = ?",
    [id]
  );
  return result;
}

module.exports = { findByEmail, findById, createUser, getTeachersWithCourses, updateUserPassword, getAllUsers, updateUserStatus, updateProfile, getUserProfile, getUserSecrets, updateUserById, deleteUserById };
