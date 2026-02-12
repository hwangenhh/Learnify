const { pool } = require('./backend/db/connect');

(async () => {
    try {
        console.log('🔍 Kiểm tra tất cả tài khoản (bao gồm cả đã xóa)...\n');

        const [rows] = await pool.query(`
            SELECT id, email, password, full_name, role, is_deleted 
            FROM users 
            ORDER BY id
        `);

        console.log('--- Tất cả tài khoản trong hệ thống ---\n');
        rows.forEach(u => {
            const status = u.is_deleted ? '❌ ĐÃ XÓA' : '✅ Hoạt động';
            console.log(`ID ${u.id}: ${u.email} | Role: ${u.role} | ${status}`);
        });

        // Check teachers specifically
        console.log('\n--- Chỉ Giảng viên ---');
        const teachers = rows.filter(u => u.role === 'teacher');
        teachers.forEach(t => {
            const status = t.is_deleted ? '❌ KHÔNG THỂ ĐĂNG NHẬP (is_deleted=1)' : '✅ Có thể đăng nhập';
            console.log(`${t.email} | ${t.full_name} | ${status}`);
        });

    } catch (err) {
        console.error('Error:', err);
    } finally {
        pool.end();
    }
})();
