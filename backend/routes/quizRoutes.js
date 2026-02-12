const express = require("express");
const router = express.Router();
const quizController = require("../controllers/quizController");

// ==========================================
// Quiz Routes
// ==========================================

// Lấy tất cả quizzes theo course
router.get("/course/:courseId", quizController.getQuizzesByCourse);

// Lấy quizzes theo lesson
router.get("/lesson/:lessonId", quizController.getQuizzesByLesson);

// Lấy chi tiết quiz theo ID (kèm câu hỏi + options)
router.get("/:id", quizController.getQuizDetail);

// Tạo quiz mới
router.post("/", quizController.createQuiz);

// Cập nhật quiz
router.put("/:id", quizController.updateQuiz);

// Xóa quiz
router.delete("/:id", quizController.deleteQuiz);

// ==========================================
// Question Routes
// ==========================================

// Import câu hỏi từ file
router.post("/:quizId/import", quizController.importQuestions);

// Thêm câu hỏi vào quiz
router.post("/:quizId/questions", quizController.addQuestion);

// Cập nhật câu hỏi
router.put("/questions/:questionId", quizController.updateQuestion);

// Xóa câu hỏi
router.delete("/questions/:questionId", quizController.deleteQuestion);

// ==========================================
// Option Routes
// ==========================================

// Thêm option cho câu hỏi
router.post("/questions/:questionId/options", quizController.addOption);

// Cập nhật option
router.put("/options/:optionId", quizController.updateOption);

// Xóa option
router.delete("/options/:optionId", quizController.deleteOption);

// ==========================================
// Quiz Taking (Làm bài)
// ==========================================

// Bắt đầu quiz
router.post("/start", quizController.startQuiz);

// Nộp bài quiz
router.post("/submit", quizController.submitQuiz);

// ==========================================
// Lịch sử làm bài
// ==========================================

// Lấy lịch sử làm bài của user
router.get("/attempts/user/:userId", quizController.getUserAttempts);

// Lấy lịch sử làm bài của user cho quiz cụ thể
router.get("/attempts/:quizId/user/:userId", quizController.getQuizAttempts);

// Lấy chi tiết một attempt
router.get("/attempts/:attemptId/detail", quizController.getAttemptDetail);

module.exports = router;


