const { pool } = require('./backend/db/connect');

async function migrate() {
    console.log("🚀 Starting migration: Update Last Lesson Columns...");
    try {
        // 1. Check if column exists
        const [rows] = await pool.query(`SHOW COLUMNS FROM enrollments LIKE 'last_lesson_id'`);

        if (rows.length > 0) {
            console.log("✅ Column 'last_lesson_id' already exists. Skipping.");
        } else {
            // 2. Add columns
            console.log("⚡ Adding columns 'last_lesson_id' and 'last_access' to enrollments...");
            await pool.query(`
                ALTER TABLE enrollments 
                ADD COLUMN last_lesson_id INT NULL COMMENT 'Bài học cuối cùng user đang xem',
                ADD COLUMN last_access TIMESTAMP NULL COMMENT 'Thời điểm truy cập gần nhất'
            `);
            console.log("✅ Columns added successfully.");

            // 3. Add index
            console.log("⚡ Adding index...");
            await pool.query(`
                ALTER TABLE enrollments 
                ADD INDEX idx_last_lesson (last_lesson_id)
            `);
            console.log("✅ Index added.");
        }

    } catch (err) {
        console.error("❌ Migration failed:", err.message);
    } finally {
        pool.end();
        console.log("👋 Done.");
    }
}

migrate();
