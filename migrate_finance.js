const { pool } = require("./backend/db/connect");

async function migrateFinance() {
    try {
        console.log("Starting Finance Migration...");

        // 1. Create system_settings table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS system_settings (
                setting_key VARCHAR(50) PRIMARY KEY,
                setting_value VARCHAR(255),
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        // Default revenue share: 70% to Instructor
        await pool.query(`
            INSERT IGNORE INTO system_settings (setting_key, setting_value) 
            VALUES ('teacher_revenue_percent', '70')
        `);

        // 2. Create withdrawals table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS withdrawals (
                id INT AUTO_INCREMENT PRIMARY KEY,
                teacher_id INT NOT NULL,
                amount DECIMAL(15, 2) NOT NULL,
                bank_name VARCHAR(100),
                account_number VARCHAR(50),
                account_name VARCHAR(100),
                status ENUM('pending', 'completed', 'rejected') DEFAULT 'pending',
                note TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (teacher_id) REFERENCES users(id)
            )
        `);

        // 3. Ensure enrollments has price_at_purchase (optional but good, for now we will calculate from course price)
        // Check if price column exists in enrollments for historical data
        const [cols] = await pool.query("DESCRIBE enrollments");
        if (!cols.some(c => c.Field === 'price')) {
            console.log("Adding 'price' column to enrollments...");
            await pool.query("ALTER TABLE enrollments ADD COLUMN price DECIMAL(15, 2) DEFAULT 0");
            // Backfill price from courses for existing enrollments
            await pool.query(`
                UPDATE enrollments e 
                JOIN courses c ON e.course_id = c.id 
                SET e.price = c.price
                WHERE e.price = 0
            `);
        }

        console.log("Finance Migration successfully!");
        process.exit(0);
    } catch (err) {
        console.error("Migration failed:", err);
        process.exit(1);
    }
}

migrateFinance();
