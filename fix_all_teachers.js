const { pool } = require('./backend/db/connect');

(async () => {
    try {
        console.log('🔧 Đang kích hoạt lại tất cả tài khoản giảng viên...\n');

        // Reset is_deleted = 0 for all teachers
        const [result] = await pool.query(`
            UPDATE users 
            SET is_deleted = 0 
            WHERE role = 'teacher'
        `);

        console.log(`✅ Đã cập nhật ${result.affectedRows} tài khoản giảng viên.\n`);

        // Verify
        const [rows] = await pool.query(`
            SELECT id, email, full_name, role, is_deleted 
            FROM users 
            WHERE role = 'teacher'
        `);

        console.log('--- Danh sách Giảng viên sau khi cập nhật ---');
        rows.forEach(t => {
            const status = t.is_deleted ? '❌ Đã xóa' : '✅ Hoạt động';
            console.log(`${t.email} | ${t.full_name} | ${status}`);
        });

        console.log('\n👉 Bây giờ tất cả giảng viên đều có thể đăng nhập!');

    } catch (err) {
        console.error('Error:', err);
    } finally {
        pool.end();
    }
})();
