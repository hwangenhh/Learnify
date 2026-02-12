/**
 * Script kiểm tra và cập nhật amount cho enrollments cũ
 */
require('dotenv').config({ path: './backend/.env' });
const mysql = require('mysql2/promise');

async function fixEnrollmentAmount() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    try {
        console.log('🔍 Kiểm tra enrollments có amount = NULL hoặc 0...\n');

        // Kiểm tra các enrollment không có amount
        const [enrollments] = await pool.query(`
            SELECT e.id, e.user_id, e.course_id, e.amount, c.price as course_price, c.title
            FROM enrollments e
            JOIN courses c ON e.course_id = c.id
            WHERE e.amount IS NULL OR e.amount = 0
        `);

        if (enrollments.length === 0) {
            console.log('✅ Tất cả enrollments đã có amount hợp lệ!');
        } else {
            console.log(`⚠️ Tìm thấy ${enrollments.length} enrollment chưa có amount:\n`);

            for (const e of enrollments) {
                console.log(`  - ID: ${e.id} | Khóa: ${e.title} | Giá: ${e.course_price}đ`);

                // Cập nhật amount từ giá khóa học
                await pool.query(
                    'UPDATE enrollments SET amount = ? WHERE id = ?',
                    [e.course_price || 0, e.id]
                );
            }

            console.log(`\n✅ Đã cập nhật ${enrollments.length} enrollments!`);
        }

        // Kiểm tra tổng doanh thu sau khi fix
        const [revenue] = await pool.query(`
            SELECT 
                COUNT(*) as total_enrollments,
                COALESCE(SUM(amount), 0) as total_revenue
            FROM enrollments 
            WHERE status IN ('paid', 'active', 'completed')
        `);

        console.log('\n📊 THỐNG KÊ SAU KHI FIX:');
        console.log(`   - Tổng enrollments: ${revenue[0].total_enrollments}`);
        console.log(`   - Tổng doanh thu: ${Number(revenue[0].total_revenue).toLocaleString('vi-VN')}đ`);

    } catch (err) {
        console.error('❌ Lỗi:', err.message);
    } finally {
        await pool.end();
    }
}

fixEnrollmentAmount();
