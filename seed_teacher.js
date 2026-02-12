const { pool } = require('./backend/db/connect');
const bcrypt = require('bcryptjs');

(async () => {
    try {
        // Check if any teacher exists
        const [rows] = await pool.query("SELECT id FROM users WHERE role = 'teacher' AND is_deleted = 0 LIMIT 1");

        if (rows.length > 0) {
            console.log('✅ Đã có dữ liệu giảng viên trong hệ thống.');
        } else {
            console.log('⚠️ Chưa có giảng viên. Đang tạo giảng viên mẫu...');

            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash('123456', salt);

            const teacherData = {
                full_name: 'Nguyễn Văn Giảng',
                email: 'teacher@learnify.local',
                password: hashedPassword,
                role: 'teacher',
                bio: 'Tiến sĩ Khoa học Máy tính với hơn 10 năm kinh nghiệm giảng dạy tại các trường đại học hàng đầu.',
                avatar: 'https://img.freepik.com/free-photo/portrait-smiling-handsome-man-eyeglasses_171337-4853.jpg'
            };

            await pool.query(
                "INSERT INTO users (full_name, email, password, role, bio, avatar) VALUES (?, ?, ?, ?, ?, ?)",
                [teacherData.full_name, teacherData.email, teacherData.password, teacherData.role, teacherData.bio, teacherData.avatar]
            );

            console.log('✅ Đã tạo thành công tài khoản giảng viên mẫu: teacher@learnify.local / 12345678');
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        pool.end();
    }
})();
