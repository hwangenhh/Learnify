const { pool } = require('./backend/db/connect');

(async () => {
    try {
        console.log('Migrating course statuses...');

        // 1. Update NULL to 'published' (Fix loose data)
        const [res1] = await pool.query("UPDATE courses SET status = 'published' WHERE status IS NULL");
        console.log(`Updated NULL -> published: ${res1.affectedRows} rows`);

        // 2. Ensure ID 12 is deleted (Fix specific user issue based on logs)
        const [res2] = await pool.query("UPDATE courses SET status = 'deleted' WHERE id = 12");
        console.log(`Updated ID 12 -> deleted: ${res2.affectedRows} rows`);

        // 3. Log current breakdown
        const [rows] = await pool.query("SELECT status, COUNT(*) as count FROM courses GROUP BY status");
        console.table(rows);

    } catch (e) {
        console.error(e);
    } finally {
        process.exit();
    }
})();
