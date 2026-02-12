const { pool } = require('./backend/db/connect');
const fs = require('fs');

async function check() {
    try {
        const [rows] = await pool.query("SELECT id, email, password, full_name FROM users LIMIT 10");
        let output = "";
        rows.forEach(u => {
            output += `User: ${u.email} | Pass: '${u.password}' | Name: ${u.full_name}\n`;
        });
        fs.writeFileSync('user_pass_log.txt', output);
        console.log("Done writing to user_pass_log.txt");
    } catch (e) {
        console.error(e);
        fs.writeFileSync('user_pass_log.txt', e.toString());
    } finally {
        pool.end();
        process.exit(0);
    }
}

check();
