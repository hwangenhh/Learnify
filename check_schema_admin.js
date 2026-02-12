const { pool } = require("./backend/db/connect");

async function check() {
    try {
        const [cats] = await pool.query("DESCRIBE course_categories");
        console.log("course_categories:", cats.map(c => c.Field));

        const [courses] = await pool.query("DESCRIBE courses");
        console.log("courses:", courses.map(c => c.Field));

        const [tables] = await pool.query("SHOW TABLES");
        console.log("Tables:", tables.map(t => Object.values(t)[0]));

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
check();
