const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { requireRole, optionalAuth } = require('../middleware/authMiddleware');

// Public: Lấy danh sách đánh giá của khóa học
router.get('/courses/:courseId/reviews', reviewController.getReviewsByCourse);

// Authenticated: Lấy đánh giá của user hiện tại cho khóa học
router.get('/courses/:courseId/my-review', requireRole('student', 'teacher', 'admin'), reviewController.getUserReview);

// Authenticated: Tạo đánh giá mới
router.post('/courses/:courseId/reviews', requireRole('student', 'teacher', 'admin'), reviewController.createReview);

// Authenticated: Xóa đánh giá
router.delete('/reviews/:reviewId', requireRole('student', 'teacher', 'admin'), reviewController.deleteReview);

module.exports = router;
