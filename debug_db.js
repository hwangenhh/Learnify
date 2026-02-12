const { pool } = require('./backend/db/connect');

async function check() {
    try {
        const [rows] = await pool.query('DESCRIBE users');
        console.log("Users table schema:");
        rows.forEach(r => {
            console.log(`${r.Field}: ${r.Type}`);
        });
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
check();
