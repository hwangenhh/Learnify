const { pool } = require("./backend/db/connect");

async function fixUsers() {
    try {
        console.log("Setting default status to 'active' for all users...");
        await pool.query("UPDATE users SET status = 'active' WHERE status IS NULL");
        console.log("Done.");
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

fixUsers();
