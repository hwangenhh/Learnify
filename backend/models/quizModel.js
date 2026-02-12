const { pool } = require("../db/connect");

// ==========================================
// Quiz Model
// ==========================================
const Quiz = {
  getAll: async () => {
    const [rows] = await pool.query("SELECT * FROM quizzes WHERE is_active = 1");
    return rows;
  },

  getById: async (id) => {
    const [rows] = await pool.query("SELECT * FROM quizzes WHERE id = ? AND is_active = 1", [id]);
    return rows[0];
  },

  getByCourse: async (courseId) => {
    const [rows] = await pool.query(`
      SELECT q.* FROM quizzes q
      INNER JOIN lessons l ON q.lesson_id = l.id
      WHERE l.course_id = ? AND q.is_active = 1
    `, [courseId]);
    return rows;
  },

  getByLesson: async (lessonId) => {
    const [rows] = await pool.query("SELECT * FROM quizzes WHERE lesson_id = ? AND is_active = 1", [lessonId]);
    return rows;
  },

  create: async (data) => {
    const { lesson_id, title, description, time_limit, pass_score } = data;
    const [result] = await pool.query(
      "INSERT INTO quizzes (lesson_id, title, description, time_limit, pass_score) VALUES (?, ?, ?, ?, ?)",
      [lesson_id, title, description || null, time_limit || null, pass_score || 60]
    );
    return result;
  },

  update: async (id, data) => {
    const { title, description, time_limit, pass_score, is_active } = data;
    const [result] = await pool.query(
      `UPDATE quizzes SET title = ?, description = ?, time_limit = ?, pass_score = ?, is_active = ? WHERE id = ?`,
      [title, description, time_limit, pass_score, is_active !== undefined ? is_active : 1, id]
    );
    return result;
  },

  delete: async (id) => {
    const [result] = await pool.query("UPDATE quizzes SET is_active = 0 WHERE id = ?", [id]);
    return result;
  }
};

// ==========================================
// QuizQuestion Model
// ==========================================
const QuizQuestion = {
  getByQuiz: async (quizId) => {
    const [rows] = await pool.query(
      "SELECT * FROM quiz_questions WHERE quiz_id = ? ORDER BY order_index",
      [quizId]
    );
    return rows;
  },

  getById: async (id) => {
    const [rows] = await pool.query("SELECT * FROM quiz_questions WHERE id = ?", [id]);
    return rows[0];
  },

  create: async (data) => {
    const { quiz_id, question_text, question_type, order_index, points } = data;
    const [result] = await pool.query(
      "INSERT INTO quiz_questions (quiz_id, question_text, question_type, order_index, points) VALUES (?, ?, ?, ?, ?)",
      [quiz_id, question_text, question_type || 'single', order_index || 0, points || 1]
    );
    return result;
  },

  update: async (id, data) => {
    const { question_text, question_type, order_index, points } = data;
    const [result] = await pool.query(
      "UPDATE quiz_questions SET question_text = ?, question_type = ?, order_index = ?, points = ? WHERE id = ?",
      [question_text, question_type, order_index, points, id]
    );
    return result;
  },

  delete: async (id) => {
    const [result] = await pool.query("DELETE FROM quiz_questions WHERE id = ?", [id]);
    return result;
  }
};

// ==========================================
// QuizOption Model
// ==========================================
const QuizOption = {
  getByQuestion: async (questionId) => {
    const [rows] = await pool.query(
      "SELECT * FROM quiz_options WHERE question_id = ? ORDER BY order_index",
      [questionId]
    );
    return rows;
  },

  create: async (data) => {
    const { question_id, option_text, is_correct, order_index } = data;
    const [result] = await pool.query(
      "INSERT INTO quiz_options (question_id, option_text, is_correct, order_index) VALUES (?, ?, ?, ?)",
      [question_id, option_text, is_correct || 0, order_index || 0]
    );
    return result;
  },

  update: async (id, data) => {
    const { option_text, is_correct, order_index } = data;
    const [result] = await pool.query(
      "UPDATE quiz_options SET option_text = ?, is_correct = ?, order_index = ? WHERE id = ?",
      [option_text, is_correct, order_index, id]
    );
    return result;
  },

  delete: async (id) => {
    const [result] = await pool.query("DELETE FROM quiz_options WHERE id = ?", [id]);
    return result;
  }
};

// ==========================================
// QuizAttempt Model
// ==========================================
const QuizAttempt = {
  create: async (userId, quizId) => {
    const [result] = await pool.query(
      "INSERT INTO quiz_attempts (user_id, quiz_id) VALUES (?, ?)",
      [userId, quizId]
    );
    return result;
  },

  getById: async (id) => {
    const [rows] = await pool.query("SELECT * FROM quiz_attempts WHERE id = ?", [id]);
    return rows[0];
  },

  getByUser: async (userId) => {
    const [rows] = await pool.query(`
      SELECT qa.*, q.title as quiz_title 
      FROM quiz_attempts qa
      INNER JOIN quizzes q ON qa.quiz_id = q.id
      WHERE qa.user_id = ?
      ORDER BY qa.started_at DESC
    `, [userId]);
    return rows;
  },

  getByQuizAndUser: async (quizId, userId) => {
    const [rows] = await pool.query(
      "SELECT * FROM quiz_attempts WHERE quiz_id = ? AND user_id = ? ORDER BY started_at DESC",
      [quizId, userId]
    );
    return rows;
  },

  updateScore: async (attemptId, score, totalQuestions, correctAnswers) => {
    const [result] = await pool.query(
      "UPDATE quiz_attempts SET score = ?, total_questions = ?, correct_answers = ?, finished_at = NOW() WHERE id = ?",
      [score, totalQuestions, correctAnswers, attemptId]
    );
    return result;
  }
};

// ==========================================
// QuizAttemptAnswer Model
// ==========================================
const QuizAttemptAnswer = {
  saveAnswer: async (attemptId, questionId, optionId, isCorrect) => {
    const [result] = await pool.query(
      "INSERT INTO quiz_attempt_answers (attempt_id, question_id, option_id, is_correct) VALUES (?, ?, ?, ?)",
      [attemptId, questionId, optionId, isCorrect]
    );
    return result;
  },

  getByAttempt: async (attemptId) => {
    const [rows] = await pool.query(`
      SELECT qaa.*, qq.question_text, qo.option_text
      FROM quiz_attempt_answers qaa
      LEFT JOIN quiz_questions qq ON qaa.question_id = qq.id
      LEFT JOIN quiz_options qo ON qaa.option_id = qo.id
      WHERE qaa.attempt_id = ?
    `, [attemptId]);
    return rows;
  }
};

module.exports = { Quiz, QuizQuestion, QuizOption, QuizAttempt, QuizAttemptAnswer };
