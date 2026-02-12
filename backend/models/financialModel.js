const { pool } = require("../db/connect");

const financialModel = {
    // Get stats: Total revenue, teacher share, profit
    async getGlobalStats() {
        const [settings] = await pool.query("SELECT setting_value FROM system_settings WHERE setting_key = 'teacher_revenue_percent'");
        const teacherPercent = parseFloat(settings[0]?.setting_value || 70) / 100;

        // Sử dụng cột 'amount' thay vì 'price' trong bảng enrollments
        const [rows] = await pool.query(`
            SELECT 
                COALESCE(SUM(amount), 0) as total_revenue,
                COALESCE(SUM(amount * ?), 0) as teacher_share,
                COALESCE(SUM(amount * ?), 0) as platform_profit
            FROM enrollments
            WHERE status IN ('paid', 'active', 'completed')
        `, [teacherPercent, (1 - teacherPercent)]);

        return rows[0];
    },

    // Get all withdrawal requests
    async getAllWithdrawals() {
        const [rows] = await pool.query(`
            SELECT w.*, u.full_name as teacher_name, u.email as teacher_email
            FROM withdrawals w
            JOIN users u ON w.teacher_id = u.id
            ORDER BY w.created_at DESC
        `);
        return rows;
    },

    // Update withdrawal status
    async updateWithdrawalStatus(id, status, note = "") {
        const [result] = await pool.query(
            "UPDATE withdrawals SET status = ?, note = ? WHERE id = ?",
            [status, note, id]
        );
        return result;
    },

    // Configuration
    async getSettings() {
        const [rows] = await pool.query("SELECT setting_key, setting_value FROM system_settings");
        return rows.reduce((acc, row) => {
            acc[row.setting_key] = row.setting_value;
            return acc;
        }, {});
    },

    async updateSetting(key, value) {
        const [result] = await pool.query(
            "INSERT INTO system_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?",
            [key, value, value]
        );
        return result;
    }
};

module.exports = financialModel;
