const { pool } = require('./backend/db/connect');

(async () => {
    try {
        console.log('🔍 Kiểm tra chi tiết tất cả tài khoản giảng viên...\n');

        const [rows] = await pool.query(`
            SELECT id, email, password, full_name, role, is_deleted 
            FROM users 
            WHERE role = 'teacher'
        `);

        console.log('--- Chi tiết tài khoản giảng viên ---');
        rows.forEach(u => {
            console.log(`
ID: ${u.id}
Email: ${u.email}
Password (raw): "${u.password}" (length: ${u.password ? u.password.length : 0})
Full Name: ${u.full_name}
Role: ${u.role}
Is Deleted: ${u.is_deleted}
---`);
        });

    } catch (err) {
        console.error('Error:', err);
    } finally {
        pool.end();
    }
})();
