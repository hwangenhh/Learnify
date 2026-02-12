/**
 * Migration: Thêm các cột mới cho bảng enrollments
 * Hỗ trợ luồng xác nhận thanh toán với mã kích hoạt
 * 
 * Chạy: node migrate_enrollments.js
 */

const mysql = require('mysql2/promise');
require('dotenv').config({ path: './backend/.env' });

async function migrate() {
    console.log('🔄 Bắt đầu migrate bảng enrollments...\n');

    const pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'learntify',
        waitForConnections: true,
        connectionLimit: 10
    });

    try {
        // Kiểm tra và thêm cột order_code
        console.log('📋 Kiểm tra cột order_code...');
        try {
            await pool.query(`ALTER TABLE enrollments ADD COLUMN order_code VARCHAR(50) DEFAULT NULL`);
            console.log('✅ Đã thêm cột order_code');
        } catch (e) {
            if (e.code === 'ER_DUP_FIELDNAME') {
                console.log('⏭️  Cột order_code đã tồn tại');
            } else {
                throw e;
            }
        }

        // Kiểm tra và thêm cột amount
        console.log('📋 Kiểm tra cột amount...');
        try {
            await pool.query(`ALTER TABLE enrollments ADD COLUMN amount DECIMAL(12,2) DEFAULT 0`);
            console.log('✅ Đã thêm cột amount');
        } catch (e) {
            if (e.code === 'ER_DUP_FIELDNAME') {
                console.log('⏭️  Cột amount đã tồn tại');
            } else {
                throw e;
            }
        }

        // Kiểm tra và thêm cột activation_code
        console.log('📋 Kiểm tra cột activation_code...');
        try {
            await pool.query(`ALTER TABLE enrollments ADD COLUMN activation_code VARCHAR(20) DEFAULT NULL`);
            console.log('✅ Đã thêm cột activation_code');
        } catch (e) {
            if (e.code === 'ER_DUP_FIELDNAME') {
                console.log('⏭️  Cột activation_code đã tồn tại');
            } else {
                throw e;
            }
        }

        // Kiểm tra và thêm cột activated_at
        console.log('📋 Kiểm tra cột activated_at...');
        try {
            await pool.query(`ALTER TABLE enrollments ADD COLUMN activated_at TIMESTAMP NULL DEFAULT NULL`);
            console.log('✅ Đã thêm cột activated_at');
        } catch (e) {
            if (e.code === 'ER_DUP_FIELDNAME') {
                console.log('⏭️  Cột activated_at đã tồn tại');
            } else {
                throw e;
            }
        }

        // Kiểm tra và thêm cột reject_reason
        console.log('📋 Kiểm tra cột reject_reason...');
        try {
            await pool.query(`ALTER TABLE enrollments ADD COLUMN reject_reason VARCHAR(255) DEFAULT NULL`);
            console.log('✅ Đã thêm cột reject_reason');
        } catch (e) {
            if (e.code === 'ER_DUP_FIELDNAME') {
                console.log('⏭️  Cột reject_reason đã tồn tại');
            } else {
                throw e;
            }
        }

        // Thêm index cho order_code để tìm kiếm nhanh
        console.log('📋 Kiểm tra index order_code...');
        try {
            await pool.query(`CREATE INDEX idx_order_code ON enrollments(order_code)`);
            console.log('✅ Đã thêm index cho order_code');
        } catch (e) {
            if (e.code === 'ER_DUP_KEYNAME') {
                console.log('⏭️  Index order_code đã tồn tại');
            } else {
                // Ignore other index errors
                console.log('⏭️  Index order_code bỏ qua:', e.message);
            }
        }

        // Thêm index cho activation_code
        console.log('📋 Kiểm tra index activation_code...');
        try {
            await pool.query(`CREATE INDEX idx_activation_code ON enrollments(activation_code)`);
            console.log('✅ Đã thêm index cho activation_code');
        } catch (e) {
            if (e.code === 'ER_DUP_KEYNAME') {
                console.log('⏭️  Index activation_code đã tồn tại');
            } else {
                console.log('⏭️  Index activation_code bỏ qua:', e.message);
            }
        }

        console.log('\n========================================');
        console.log('🎉 Migration hoàn tất!');
        console.log('========================================\n');

        // Hiển thị cấu trúc bảng mới
        const [columns] = await pool.query(`DESCRIBE enrollments`);
        console.log('📊 Cấu trúc bảng enrollments:');
        columns.forEach(col => {
            console.log(`   - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''} ${col.Default ? `DEFAULT ${col.Default}` : ''}`);
        });

    } catch (error) {
        console.error('❌ Lỗi migration:', error.message);
    } finally {
        await pool.end();
    }
}

migrate();
