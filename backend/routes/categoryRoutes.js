const express = require("express");
const router = express.Router();
const categoryCtrl = require("../controllers/categoryController");

const { requireRole } = require("../middleware/authMiddleware");

router.get("/", categoryCtrl.getAllCategories);

// Admin CRUD
router.post("/", requireRole("admin"), categoryCtrl.createCategory);
router.put("/", requireRole("admin"), categoryCtrl.updateCategory);
router.delete("/:id", requireRole("admin"), categoryCtrl.deleteCategory);

module.exports = router;
