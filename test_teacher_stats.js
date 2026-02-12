/**
 * Test Teacher Dashboard APIs
 */
require('dotenv').config({ path: './backend/.env' });
const mysql = require('mysql2/promise');

async function testTeacherDashboard() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    try {
        console.log('🔍 KIỂM TRA DỮ LIỆU TEACHER DASHBOARD\n');

        // 1. Lấy danh sách teachers
        const [teachers] = await pool.query(`
            SELECT id, email, full_name, role FROM users WHERE role IN ('teacher', 'admin')
        `);
        console.log('👨‍🏫 Danh sách giảng viên:', teachers);

        if (teachers.length === 0) {
            console.log('❌ Không có giảng viên nào trong hệ thống!');
            return;
        }

        // Lấy teacher đầu tiên để test
        const teacherId = teachers[0].id;
        console.log(`\n📊 Test với teacher ID: ${teacherId} (${teachers[0].full_name})`);

        // 2. Đếm khóa học của teacher
        const [coursesResult] = await pool.execute(
            "SELECT COUNT(*) as total FROM courses WHERE teacher_id = ? AND status != 'deleted'",
            [teacherId]
        );
        console.log(`📚 Khóa học: ${coursesResult[0].total}`);

        // 3. Đếm học viên
        const [studentsResult] = await pool.execute(`
            SELECT COUNT(DISTINCT e.user_id) as total 
            FROM enrollments e
            JOIN courses c ON e.course_id = c.id
            WHERE c.teacher_id = ? AND e.status IN ('active', 'paid', 'completed')
        `, [teacherId]);
        console.log(`👥 Học viên: ${studentsResult[0].total}`);

        // 4. Tính doanh thu
        const [revenueResult] = await pool.execute(`
            SELECT COALESCE(SUM(e.amount), 0) as from_enrollment, COALESCE(SUM(c.price), 0) as from_course_price
            FROM enrollments e
            JOIN courses c ON e.course_id = c.id
            WHERE c.teacher_id = ? AND e.status IN ('paid', 'completed', 'active')
        `, [teacherId]);
        console.log(`💰 Doanh thu (enrollment.amount): ${Number(revenueResult[0].from_enrollment).toLocaleString('vi-VN')}đ`);
        console.log(`💰 Doanh thu (course.price): ${Number(revenueResult[0].from_course_price).toLocaleString('vi-VN')}đ`);

        // 5. Liệt kê các khóa học
        const [courses] = await pool.execute(`
            SELECT 
                c.id, c.title, c.price, c.status, c.teacher_id,
                COUNT(DISTINCT e.user_id) as student_count
            FROM courses c
            LEFT JOIN enrollments e ON c.id = e.course_id AND e.status IN ('active', 'paid', 'completed')
            WHERE c.teacher_id = ? AND c.status != 'deleted'
            GROUP BY c.id
        `, [teacherId]);
        console.log('\n📋 Chi tiết khóa học:');
        courses.forEach(c => {
            console.log(`   - ${c.title} | Giá: ${Number(c.price).toLocaleString('vi-VN')}đ | ${c.student_count} học viên | Status: ${c.status}`);
        });

        // 6. Liệt kê enrollments
        const [enrollments] = await pool.execute(`
            SELECT e.*, u.full_name, c.title, c.teacher_id
            FROM enrollments e 
            JOIN users u ON e.user_id = u.id
            JOIN courses c ON e.course_id = c.id
            WHERE c.teacher_id = ?
            LIMIT 10
        `, [teacherId]);
        console.log('\n📝 Enrollments gần đây:');
        enrollments.forEach(e => {
            console.log(`   - ${e.full_name} đăng ký "${e.title}" | Status: ${e.status} | Amount: ${e.amount || 'NULL'}`);
        });

    } catch (err) {
        console.error('❌ Lỗi:', err.message);
    } finally {
        await pool.end();
    }
}

testTeacherDashboard();
