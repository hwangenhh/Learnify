const { pool } = require('./backend/db/connect');

async function testInsert() {
    console.log("🧪 Testing Direct Insert...");
    const mockUserId = 1; // Giả sử user 1 tồn tại
    const mockCourseId = 1; // Giả sử course 1 tồn tại

    try {
        // 1. Delete existing mock if any
        await pool.query("DELETE FROM enrollments WHERE user_id = ? AND course_id = ?", [mockUserId, mockCourseId]);

        // 2. Insert with explicit 'active'
        console.log("👉 Inserting with status='active'...");
        const [res] = await pool.query(
            "INSERT INTO enrollments (user_id, course_id, status) VALUES (?, ?, ?)",
            [mockUserId, mockCourseId, 'active']
        );
        console.log("   Insert ID:", res.insertId);

        // 3. Read back
        const [rows] = await pool.query("SELECT * FROM enrollments WHERE id = ?", [res.insertId]);
        if (rows.length > 0) {
            console.log("👀 Result from DB:", rows[0]);
            console.log("   Status is:", rows[0].status);

            if (rows[0].status === 'active') {
                console.log("✅ DB logic is CORRECT. The issue is likely cached code or server not restarted.");
            } else {
                console.log("❌ DB logic BROKEN. Triggers or Defaults are overriding the value.");
            }
        }

    } catch (err) {
        console.error("❌ Test failed:", err);
    } finally {
        pool.end();
    }
}

testInsert();
