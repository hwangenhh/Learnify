const { findByEmail, getAllUsers } = require('./backend/models/userModel');
const { pool } = require('./backend/db/connect');

async function check() {
    try {
        console.log("--- Checking Users ---");
        // Lấy tất cả user (chỉ cần vài dòng đầu)
        const [rows] = await pool.query("SELECT id, email, password, full_name FROM users LIMIT 10");

        rows.forEach(u => {
            console.log(`User: ${u.email} | Pass: '${u.password}' | Name: ${u.full_name}`);
        });

    } catch (e) {
        console.error(e);
    } finally {
        pool.end();
    }
}

check();
