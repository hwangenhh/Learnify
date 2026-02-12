const mysql = require("mysql2/promise");
const fs = require("fs");
require("dotenv").config();

async function fix() {
    const log = (msg) => {
        console.log(msg);
        fs.appendFileSync("db_fix_log.txt", msg + "\n");
    };

    log("Starting fix...");
    try {
        const conn = await mysql.createConnection({
            host: process.env.DB_HOST || "127.0.0.1",
            user: process.env.DB_USER || "root",
            password: process.env.DB_PASSWORD || "",
            database: process.env.DB_NAME || "elearning_chatbot",
        });

        log("Connected.");
        const [rows] = await conn.query("DESCRIBE users");
        const cols = rows.map(r => r.Field);
        log("Columns: " + cols.join(", "));

        if (!cols.includes('status')) {
            log("Adding status...");
            await conn.query("ALTER TABLE users ADD COLUMN status VARCHAR(20) DEFAULT 'active'");
        }
        if (!cols.includes('is_deleted')) {
            log("Adding is_deleted...");
            await conn.query("ALTER TABLE users ADD COLUMN is_deleted TINYINT(1) DEFAULT 0");
        }
        if (!cols.includes('created_at')) {
            log("Adding created_at...");
            await conn.query("ALTER TABLE users ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP");
        }
        log("Success!");
        await conn.end();
    } catch (e) {
        log("Fail: " + e.message);
    }
    process.exit(0);
}

fix();
