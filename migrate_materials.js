const { pool } = require('./backend/db/connect');

async function migrate() {
    try {
        console.log('Adding materials_url column to lessons table...');

        // Kiểm tra cột đã tồn tại chưa
        const [columns] = await pool.query(`
            SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lessons' AND COLUMN_NAME = 'materials_url'
        `);

        if (columns.length > 0) {
            console.log('Column materials_url already exists.');
        } else {
            await pool.query(`ALTER TABLE lessons ADD COLUMN materials_url VARCHAR(500) NULL`);
            console.log('✅ Added materials_url column successfully!');
        }

    } catch (err) {
        console.error('Migration error:', err);
    } finally {
        pool.end();
        process.exit(0);
    }
}

migrate();
