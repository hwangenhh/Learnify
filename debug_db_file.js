const { pool } = require('./backend/db/connect');
const fs = require('fs');

async function check() {
    try {
        const [rows] = await pool.query('DESCRIBE users');
        let out = "Users table schema:\n";
        rows.forEach(r => {
            out += `${r.Field}: ${r.Type}\n`;
        });
        fs.writeFileSync('db_info.txt', out);
        process.exit(0);
    } catch (err) {
        fs.writeFileSync('db_info.txt', err.message);
        process.exit(1);
    }
}
check();
