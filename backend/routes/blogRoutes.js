const express = require("express");
const router = express.Router();
const blogController = require("../controllers/blogController");
const { requireRole } = require("../middleware/authMiddleware");

// Public
router.get("/", blogController.listPosts);

// Admin
router.post("/", requireRole("admin"), blogController.createPost);
router.put("/", requireRole("admin"), blogController.updatePost);
router.delete("/:id", requireRole("admin"), blogController.deletePost);

// Duyệt/Ẩn bài viết
router.post("/moderate", requireRole("admin"), blogController.moderatePost);

module.exports = router;
