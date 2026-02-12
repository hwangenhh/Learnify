const express = require("express");
const router = express.Router();
const qaController = require("../controllers/qaController");
const { authRequired } = require("../middleware/authMiddleware");

// Public/Student routes
router.get("/course/:courseId", qaController.getCourseQuestions); // Ai xem cũng được
router.post("/questions", authRequired, qaController.postQuestion); // Phải login mới hỏi được

// Teacher routes
router.get("/teacher", authRequired, qaController.getTeacherQuestions);
router.post("/reply", authRequired, qaController.replyQuestion);
router.put("/answers/:id", authRequired, qaController.updateAnswer);
router.delete("/answers/:id", authRequired, qaController.deleteAnswer);

module.exports = router;
