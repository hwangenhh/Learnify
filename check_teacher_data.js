const { pool } = require('./backend/db/connect');

(async () => {
    try {
        const [rows] = await pool.query("SELECT id, full_name, role FROM users WHERE role = 'teacher' AND is_deleted = 0");
        console.log('Teachers found:', rows.length);
        console.log(rows);
    } catch (err) {
        console.error('Error:', err);
    } finally {
        pool.end();
    }
})();
