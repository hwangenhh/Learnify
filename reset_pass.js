const { pool } = require('./backend/db/connect');

async function reset() {
    try {
        console.log("Resetting password...");
        const [result] = await pool.query(
            "UPDATE users SET password = '123456' WHERE full_name LIKE ?",
            ['%Em Học Sinh%']
        );
        console.log("Result:", result);
    } catch (e) {
        console.error(e);
    } finally {
        pool.end();
        process.exit(0);
    }
}

reset();
