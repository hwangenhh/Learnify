const { Quiz, QuizQuestion, QuizOption, QuizAttempt, QuizAttemptAnswer } = require("../models/quizModel");

// ==========================================
// Quiz CRUD
// ==========================================

// Lấy tất cả quizzes theo course
exports.getQuizzesByCourse = async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const quizzes = await Quiz.getByCourse(courseId);
    res.json(quizzes || []);
  } catch (err) {
    console.error("❌ getQuizzesByCourse error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Lấy quizzes theo lesson
exports.getQuizzesByLesson = async (req, res) => {
  try {
    const lessonId = req.params.lessonId;
    console.log("📌 getQuizzesByLesson - lessonId:", lessonId);

    const quizzes = await Quiz.getByLesson(lessonId);
    console.log("✅ Quizzes found:", quizzes?.length || 0);
    res.json(quizzes || []);
  } catch (err) {
    console.error("❌ getQuizzesByLesson error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Lấy quiz theo id (bao gồm câu hỏi + options)
exports.getQuizDetail = async (req, res) => {
  try {
    const quizId = req.params.id;
    const quiz = await Quiz.getById(quizId);

    if (!quiz) {
      return res.status(404).json({ error: "Quiz không tồn tại" });
    }

    const questions = await QuizQuestion.getByQuiz(quizId);

    // Lấy options cho từng câu hỏi
    for (let i = 0; i < questions.length; i++) {
      questions[i].options = await QuizOption.getByQuestion(questions[i].id);
    }

    res.json({ quiz, questions });
  } catch (err) {
    console.error("❌ getQuizDetail error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Tạo quiz mới
exports.createQuiz = async (req, res) => {
  try {
    const data = req.body;
    if (!data.lesson_id || !data.title) {
      return res.status(400).json({ error: "lesson_id và title là bắt buộc" });
    }

    const result = await Quiz.create(data);
    res.status(201).json({
      message: "Tạo quiz thành công",
      quizId: result.insertId
    });
  } catch (err) {
    console.error("❌ createQuiz error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Cập nhật quiz
exports.updateQuiz = async (req, res) => {
  try {
    const quizId = req.params.id;
    const data = req.body;

    const result = await Quiz.update(quizId, data);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Quiz không tồn tại" });
    }
    res.json({ message: "Cập nhật quiz thành công" });
  } catch (err) {
    console.error("❌ updateQuiz error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Xóa quiz (soft delete)
exports.deleteQuiz = async (req, res) => {
  try {
    const quizId = req.params.id;
    const result = await Quiz.delete(quizId);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Quiz không tồn tại" });
    }
    res.json({ message: "Xóa quiz thành công" });
  } catch (err) {
    console.error("❌ deleteQuiz error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ==========================================
// Question CRUD
// ==========================================

// Import questions from JSON/CSV data
exports.importQuestions = async (req, res) => {
  try {
    const quizId = req.params.quizId;
    const { questions } = req.body; // Expecting array of objects

    if (!questions || !Array.isArray(questions)) {
      return res.status(400).json({ error: "Dữ liệu không hợp lệ. Cần danh sách câu hỏi." });
    }

    let count = 0;
    // Get existing question count for ordering
    const existing = await QuizQuestion.getByQuiz(quizId);
    let startOrder = existing ? existing.length : 0;

    for (const q of questions) {
      if (!q.text) continue;

      // 1. Create Question
      const qResult = await QuizQuestion.create({
        quiz_id: quizId,
        question_text: q.text,
        question_type: q.type || 'single', // single/multiple
        order_index: startOrder + count,
        points: q.points || 1
      });
      const qId = qResult.insertId;
      count++;

      // 2. Create Options
      if (q.options && Array.isArray(q.options)) {
        let optOrder = 0;
        for (const opt of q.options) {
          await QuizOption.create({
            question_id: qId,
            option_text: opt.text,
            is_correct: opt.correct ? 1 : 0,
            order_index: optOrder++
          });
        }
      }
    }

    res.json({ message: `Đã nhập thành công ${count} câu hỏi.` });

  } catch (err) {
    console.error("❌ importQuestions error:", err);
    res.status(500).json({ error: err.message });
  }
};


// Thêm câu hỏi vào quiz
exports.addQuestion = async (req, res) => {
  try {
    const quizId = req.params.quizId;
    const { question_text, question_type, order_index, points, options } = req.body;

    if (!question_text) {
      return res.status(400).json({ error: "question_text là bắt buộc" });
    }

    const result = await QuizQuestion.create({
      quiz_id: quizId,
      question_text,
      question_type: question_type || 'single',
      order_index: order_index || 0,
      points: points || 1
    });

    const questionId = result.insertId;

    // Nếu có options, thêm luôn
    if (options && Array.isArray(options) && options.length > 0) {
      for (let i = 0; i < options.length; i++) {
        await QuizOption.create({
          question_id: questionId,
          option_text: options[i].option_text,
          is_correct: options[i].is_correct || 0,
          order_index: i
        });
      }
    }

    res.status(201).json({
      message: "Thêm câu hỏi thành công",
      questionId
    });
  } catch (err) {
    console.error("❌ addQuestion error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Cập nhật câu hỏi
exports.updateQuestion = async (req, res) => {
  try {
    const questionId = req.params.questionId;
    const data = req.body;

    const result = await QuizQuestion.update(questionId, data);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Câu hỏi không tồn tại" });
    }
    res.json({ message: "Cập nhật câu hỏi thành công" });
  } catch (err) {
    console.error("❌ updateQuestion error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Xóa câu hỏi
exports.deleteQuestion = async (req, res) => {
  try {
    const questionId = req.params.questionId;
    const result = await QuizQuestion.delete(questionId);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Câu hỏi không tồn tại" });
    }
    res.json({ message: "Xóa câu hỏi thành công" });
  } catch (err) {
    console.error("❌ deleteQuestion error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ==========================================
// Option CRUD
// ==========================================

// Thêm option cho câu hỏi
exports.addOption = async (req, res) => {
  try {
    const questionId = req.params.questionId;
    const { option_text, is_correct, order_index } = req.body;

    if (!option_text) {
      return res.status(400).json({ error: "option_text là bắt buộc" });
    }

    const result = await QuizOption.create({
      question_id: questionId,
      option_text,
      is_correct: is_correct || 0,
      order_index: order_index || 0
    });

    res.status(201).json({
      message: "Thêm option thành công",
      optionId: result.insertId
    });
  } catch (err) {
    console.error("❌ addOption error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Cập nhật option
exports.updateOption = async (req, res) => {
  try {
    const optionId = req.params.optionId;
    const data = req.body;

    const result = await QuizOption.update(optionId, data);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Option không tồn tại" });
    }
    res.json({ message: "Cập nhật option thành công" });
  } catch (err) {
    console.error("❌ updateOption error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Xóa option
exports.deleteOption = async (req, res) => {
  try {
    const optionId = req.params.optionId;
    const result = await QuizOption.delete(optionId);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Option không tồn tại" });
    }
    res.json({ message: "Xóa option thành công" });
  } catch (err) {
    console.error("❌ deleteOption error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ==========================================
// Quiz Taking (Làm bài)
// ==========================================

// Bắt đầu quiz
exports.startQuiz = async (req, res) => {
  try {
    const { quizId, userId } = req.body;

    if (!quizId || !userId) {
      return res.status(400).json({ error: "quizId và userId là bắt buộc" });
    }

    const result = await QuizAttempt.create(userId, quizId);
    res.json({
      attemptId: result.insertId,
      message: "Bắt đầu làm bài"
    });
  } catch (err) {
    console.error("❌ startQuiz error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Nộp bài quiz
exports.submitQuiz = async (req, res) => {
  try {
    const { attemptId, answers } = req.body;

    if (!attemptId || !answers || !Array.isArray(answers)) {
      return res.status(400).json({ error: "attemptId và answers là bắt buộc" });
    }

    if (answers.length === 0) {
      return res.status(400).json({ error: "Không có câu trả lời" });
    }

    let correctCount = 0;

    // Lưu từng câu trả lời
    for (const ans of answers) {
      if (ans.isCorrect) correctCount++;
      await QuizAttemptAnswer.saveAnswer(
        attemptId,
        ans.questionId,
        ans.optionId,
        ans.isCorrect ? 1 : 0
      );
    }

    const totalQuestions = answers.length;
    const score = Math.round((correctCount / totalQuestions) * 100);

    await QuizAttempt.updateScore(attemptId, score, totalQuestions, correctCount);

    res.json({
      message: "Nộp bài thành công",
      score,
      correctCount,
      totalQuestions
    });
  } catch (err) {
    console.error("❌ submitQuiz error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ==========================================
// Lịch sử làm bài
// ==========================================

// Lấy lịch sử làm bài của user
exports.getUserAttempts = async (req, res) => {
  try {
    const userId = req.params.userId;
    const attempts = await QuizAttempt.getByUser(userId);
    res.json(attempts || []);
  } catch (err) {
    console.error("❌ getUserAttempts error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Lấy lịch sử làm bài của user cho quiz cụ thể
exports.getQuizAttempts = async (req, res) => {
  try {
    const { quizId, userId } = req.params;
    const attempts = await QuizAttempt.getByQuizAndUser(quizId, userId);
    res.json(attempts || []);
  } catch (err) {
    console.error("❌ getQuizAttempts error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Lấy chi tiết một attempt
exports.getAttemptDetail = async (req, res) => {
  try {
    const attemptId = req.params.attemptId;
    const attempt = await QuizAttempt.getById(attemptId);

    if (!attempt) {
      return res.status(404).json({ error: "Attempt không tồn tại" });
    }

    const answers = await QuizAttemptAnswer.getByAttempt(attemptId);
    res.json({ attempt, answers: answers || [] });
  } catch (err) {
    console.error("❌ getAttemptDetail error:", err);
    res.status(500).json({ error: err.message });
  }
};
