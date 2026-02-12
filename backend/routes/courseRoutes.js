const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();
const courseController = require("../controllers/courseController");

const { requireRole, optionalAuth } = require("../middleware/authMiddleware");

// Lấy danh sách khóa học
router.get("/", optionalAuth, courseController.getAllCourses);
router.get("/featured", courseController.getFeaturedCourses);
router.get("/:id", courseController.getCourseById);

// API: Lấy chi tiết 1 khóa học (gồm lessons)
router.get("/:id/detail", courseController.getCourseDetail);

// Thanh toán khóa học
router.post("/checkout", courseController.checkout);

// =====================
// TEACHER ROUTES
// =====================
// Tạo khóa học
router.post(
    "/",
    requireRole("teacher", "admin"),
    courseController.createCourse
);

// Tạo bài học
router.post(
    "/lessons",
    requireRole("teacher", "admin"),
    courseController.createLesson
);

// Cập nhật bài học
router.put(
    "/lessons/:id",
    requireRole("teacher", "admin"),
    courseController.updateLesson
);

// Xóa bài học
router.delete(
    "/lessons/:id",
    requireRole("teacher", "admin"),
    courseController.deleteLesson
);

// Cập nhật tài liệu bài học
router.put(
    "/lessons/:id/materials",
    requireRole("teacher", "admin"),
    courseController.updateLessonMaterials
);

// Tạo Quiz
router.post(
    "/quizzes",
    requireRole("teacher", "admin"),
    courseController.createQuiz
);

// Cập nhật khóa học
router.put(
    "/:id",
    requireRole("teacher", "admin"),
    courseController.updateCourse
);

// Xóa khóa học
router.delete(
    "/:id",
    requireRole("teacher", "admin"),
    courseController.deleteCourse
);

// Xuất bản khóa học (draft -> published)
router.put(
    "/:id/publish",
    requireRole("teacher", "admin"),
    courseController.publishCourse
);


// =====================
// ADMIN ROUTES
// =====================
router.get(
    "/admin/list",
    requireRole("admin"),
    courseController.listAdminCourses
);

router.post(
    "/admin/moderate",
    requireRole("admin"),
    courseController.updateCourseModeration
);

// Kiểm tra trạng thái xóa khóa học (Admin & Teacher)
router.get(
    "/:id/delete-status",
    requireRole("teacher", "admin"),
    courseController.checkCourseDeleteStatus
);

module.exports = router;
