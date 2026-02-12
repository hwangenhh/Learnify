const { pool } = require("./backend/db/connect");

async function updateTable() {
    try {
        const [rows] = await pool.query("DESCRIBE users");
        const hasStatus = rows.some(r => r.Field === 'status');

        if (!hasStatus) {
            console.log("Adding 'status' column to users table...");
            await pool.query("ALTER TABLE users ADD COLUMN status VARCHAR(20) DEFAULT 'active'");
            console.log("Column added successfully.");
        } else {
            console.log("'status' column already exists.");
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

updateTable();
