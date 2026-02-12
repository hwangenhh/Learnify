const { pool } = require("./backend/db/connect");

async function migrate() {
    try {
        console.log("Starting Migration...");

        // 1. Ensure courses has 'status' and 'rejection_reason'
        const [courseCols] = await pool.query("DESCRIBE courses");
        const courseColNames = courseCols.map(c => c.Field);

        if (!courseColNames.includes('rejection_reason')) {
            console.log("Adding rejection_reason to courses...");
            await pool.query("ALTER TABLE courses ADD COLUMN rejection_reason TEXT");
        }

        // 2. Ensure course_categories has parents if needed (optional for now)
        const [catCols] = await pool.query("DESCRIBE course_categories");
        const catColNames = catCols.map(c => c.Field);
        if (!catColNames.includes('parent_id')) {
            console.log("Adding parent_id to course_categories...");
            await pool.query("ALTER TABLE course_categories ADD COLUMN parent_id INT DEFAULT NULL");
        }

        // 3. Create blog table
        console.log("Checking blog table...");
        await pool.query(`
            CREATE TABLE IF NOT EXISTS blog_posts (
                id INT AUTO_INCREMENT PRIMARY KEY,
                author_id INT NOT NULL,
                title VARCHAR(255) NOT NULL,
                slug VARCHAR(255) NOT NULL UNIQUE,
                content TEXT NOT NULL,
                thumbnail VARCHAR(255),
                status ENUM('draft', 'published') DEFAULT 'draft',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (author_id) REFERENCES users(id)
            )
        `);

        console.log("Migration completed successfully!");
        process.exit(0);
    } catch (err) {
        console.error("Migration failed:", err);
        process.exit(1);
    }
}

migrate();
