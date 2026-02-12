const { pool } = require('./backend/db/connect');

async function checkTriggers() {
    console.log("🔍 Checking Triggers on 'enrollments' table...");
    try {
        const [rows] = await pool.query("SHOW TRIGGERS LIKE 'enrollments'");

        if (rows.length === 0) {
            console.log("✅ No triggers found on 'enrollments'.");
        } else {
            console.log(`⚠️ Found ${rows.length} triggers:`);
            rows.forEach(t => {
                console.log("---------------------------------------------------");
                console.log(`🔹 Trigger Name: ${t.Trigger}`);
                console.log(`🔹 Event: ${t.Event} (${t.Timing})`);
                console.log(`🔹 Statement:\n${t.Statement}`);
            });
            console.log("---------------------------------------------------");
        }

    } catch (err) {
        console.error("❌ Error checking triggers:", err);
    } finally {
        pool.end();
    }
}

checkTriggers();
