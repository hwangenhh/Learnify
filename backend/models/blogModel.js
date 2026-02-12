const { pool } = require("../db/connect");

const Blog = {
    getAll: async () => {
        const [rows] = await pool.query(`
            SELECT b.*, u.full_name as author_name 
            FROM blog_posts b
            JOIN users u ON b.author_id = u.id
            ORDER BY b.created_at DESC
        `);
        return rows;
    },

    create: async (post) => {
        const { author_id, title, slug, content, thumbnail, status } = post;
        const [result] = await pool.query(
            "INSERT INTO blog_posts (author_id, title, slug, content, thumbnail, status) VALUES (?, ?, ?, ?, ?, ?)",
            [author_id, title, slug, content, thumbnail, status]
        );
        return result;
    },

    update: async (id, post) => {
        const { title, slug, content, thumbnail, status } = post;
        const [result] = await pool.query(
            "UPDATE blog_posts SET title = ?, slug = ?, content = ?, thumbnail = ?, status = ? WHERE id = ?",
            [title, slug, content, thumbnail, status, id]
        );
        return result;
    },

    delete: async (id) => {
        const [result] = await pool.query("DELETE FROM blog_posts WHERE id = ?", [id]);
        return result;
    },

    // Cập nhật trạng thái bài viết (duyệt/ẩn)
    updateStatus: async (id, status) => {
        const [result] = await pool.query(
            "UPDATE blog_posts SET status = ? WHERE id = ?",
            [status, id]
        );
        return result;
    }
};

module.exports = Blog;
