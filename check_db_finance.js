const { pool } = require("./backend/db/connect");

async function check() {
    try {
        const [tables] = await pool.query("SHOW TABLES");
        console.log("Tables:", tables.map(t => Object.values(t)[0]));

        const [enrollments] = await pool.query("DESCRIBE enrollments");
        console.log("Enrollments Schema:");
        console.table(enrollments);

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

check();
