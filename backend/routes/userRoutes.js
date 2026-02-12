const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");

const { authRequired, requireRole } = require("../middleware/authMiddleware");

// Lấy danh sách giảng viên
router.get("/teachers", userController.listTeachers);

// Profile routes (Place BEFORE dynamic routes like /:id)
router.get("/profile", authRequired, userController.getProfile);
router.put("/profile", authRequired, userController.updateProfile);
router.put("/password", authRequired, userController.changePassword);

// Admin routes
router.get("/all", requireRole('admin'), userController.listAllUsers);
router.post("/toggle-status", requireRole('admin'), userController.toggleStatus);
router.post("/create", requireRole('admin'), userController.createUser);
router.put("/:id", requireRole('admin'), userController.updateUser);
router.delete("/:id", requireRole('admin'), userController.deleteUser);

module.exports = router;
