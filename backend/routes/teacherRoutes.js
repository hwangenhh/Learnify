const express = require('express');
const router = express.Router();
const teacherStatsController = require('../controllers/teacherStatsController');
const { authRequired, requireRole } = require('../middleware/authMiddleware');

// Tất cả routes yêu cầu đăng nhập và role teacher
router.use(authRequired);
router.use(requireRole('teacher', 'admin'));

// GET /api/teacher/stats - Thống kê tổng quan
router.get('/stats', teacherStatsController.getTeacherStats);

// GET /api/teacher/courses - Danh sách khóa học với stats
router.get('/courses', teacherStatsController.getTeacherCourses);

// GET /api/teacher/students - Học viên gần đây
router.get('/students', teacherStatsController.getRecentStudents);

module.exports = router;
