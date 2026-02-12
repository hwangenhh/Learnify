const { pool } = require("./backend/db/connect");

async function fixDatabase() {
    try {
        const [rows] = await pool.query("DESCRIBE users");
        const columns = rows.map(r => r.Field);

        console.log("Current columns:", columns);

        if (!columns.includes('status')) {
            console.log("Adding 'status' column...");
            await pool.query("ALTER TABLE users ADD COLUMN status VARCHAR(20) DEFAULT 'active'");
            console.log("Added 'status'");
        }

        if (!columns.includes('created_at')) {
            console.log("Adding 'created_at' column...");
            await pool.query("ALTER TABLE users ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP");
            console.log("Added 'created_at'");
        }

        if (!columns.includes('is_deleted')) {
            console.log("Adding 'is_deleted' column...");
            await pool.query("ALTER TABLE users ADD COLUMN is_deleted TINYINT(1) DEFAULT 0");
            console.log("Added 'is_deleted'");
        }

        console.log("Database fix completed successfully.");
        process.exit(0);
    } catch (err) {
        console.error("Error fixing database:", err);
        process.exit(1);
    }
}

fixDatabase();
