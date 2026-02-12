const { pool } = require('./backend/db/connect');

async function migrate() {
    try {
        console.log('Creating reviews table...');

        // Kiểm tra bảng đã tồn tại chưa
        const [tables] = await pool.query(`
            SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reviews'
        `);

        if (tables.length > 0) {
            console.log('Table reviews already exists.');
        } else {
            await pool.query(`
                CREATE TABLE reviews (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    course_id INT NOT NULL,
                    user_id INT NOT NULL,
                    rating TINYINT NOT NULL,
                    comment TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                    UNIQUE KEY unique_user_course (user_id, course_id)
                )
            `);
            console.log('✅ Created reviews table successfully!');

            // Thêm index
            await pool.query(`CREATE INDEX idx_reviews_course ON reviews(course_id)`);
            await pool.query(`CREATE INDEX idx_reviews_user ON reviews(user_id)`);
            console.log('✅ Added indexes');
        }

    } catch (err) {
        console.error('Migration error:', err);
    } finally {
        pool.end();
        process.exit(0);
    }
}

migrate();
