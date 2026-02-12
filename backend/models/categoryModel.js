const { pool } = require("../db/connect");

// Lấy tất cả danh mục
exports.getAllCategories = () => {
  return pool.query(`
    SELECT c.*, COUNT(co.id) as course_count 
    FROM course_categories c 
    LEFT JOIN courses co ON c.id = co.category_id 
    GROUP BY c.id 
    ORDER BY c.id ASC
  `);
};

// Thêm danh mục
exports.createCategory = (name, description, parent_id = null) => {
  return pool.query(
    "INSERT INTO course_categories (name, description, parent_id) VALUES (?, ?, ?)",
    [name, description, parent_id]
  );
};

// Cập nhật danh mục
exports.updateCategory = (id, name, description, parent_id = null) => {
  return pool.query(
    "UPDATE course_categories SET name = ?, description = ?, parent_id = ? WHERE id = ?",
    [name, description, parent_id, id]
  );
};

// Xóa danh mục
exports.deleteCategory = (id) => {
  return pool.query("DELETE FROM course_categories WHERE id = ?", [id]);
};
