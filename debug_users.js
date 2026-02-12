const { pool } = require("./backend/db/connect");

(async () => {
    try {
        const [rows] = await pool.query("SELECT id, email, full_name, role FROM users");
        console.table(rows);
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
})();
