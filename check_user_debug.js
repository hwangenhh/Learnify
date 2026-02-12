const { pool } = require('./backend/db/connect');
const fs = require('fs');

async function check() {
    try {
        const [rows] = await pool.query("SELECT id, email, password, full_name FROM users WHERE full_name LIKE ?", ['%Em Học Sinh%']);
        let output = "";
        if (rows.length === 0) {
            output = "No user found with name like 'Em Học Sinh'";
        } else {
            rows.forEach(u => {
                output += `User: ${u.email} | Pass:[${u.password}] | Name: ${u.full_name}\n`;
            });
        }
        fs.writeFileSync('user_pass_debug.txt', output);
        console.log("Written to user_pass_debug.txt");
    } catch (e) {
        console.error(e);
        fs.writeFileSync('user_pass_debug.txt', e.toString());
    } finally {
        pool.end();
        process.exit(0);
    }
}

check();
