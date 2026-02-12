/**
 * Search Routes
 * API cho tìm kiếm ngữ nghĩa và từ khóa
 */

const express = require("express");
const router = express.Router();
const searchController = require("../controllers/searchController");

// Tìm kiếm ngữ nghĩa (chính)
router.get("/semantic", searchController.semanticSearch);

// Tìm kiếm từ khóa (fallback)
router.get("/keyword", searchController.keywordSearch);

// Index tất cả khóa học (Admin only)
router.post("/index", searchController.indexCourses);

// Lấy trạng thái index
router.get("/status", searchController.getIndexStatus);

module.exports = router;
