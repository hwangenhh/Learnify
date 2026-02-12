const path = require("path");
require("dotenv").config(); // Load env vars first
const express = require("express");
const morgan = require("morgan");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const quizRoutes = require("./routes/quizRoutes");
const chatRoutes = require("./routes/chatRoutes");
const OpenAI = require("openai");

// OpenAI - optional (chỉ cần cho tính năng chatbot AI)
let openai = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  console.log("✅ OpenAI initialized");
} else {
  console.log("⚠️ OPENAI_API_KEY không có - tính năng AI chatbot sẽ không hoạt động");
}

module.exports = openai;

// DB
const { pool } = require("./db/connect");
(async () => {
  try {
    const [rows] = await pool.query("DESCRIBE users");
    const cols = rows.map(r => r.Field);
    if (!cols.includes('status')) {
      await pool.query("ALTER TABLE users ADD COLUMN status VARCHAR(20) DEFAULT 'active'");
      console.log("🛠️ Added 'status' column to users table");
    }
    if (!cols.includes('is_deleted')) {
      await pool.query("ALTER TABLE users ADD COLUMN is_deleted TINYINT(1) DEFAULT 0");
      console.log("🛠️ Added 'is_deleted' column to users table");
    }
    if (!cols.includes('created_at')) {
      await pool.query("ALTER TABLE users ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP");
      console.log("🛠️ Added 'created_at' column to users table");
    }

    // --- Blog Migration ---
    await pool.query(`
      CREATE TABLE IF NOT EXISTS blog_posts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        author_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        slug VARCHAR(255) NOT NULL UNIQUE,
        content TEXT NOT NULL,
        thumbnail VARCHAR(255),
        status ENUM('draft', 'published') DEFAULT 'draft',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // --- Course Migration: rejection_reason ---
    const [courseRows] = await pool.query("DESCRIBE courses");
    const courseCols = courseRows.map(r => r.Field);
    if (!courseCols.includes('rejection_reason')) {
      await pool.query("ALTER TABLE courses ADD COLUMN rejection_reason TEXT");
      console.log("🛠️ Added 'rejection_reason' to courses");
    }

    // --- Category Migration: parent_id ---
    const [catRows] = await pool.query("DESCRIBE course_categories");
    const catCols = catRows.map(r => r.Field);
    if (!catCols.includes('parent_id')) {
      await pool.query("ALTER TABLE course_categories ADD COLUMN parent_id INT DEFAULT NULL");
      console.log("🛠️ Added 'parent_id' to course_categories");
    }
  } catch (err) {
    console.error("❌ Auto-migration error:", err.message);
  }
})();

const app = express();
const frontendPath = path.join(__dirname, "..", "frontend"); // 🔥 Đường dẫn tới frontend

// Middlewares
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors({ origin: true, credentials: true }));

// Routes API
app.use("/api/courses", require("./routes/courseRoutes"));
app.use("/api/categories", require("./routes/categoryRoutes"));
app.use("/api/enrollments", require("./routes/enrollmentRoutes"));
app.use("/api/quizzes", quizRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/qa", require("./routes/qaRoutes"));
app.use("/api/teacher", require("./routes/teacherRoutes"));
app.use("/api/finance", require("./routes/financialRoutes"));
app.use("/api/blog", require("./routes/blogRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/progress", require("./routes/progressRoutes"));
app.use("/api/search", require("./routes/searchRoutes")); // Semantic Search
app.use("/api", require("./routes/reviewRoutes")); // Review routes

// --- Create Notifications Table ---
(async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        sender_id INT,
        course_id INT,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        type ENUM('announcement', 'system', 'reminder') DEFAULT 'announcement',
        is_read TINYINT(1) DEFAULT 0,
        read_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_read (user_id, is_read)
      )
    `);
    console.log("✅ Notifications table ready");
  } catch (err) {
    console.error("❌ Create notifications table error:", err.message);
  }
})();

// --- Create Lesson Progress Table ---
(async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS lesson_progress (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        lesson_id INT NOT NULL,
        course_id INT NOT NULL,
        completed TINYINT(1) DEFAULT 0,
        completed_at TIMESTAMP NULL,
        watch_time INT DEFAULT 0,
        video_progress INT DEFAULT 0 COMMENT 'Tiến độ xem video (%)',
        video_duration INT DEFAULT 0 COMMENT 'Thời lượng video (giây)',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_user_lesson (user_id, lesson_id),
        INDEX idx_user_course (user_id, course_id)
      )
    `);

    // Migration: Thêm cột video_progress và video_duration nếu chưa có
    const [cols] = await pool.query("DESCRIBE lesson_progress");
    const colNames = cols.map(c => c.Field);

    if (!colNames.includes('video_progress')) {
      await pool.query("ALTER TABLE lesson_progress ADD COLUMN video_progress INT DEFAULT 0 COMMENT 'Tiến độ xem video (%)'");
      console.log("🛠️ Added 'video_progress' to lesson_progress");
    }
    if (!colNames.includes('video_duration')) {
      await pool.query("ALTER TABLE lesson_progress ADD COLUMN video_duration INT DEFAULT 0 COMMENT 'Thời lượng video (giây)'");
      console.log("🛠️ Added 'video_duration' to lesson_progress");
    }

    console.log("✅ Lesson progress table ready");
  } catch (err) {
    console.error("❌ Create lesson_progress table error:", err.message);
  }
})();

// Static frontend
app.use(express.static(path.join(__dirname, "../frontend")));
app.use("/HINH_ANH", express.static(path.join(__dirname, "../HINH_ANH")));

// Page Routes
app.get("/", (_req, res) => res.sendFile(path.join(frontendPath, "signin.html")));
app.get("/home", (_req, res) => res.sendFile(path.join(frontendPath, "index.html")));
app.get("/courses", (_req, res) => res.sendFile(path.join(frontendPath, "courses.html")));
app.get("/signin", (_req, res) => res.sendFile(path.join(frontendPath, "signin.html")));
app.get("/signup", (_req, res) => res.sendFile(path.join(frontendPath, "signup.html")));
app.get("/dashboard", (_req, res) => res.sendFile(path.join(frontendPath, "dashboard.html")));

// Global error handler
app.use((err, _req, res, _next) => {
  console.error("UNCAUGHT ERROR:", err);
  if (!res.headersSent)
    res.status(500).json({ message: "Internal server error" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Learnify running: http://localhost:${PORT}`);
});
