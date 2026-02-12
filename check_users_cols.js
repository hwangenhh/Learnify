const { pool } = require('./backend/db/connect');

async function checkUserSchema() {
    try {
        const [rows] = await pool.query("SHOW COLUMNS FROM users");
        console.log(rows.map(r => r.Field).join(', '));
    } catch (e) {
        console.error(e);
    } finally {
        pool.end();
    }
}
checkUserSchema();
