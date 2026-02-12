/**
 * Script migrate mật khẩu từ plain text sang bcrypt hash
 * 
 * QUAN TRỌNG: Chạy script này MỘT LẦN DUY NHẤT để chuyển đổi
 * tất cả mật khẩu hiện có sang dạng hash.
 * 
 * Cách chạy: node migrate_passwords.js
 */

const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: './backend/.env' });

const SALT_ROUNDS = 10;

async function migratePasswords() {
    console.log('🔐 Bắt đầu migrate mật khẩu...\n');

    // Kết nối database
    const pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'learntify',
        waitForConnections: true,
        connectionLimit: 10
    });

    try {
        // Lấy tất cả users
        const [users] = await pool.query('SELECT id, email, password FROM users WHERE is_deleted = 0');

        console.log(`📊 Tìm thấy ${users.length} users cần migrate\n`);

        let migrated = 0;
        let skipped = 0;

        for (const user of users) {
            // Kiểm tra xem mật khẩu đã được hash chưa
            // bcrypt hash luôn bắt đầu bằng $2a$, $2b$ hoặc $2y$
            if (user.password && user.password.startsWith('$2')) {
                console.log(`⏭️  Skipped: ${user.email} (đã được hash)`);
                skipped++;
                continue;
            }

            if (!user.password) {
                console.log(`⚠️  Warning: ${user.email} không có mật khẩu`);
                skipped++;
                continue;
            }

            // Hash mật khẩu
            const hashedPassword = await bcrypt.hash(user.password, SALT_ROUNDS);

            // Cập nhật vào database  
            await pool.query(
                'UPDATE users SET password = ? WHERE id = ?',
                [hashedPassword, user.id]
            );

            console.log(`✅ Migrated: ${user.email}`);
            migrated++;
        }

        console.log('\n========================================');
        console.log('📈 KẾT QUẢ MIGRATE:');
        console.log(`   ✅ Đã migrate: ${migrated} users`);
        console.log(`   ⏭️  Đã bỏ qua: ${skipped} users`);
        console.log('========================================\n');

        console.log('🎉 Migrate mật khẩu hoàn tất!');
        console.log('⚠️  Lưu ý: KHÔNG chạy script này lần thứ 2!\n');

    } catch (error) {
        console.error('❌ Lỗi khi migrate:', error.message);
    } finally {
        await pool.end();
    }
}

// Chạy migration
migratePasswords();
