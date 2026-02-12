const { pool } = require("../db/connect");

// Tạo câu hỏi mới
exports.createQuestion = async (courseId, userId, content) => {
    const [result] = await pool.query(
        "INSERT INTO questions (course_id, user_id, content) VALUES (?, ?, ?)",
        [courseId, userId, content]
    );
    return result.insertId;
};

// Lấy danh sách câu hỏi theo khóa học (kèm câu trả lời và thông tin user)
exports.getQuestionsByCourse = async (courseId) => {
    const [questions] = await pool.query(
        `SELECT q.*, u.full_name 
     FROM questions q 
     JOIN users u ON q.user_id = u.id 
     WHERE q.course_id = ? 
     ORDER BY q.created_at DESC`,
        [courseId]
    );

    // Lấy câu trả lời cho từng câu hỏi
    // Đây là cách đơn giản, tối ưu hơn có thể dùng JOIN hoặc load replies riêng
    for (let q of questions) {
        const [answers] = await pool.query(
            `SELECT a.*, u.full_name, u.role 
       FROM answers a 
       JOIN users u ON a.user_id = u.id 
       WHERE a.question_id = ? 
       ORDER BY a.created_at ASC`,
            [q.id]
        );
        q.answers = answers;
    }

    return questions;
};

// Lấy tất cả câu hỏi để giảng viên có thể trả lời (không giới hạn khóa học)
exports.getQuestionsForTeacher = async () => {
    // Lấy tất cả câu hỏi từ mọi khóa học
    const [questions] = await pool.query(
        `SELECT q.*, c.title as course_title, c.teacher_id, u.full_name as student_name
     FROM questions q
     JOIN courses c ON q.course_id = c.id
     JOIN users u ON q.user_id = u.id
     ORDER BY q.created_at DESC`
    );

    // Lấy câu trả lời cho từng câu hỏi
    for (let q of questions) {
        const [answers] = await pool.query(
            `SELECT a.*, u.full_name, u.role 
       FROM answers a 
       JOIN users u ON a.user_id = u.id 
       WHERE a.question_id = ? 
       ORDER BY a.created_at ASC`,
            [q.id]
        );
        q.answers = answers;
    }

    return questions;
};

// Tạo câu trả lời
exports.createAnswer = async (questionId, userId, content) => {
    const [result] = await pool.query(
        "INSERT INTO answers (question_id, user_id, content) VALUES (?, ?, ?)",
        [questionId, userId, content]
    );
    return result.insertId;
};

// Kiểm tra xem user có phải là giảng viên của khóa học chứa câu hỏi này không
exports.isTeacherOfQuestion = async (questionId, userId) => {
    const [rows] = await pool.query(
        `SELECT c.teacher_id 
     FROM questions q 
     JOIN courses c ON q.course_id = c.id 
     WHERE q.id = ?`,
        [questionId]
    );
    return rows.length > 0 && rows[0].teacher_id == userId;
};

// Lấy thông tin câu trả lời
exports.getAnswerById = async (answerId) => {
    const [rows] = await pool.query("SELECT * FROM answers WHERE id = ?", [answerId]);
    return rows[0];
};

// Cập nhật câu trả lời
exports.updateAnswer = async (answerId, content) => {
    const [result] = await pool.query(
        "UPDATE answers SET content = ? WHERE id = ?",
        [content, answerId]
    );
    return result.affectedRows > 0;
};

// Xóa câu trả lời
exports.deleteAnswer = async (answerId) => {
    const [result] = await pool.query("DELETE FROM answers WHERE id = ?", [answerId]);
    return result.affectedRows > 0;
};
