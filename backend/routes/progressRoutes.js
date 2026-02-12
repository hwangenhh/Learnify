const express = require("express");
const router = express.Router();
const progressController = require("../controllers/progressController");
const { authRequired } = require("../middleware/authMiddleware");

// Lấy "Khóa học của tôi" với tiến độ
router.get("/my-courses", authRequired, progressController.getMyCoursesWithProgress);

// Lấy tiến độ theo khóa học
router.get("/course/:courseId", authRequired, progressController.getCourseProgress);

// Lấy tiến độ chi tiết (bao gồm video % và quiz status)
router.get("/course/:courseId/detailed", authRequired, progressController.getDetailedProgress);

// Đánh dấu hoàn thành bài học
router.post("/complete", authRequired, progressController.markComplete);

// Bỏ đánh dấu hoàn thành
router.post("/incomplete", authRequired, progressController.markIncomplete);

// Cập nhật thời gian xem video
router.post("/watch-time", authRequired, progressController.updateWatchTime);

// Cập nhật tiến độ xem video (%)
router.post("/video-progress", authRequired, progressController.updateVideoProgress);

// Cập nhật bài học cuối cùng đang xem (để tiếp tục học lần sau)
router.post("/last-lesson", authRequired, progressController.updateLastLesson);

// Lấy bài học cuối cùng của user trong khóa học
router.get("/last-lesson/:courseId", authRequired, progressController.getLastLesson);

module.exports = router;

