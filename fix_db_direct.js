const mysql = require("mysql2/promise");
require("dotenv").config();

async function fix() {
    console.log("Connecting...");
    const conn = await mysql.createConnection({
        host: process.env.DB_HOST || "127.0.0.1",
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "elearning_chatbot",
    });

    try {
        console.log("Checking columns...");
        const [rows] = await conn.query("DESCRIBE users");
        const cols = rows.map(r => r.Field);

        if (!cols.includes('status')) {
            console.log("Adding status...");
            await conn.query("ALTER TABLE users ADD COLUMN status VARCHAR(20) DEFAULT 'active'");
        }
        if (!cols.includes('is_deleted')) {
            console.log("Adding is_deleted...");
            await conn.query("ALTER TABLE users ADD COLUMN is_deleted TINYINT(1) DEFAULT 0");
        }
        if (!cols.includes('created_at')) {
            console.log("Adding created_at...");
            await conn.query("ALTER TABLE users ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP");
        }
        console.log("Success!");
    } catch (e) {
        console.error("Fail:", e.message);
    } finally {
        await conn.end();
        process.exit(0);
    }
}

fix();
