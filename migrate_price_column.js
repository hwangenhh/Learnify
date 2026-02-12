/**
 * Migration: Increase price column size
 * Thay đổi cột price từ DECIMAL(10,2) sang DECIMAL(12,2)
 * để hỗ trợ giá lên đến 9.999.999.999,99đ
 */

require('dotenv').config({ path: './backend/.env' });
const mysql = require('mysql2/promise');

async function migrate() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log('🔄 Bắt đầu migration: Tăng kích thước cột price...\n');

        // 1. Kiểm tra cột hiện tại
        const [currentSchema] = await connection.query(
            "SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'courses' AND COLUMN_NAME = 'price'",
            [process.env.DB_NAME]
        );

        console.log('📋 Cấu trúc hiện tại:', currentSchema[0]);

        if (currentSchema[0].COLUMN_TYPE === 'decimal(12,2)') {
            console.log('⏭️  Cột price đã là DECIMAL(12,2), bỏ qua migration');
            return;
        }

        // 2. Thay đổi cột price trong bảng courses
        console.log('\n📦 Thay đổi cột price trong bảng courses...');
        await connection.query(`
            ALTER TABLE courses 
            MODIFY COLUMN price DECIMAL(12,2) DEFAULT 0.00
        `);
        console.log('✅ Đã cập nhật cột price trong courses');

        // 3. Thay đổi cột amount trong bảng enrollments (nếu có)
        const [enrollmentsSchema] = await connection.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'enrollments' AND COLUMN_NAME = 'amount'
        `, [process.env.DB_NAME]);

        if (enrollmentsSchema.length > 0) {
            console.log('\n📦 Thay đổi cột amount trong bảng enrollments...');
            await connection.query(`
                ALTER TABLE enrollments 
                MODIFY COLUMN amount DECIMAL(12,2) DEFAULT 0.00
            `);
            console.log('✅ Đã cập nhật cột amount trong enrollments');
        }

        // 4. Kiểm tra lại
        const [newSchema] = await connection.query(
            "SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'courses' AND COLUMN_NAME = 'price'",
            [process.env.DB_NAME]
        );

        console.log('\n========================================');
        console.log('🎉 Migration hoàn tất!');
        console.log('========================================');
        console.log('\n📊 Cấu trúc mới:');
        console.log('   - Cột price:', newSchema[0].COLUMN_TYPE);
        console.log('   - Giá trị tối đa: 9.999.999.999,99đ');
        console.log('   - Giá trị tối thiểu: 0,00đ\n');

    } catch (err) {
        console.error('❌ Migration error:', err);
        throw err;
    } finally {
        if (connection) await connection.end();
    }
}

migrate()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error(err);
        process.exit(1);
    });
