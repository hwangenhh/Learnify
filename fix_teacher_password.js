const { pool } = require('./backend/db/connect');

(async () => {
    try {
        console.log('🔄 Đang cập nhật mật khẩu giảng viên thành plaintext...');

        // Update password to plaintext '123456' for the teacher account created by seed
        const [result] = await pool.query(
            "UPDATE users SET password = '123456' WHERE email = 'teacher@learnify.local'"
        );

        console.log(`✅ Đã cập nhật ${result.changedRows} dòng.`);
        console.log('👉 Bây giờ bạn có thể đăng nhập với: teacher@learnify.local / 123456');

        // Check all users
        const [rows] = await pool.query('SELECT id, email, full_name, role, password FROM users');
        console.log('--- Danh sách Users hiện tại ---');
        console.table(rows.map(u => ({ ...u, password: u.password.substring(0, 15) + '...' })));

    } catch (err) {
        console.error('Error:', err);
    } finally {
        pool.end();
    }
})();
