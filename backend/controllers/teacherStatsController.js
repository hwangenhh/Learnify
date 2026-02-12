const { pool } = require('../db/connect');

/**
 * Teacher Stats Controller
 * APIs cho dashboard giảng viên
 */

// Lấy thống kê tổng quan của teacher
exports.getTeacherStats = async (req, res) => {
    try {
        const teacherId = req.user.sub;

        // Tổng số khóa học
        const [coursesResult] = await pool.execute(
            "SELECT COUNT(*) as total FROM courses WHERE teacher_id = ? AND status != 'deleted'",
            [teacherId]
        );

        // Tổng học viên đăng ký (từ tất cả khóa của teacher)
        const [studentsResult] = await pool.execute(`
      SELECT COUNT(DISTINCT e.user_id) as total 
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      WHERE c.teacher_id = ? AND e.status IN ('active', 'paid', 'completed')
    `, [teacherId]);

        // Tổng doanh thu (giả định mỗi enrollment = giá khóa học)
        const [revenueResult] = await pool.execute(`
      SELECT COALESCE(SUM(c.price), 0) as total
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      WHERE c.teacher_id = ? AND e.status IN ('paid', 'completed')
    `, [teacherId]);

        res.json({
            totalCourses: coursesResult[0].total || 0,
            totalStudents: studentsResult[0].total || 0,
            totalRevenue: revenueResult[0].total || 0
        });
    } catch (err) {
        console.error('❌ getTeacherStats error:', err);
        res.status(500).json({ message: 'Lỗi server' });
    }
};

// Lấy danh sách khóa học của teacher với thống kê
exports.getTeacherCourses = async (req, res) => {
    try {
        const teacherId = req.user.sub;

        const [courses] = await pool.execute(`
      SELECT 
        c.id,
        c.title,
        c.price,
        c.status,
        c.cover_image,
        c.created_at,
        COUNT(DISTINCT e.user_id) as student_count,
        COALESCE(SUM(CASE WHEN e.status IN ('paid', 'completed') THEN c.price ELSE 0 END), 0) as revenue
      FROM courses c
      LEFT JOIN enrollments e ON c.id = e.course_id AND e.status IN ('active', 'paid', 'completed')
      WHERE c.teacher_id = ? AND c.status != 'deleted'
      GROUP BY c.id
      ORDER BY student_count DESC, c.created_at DESC
    `, [teacherId]);

        res.json(courses);
    } catch (err) {
        console.error('❌ getTeacherCourses error:', err);
        res.status(500).json({ message: 'Lỗi server' });
    }
};

// Lấy danh sách học viên gần đây
exports.getRecentStudents = async (req, res) => {
    try {
        const teacherId = req.user.sub;

        const [students] = await pool.execute(`
      SELECT 
        e.id as enrollment_id,
        e.created_at as enrolled_at,
        e.status,
        u.id as user_id,
        u.full_name,
        u.email,
        c.id as course_id,
        c.title as course_title
      FROM enrollments e
      JOIN users u ON e.user_id = u.id
      JOIN courses c ON e.course_id = c.id
      WHERE c.teacher_id = ? AND e.status IN ('active', 'paid', 'completed')
      ORDER BY e.created_at DESC
      LIMIT 20
    `, [teacherId]);

        res.json(students);
    } catch (err) {
        console.error('❌ getRecentStudents error:', err);
        res.status(500).json({ message: 'Lỗi server' });
    }
};
