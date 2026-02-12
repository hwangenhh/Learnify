const Category = require("../models/categoryModel");

exports.getAllCategories = async (req, res) => {
  try {
    const [rows] = await Category.getAllCategories();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
exports.createCategory = async (req, res) => {
  try {
    const { name, description, parent_id } = req.body;
    await Category.createCategory(name, description, parent_id);
    res.json({ message: "Đã thêm danh mục mới" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const { id, name, description, parent_id } = req.body;
    await Category.updateCategory(id, name, description, parent_id);
    res.json({ message: "Đã cập nhật danh mục" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    await Category.deleteCategory(id);
    res.json({ message: "Đã xóa danh mục" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
