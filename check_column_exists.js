const { pool } = require('./backend/db/connect');

async function checkColumn() {
    try {
        const [rows] = await pool.query("SHOW COLUMNS FROM enrollments LIKE 'last_lesson_id'");
        if (rows.length > 0) {
            console.log("✅ Column 'last_lesson_id' EXISTS.");
        } else {
            console.log("❌ Column 'last_lesson_id' MISSING.");
        }
    } catch (e) {
        console.error(e);
    } finally {
        pool.end();
    }
}
checkColumn();
