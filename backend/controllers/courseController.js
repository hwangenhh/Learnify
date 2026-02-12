const fs = require('fs');
const path = require('path');
const { pool } = require("../db/connect");
const Course = require("../models/courseModel");
const { Quiz } = require("../models/quizModel");
const Notification = require("../models/notificationModel");

// --- LOGGING HELPER ---
const logFile = path.join(__dirname, '../activity.log');
function logAction(userId, action, payload) {
  const timestamp = new Date().toLocaleString('vi-VN');
  const msg = `[${timestamp}] USER_ID:${userId} | ACTION:${action} | DATA:${JSON.stringify(payload)}\n`;

  // 1. Log to Console
  console.log(`📝 ACTIVITY: ${msg.trim()}`);

  // 2. Log to File
  fs.appendFile(logFile, msg, (err) => {
    if (err) console.error("Logging failed:", err);
  });
}
// ----------------------

// Lấy tất cả khóa học
exports.getAllCourses = async (req, res) => {
  try {
    // Nếu có user login (từ optionalAuth), truyền userId để loại trừ khóa học đã mua
    const userId = req.user ? (req.user.sub || req.user.id) : null;
    const userRole = req.user ? req.user.role : null;

    // Nếu có param ?my=true và user là teacher/admin, lấy khóa học của họ (kể cả draft)
    const showMyCourses = req.query.my === 'true';
    let teacherId = null;

    if (showMyCourses && userId && ['teacher', 'admin'].includes(userRole)) {
      teacherId = userId;
    }

    // DEBUG LOG
    console.log('📚 getAllCourses - userId:', userId, '| role:', userRole, '| my:', showMyCourses, '| teacherId:', teacherId);

    const rows = await Course.getAllCourses(userId, teacherId);

    // DEBUG: Log first course to check student_count
    if (rows.length > 0) {
      console.log('📚 First course:', rows[0].title, '| student_count:', rows[0].student_count);
    }

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi khi lấy danh sách khóa học" });
  }
};

// Lấy khóa học nổi bật
exports.getFeaturedCourses = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 6;
    const rows = await Course.getFeaturedCourses(limit);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi khi lấy danh sách khóa học nổi bật" });
  }
};

// Lấy chi tiết khóa học (bao gồm danh sách lessons)
// Ghi chú: nếu DB chưa có dữ liệu chi tiết (lessons), sẽ fallback đọc từ `backend/data/course-detail.json`
// Lấy chi tiết khóa học (bao gồm danh sách lessons)
// Ghi chú: nếu DB chưa có dữ liệu chi tiết (lessons), sẽ fallback đọc từ `backend/data/course-detail.json`
exports.getCourseDetail = async (req, res) => {
  try {
    const courseId = req.params.id;

    // Auto-migration: Ensure chapter_title column exists
    try {
      await pool.query("SELECT chapter_title FROM lessons LIMIT 1");
    } catch (e) {
      if (e.code === 'ER_BAD_FIELD_ERROR') {
        console.log("Adding chapter_title column...");
        await pool.query("ALTER TABLE lessons ADD COLUMN chapter_title VARCHAR(255) DEFAULT 'Chương 1'");
      }
    }

    // Try DB first
    const [courseRows] = await pool.execute("SELECT * FROM courses WHERE id = ?", [courseId]);

    let course = null;
    let lessons = [];
    let quizzes = [];

    if (courseRows.length) {
      course = courseRows[0];
      // Select with chapter_title and materials_url
      const [lessonRows] = await pool.execute(
        "SELECT id, title, video_url, content, lesson_type AS type, position, chapter_title, materials_url FROM lessons WHERE course_id = ? ORDER BY position ASC, id ASC",
        [courseId]
      );
      lessons = lessonRows;

      try {
        const [quizRows] = await pool.execute(
          "SELECT * FROM quizzes WHERE course_id = ? ORDER BY id ASC",
          [courseId]
        );
        quizzes = quizRows;
      } catch (e) {
        console.log("⚠️ Bảng quizzes chưa được tạo, bỏ qua.");
      }
    }

    // Fallback: if DB has no records or no lessons, try static JSON file
    if ((!course || !lessons.length)) {
      try {
        const filePath = path.join(__dirname, "../data/course-detail.json");
        if (fs.existsSync(filePath)) {
          const data = fs.readFileSync(filePath, 'utf-8');
          const fileCourse = JSON.parse(data);
          if (String(fileCourse.id) === String(courseId)) {
            return res.json(fileCourse);
          }
        }
      } catch (e) {
        console.warn('Không thể đọc file course-detail.json:', e.message);
      }
    }

    if (!course) {
      return res.status(404).json({ message: "Khóa học không tồn tại" });
    }

    // Return DB-assembled object
    res.json({
      ...course,
      lessons,
      quizzes
    });
  } catch (err) {
    console.error("❌ getCourseDetail error:", err);
    res.status(500).json({ message: "Lỗi khi lấy chi tiết khóa học" });
  }
};

// Thanh toán khóa học
exports.checkout = async (req, res) => {
  try {
    const { user_id, course_id, payment_method } = req.body;

    // Kiểm tra đã đăng ký chưa
    const [existing] = await pool.execute(
      "SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?",
      [user_id, course_id]
    );

    if (existing.length > 0) {
      return res.json({ message: "Bạn đã đăng ký khóa học này rồi", course_id });
    }

    // Giả lập thanh toán thành công
    await pool.execute(
      "INSERT INTO enrollments (user_id, course_id, status) VALUES (?, ?, ?)",
      [user_id, course_id, "active"]
    );

    res.json({ message: "Thanh toán thành công", course_id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi khi thanh toán" });
  }
};

exports.getCoursesByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const rows = await Course.getCoursesByCategory(categoryId);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.createCourse = async (req, res) => {
  try {
    const result = await Course.createCourse(req.body);
    res.json({ message: "Course created", id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Lấy thông tin cơ bản của 1 khóa học (theo id)
exports.getCourseById = async (req, res) => {
  try {
    const courseId = req.params.id;
    const course = await Course.getCourseById(courseId);

    if (!course) {
      return res.status(404).json({ message: "Khóa học không tồn tại" });
    }

    res.json(course);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi khi lấy thông tin khóa học" });
  }
};

// Cập nhật thông tin khóa học
exports.updateCourse = async (req, res) => {
  try {
    const courseId = req.params.id;
    const { title, teacher_id } = req.body;

    // Kiểm tra trùng tên khóa học (trừ chính nó)
    if (title && teacher_id) {
      const [existing] = await pool.execute(
        "SELECT id FROM courses WHERE teacher_id = ? AND title = ? AND id != ? AND status != 'deleted'",
        [teacher_id, title.trim(), courseId]
      );
      if (existing.length > 0) {
        return res.status(400).json({ message: "Khóa học đã tồn tại" });
      }
    }

    const result = await Course.updateCourse(courseId, req.body);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Không tìm thấy khóa học để cập nhật" });
    }

    res.json({ message: "Cập nhật khóa học thành công" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi khi cập nhật khóa học" });
  }
};

// Xóa khóa học (dựa theo role)
// - Teacher: chỉ được soft delete (ẩn)
// - Admin: có thể hard delete nếu không có ai đăng ký HOẶC đã ẩn quá 1 năm
exports.deleteCourse = async (req, res) => {
  try {
    const courseId = req.params.id;
    const userRole = req.user?.role;
    const hardDelete = req.query.hard === 'true'; // Query param để xác định loại xóa

    // Lấy thông tin khóa học (bao gồm cả đã xóa)
    const course = await Course.getCourseByIdIncludeDeleted(courseId);
    if (!course) {
      return res.status(404).json({ message: "Không tìm thấy khóa học" });
    }

    // ========== TEACHER: Chỉ được soft delete ==========
    // ========== TEACHER: Có thể soft delete HOẶC hard delete (nếu chưa có ai đăng ký) ==========
    if (userRole === 'teacher') {
      // Kiểm tra xem teacher có phải chủ khóa học không
      const teacherId = req.user?.sub || req.user?.id;
      if (Number(course.teacher_id) !== Number(teacherId)) {
        return res.status(403).json({ message: "Bạn không có quyền thao tác trên khóa học này" });
      }

      if (!hardDelete) {
        // Soft delete
        const result = await Course.softDeleteCourse(courseId);
        if (result.affectedRows === 0) {
          return res.status(404).json({ message: "Không tìm thấy khóa học để ẩn" });
        }
        logAction(teacherId, 'SOFT_DELETE_COURSE', { courseId, title: course.title });
        return res.json({ message: "Đã ẩn khóa học thành công", type: "soft_delete" });
      } else {
        // Hard delete - Chỉ cho phép nếu enrollmentCount === 0
        const enrollmentCount = await Course.countEnrollments(courseId);
        if (enrollmentCount === 0) {
          await Course.hardDeleteCourse(courseId);
          logAction(teacherId, 'TEACHER_HARD_DELETE_COURSE', { courseId, title: course.title });
          return res.json({ message: "Đã xóa vĩnh viễn khóa học thành công", type: "hard_delete" });
        } else {
          return res.status(400).json({
            message: `Không thể xóa vĩnh viễn khóa học này vì đã có ${enrollmentCount} học viên đăng ký. Bạn chỉ có thể ẩn khóa học.`,
            enrollmentCount
          });
        }
      }
    }

    // ========== ADMIN: Có thể soft delete hoặc hard delete ==========
    if (userRole === 'admin') {
      if (!hardDelete) {
        // Admin soft delete
        const result = await Course.softDeleteCourse(courseId);
        if (result.affectedRows === 0) {
          return res.status(404).json({ message: "Không tìm thấy khóa học để ẩn" });
        }

        logAction(req.user?.id, 'ADMIN_SOFT_DELETE_COURSE', { courseId, title: course.title });
        return res.json({
          message: "Đã ẩn khóa học thành công",
          type: "soft_delete"
        });
      }

      // Admin hard delete - Kiểm tra điều kiện
      const enrollmentCount = await Course.countEnrollments(courseId);

      // Điều kiện 1: Không có ai đăng ký
      if (enrollmentCount === 0) {
        const result = await Course.hardDeleteCourse(courseId);
        logAction(req.user?.id, 'ADMIN_HARD_DELETE_COURSE', {
          courseId,
          title: course.title,
          reason: 'no_enrollments'
        });
        return res.json({
          message: "Đã xóa vĩnh viễn khóa học thành công",
          type: "hard_delete"
        });
      }

      // Điều kiện 2: Đã ẩn quá 1 năm
      if (course.status === 'deleted') {
        const updatedAt = new Date(course.updated_at);
        const oneYearAgo = new Date();
        oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

        if (updatedAt < oneYearAgo) {
          const result = await Course.hardDeleteCourse(courseId);
          logAction(req.user?.id, 'ADMIN_HARD_DELETE_COURSE', {
            courseId,
            title: course.title,
            reason: 'hidden_over_1_year'
          });
          return res.json({
            message: "Đã xóa vĩnh viễn khóa học thành công (đã ẩn quá 1 năm)",
            type: "hard_delete"
          });
        }
      }

      // Không đủ điều kiện hard delete
      return res.status(400).json({
        message: `Không thể xóa vĩnh viễn khóa học này. Khóa học có ${enrollmentCount} học viên đăng ký và chưa ẩn đủ 1 năm.`,
        enrollmentCount: enrollmentCount,
        canHardDelete: false
      });
    }

    return res.status(403).json({ message: "Bạn không có quyền thực hiện hành động này" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi khi xóa khóa học" });
  }
};

// ==========================================
// TEACHER ACTIONS
// ==========================================

// Tạo khóa học mới
exports.createCourse = async (req, res) => {
  try {
    const { title, description, price, category_id, cover_image } = req.body;
    const teacher_id = req.user.sub; // Lấy từ token

    // Validate required fields
    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Tên khóa học là bắt buộc" });
    }
    if (!category_id) {
      return res.status(400).json({ message: "Danh mục là bắt buộc" });
    }
    if (price === undefined || price === null || price === '') {
      return res.status(400).json({ message: "Giá là bắt buộc (nhập 0 nếu miễn phí)" });
    }

    // Check duplicate title for this teacher
    const [existing] = await pool.execute(
      "SELECT id FROM courses WHERE teacher_id = ? AND title = ? AND status != 'deleted'",
      [teacher_id, title.trim()]
    );
    if (existing.length > 0) {
      return res.status(400).json({ message: "Khóa học đã tồn tại" });
    }

    // Status mặc định là 'draft'
    const [result] = await pool.execute(
      "INSERT INTO courses (teacher_id, category_id, title, description, price, cover_image, status) VALUES (?, ?, ?, ?, ?, ?, 'draft')",
      [teacher_id, category_id, title.trim(), description || '', price || 0, cover_image || null]
    );

    res.status(201).json({
      message: "Tạo khóa học thành công",
      courseId: result.insertId
    });
  } catch (err) {
    console.error("Create Course Error:", err);
    res.status(500).json({ message: "Lỗi khi tạo khóa học" });
  }
};

// Tạo bài học mới
exports.createLesson = async (req, res) => {
  try {
    // start with 'let' to allow reassignment
    let { course_id, title, video_url, content, type, position, chapter_title } = req.body;
    const teacher_id = req.user.sub;

    // Check ownership
    const [course] = await pool.execute("SELECT teacher_id FROM courses WHERE id = ?", [course_id]);
    if (!course.length) return res.status(404).json({ message: "Khóa học không tồn tại" });

    // TEMPORARY: Disable strict check for development message
    // if (course[0].teacher_id !== teacher_id && req.user.role !== 'admin') { ... }

    // Auto-calculate position if missing (Append to end of chapter)
    if (position === undefined || position === null || position === '') {
      const targetChapter = chapter_title || 'Chương 1';
      try {
        const [rows] = await pool.execute(
          "SELECT MAX(position) as maxPos FROM lessons WHERE course_id = ? AND chapter_title = ?",
          [course_id, targetChapter]
        );
        position = (rows[0].maxPos !== null ? rows[0].maxPos : 0) + 1;
      } catch (e) {
        // If table doesn't have chapter_title column yet or other error, fallback
        position = 99;
      }
    }

    const [result] = await pool.execute(
      "INSERT INTO lessons (course_id, title, video_url, content, lesson_type, position, chapter_title) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [course_id, title, video_url || '', content || '', type || 'video', position, chapter_title || 'Chương 1']
    );

    // LOG
    // Auto-create Quiz if type is 'quiz'
    if (type === 'quiz') {
      try {
        await Quiz.create({
          lesson_id: result.insertId,
          title: title,
          description: content || 'Bài kiểm tra trắc nghiệm',
          time_limit: 15,
          pass_score: 80
        });
        logAction(teacher_id, 'AUTO_CREATE_QUIZ', { lessonId: result.insertId });
      } catch (err) {
        console.error("Auto create quiz failed:", err);
      }
    }

    logAction(teacher_id, 'CREATE_LESSON', { course_id, title, chapter_title, type });

    res.status(201).json({
      message: "Tạo bài học thành công",
      lessonId: result.insertId
    });
  } catch (err) {
    console.error("Create Lesson Error:", err);
    res.status(500).json({ message: "Lỗi khi tạo bài học" });
  }
};

// Tạo Quiz
exports.createQuiz = async (req, res) => {
  try {
    const { course_id, title, description, time_limit } = req.body;
    const teacher_id = req.user.sub;

    const [course] = await pool.execute("SELECT teacher_id FROM courses WHERE id = ?", [course_id]);
    if (!course.length) return res.status(404).json({ message: "Khóa học không tồn tại" });

    if (course[0].teacher_id !== teacher_id && req.user.role !== 'admin') {
      return res.status(403).json({ message: "Không đủ quyền hạn" });
    }

    // Try insert with time_limit
    try {
      const [result] = await pool.execute(
        "INSERT INTO quizzes (course_id, title, description, time_limit) VALUES (?, ?, ?, ?)",
        [course_id, title, description || '', time_limit || 0]
      );
      return res.status(201).json({ message: "Tạo Quiz thành công", quizId: result.insertId });
    } catch (e) {
      // Fallback for old schema
      const [resultRetry] = await pool.execute(
        "INSERT INTO quizzes (course_id, title, description) VALUES (?, ?, ?)",
        [course_id, title, description || '']
      );
      return res.status(201).json({ message: "Tạo Quiz thành công", quizId: resultRetry.insertId });
    }

  } catch (err) {
    console.error("Create Quiz Error:", err);
    res.status(500).json({ message: "Lỗi khi tạo Quiz" });
  }
};
// Cập nhật bài học
exports.updateLesson = async (req, res) => {
  try {
    const lessonId = req.params.id;
    const { title, video_url, content, type, position, chapter_title } = req.body;
    const teacher_id = req.user.sub;

    // Get current lesson data
    const [lessons] = await pool.execute(
      "SELECT l.*, c.teacher_id as course_teacher_id FROM lessons l JOIN courses c ON l.course_id = c.id WHERE l.id = ?",
      [lessonId]
    );

    if (!lessons.length) return res.status(404).json({ message: "Bài học không tồn tại" });
    const currentLesson = lessons[0];

    // TEMPORARY: Disable strict check for development
    // if (currentLesson.course_teacher_id !== teacher_id && req.user.role !== 'admin') {
    //   return res.status(403).json({ message: "Không có quyền chỉnh sửa" });
    // }

    // Prepare update values (use existing if undefined)
    const uTitle = title !== undefined ? title : currentLesson.title;
    const uVideo = video_url !== undefined ? video_url : currentLesson.video_url;
    const uContent = content !== undefined ? content : currentLesson.content;
    const uType = type !== undefined ? type : currentLesson.lesson_type;
    const uChapter = chapter_title !== undefined ? chapter_title : currentLesson.chapter_title;

    let uPosition = position;
    // If position not provided
    if (uPosition === undefined || uPosition === null || uPosition === '') {
      // If changing chapter, append to end of new chapter
      if (chapter_title && chapter_title !== currentLesson.chapter_title) {
        try {
          const [rows] = await pool.execute(
            "SELECT MAX(position) as maxPos FROM lessons WHERE course_id = ? AND chapter_title = ?",
            [currentLesson.course_id, uChapter]
          );
          uPosition = (rows[0].maxPos !== null ? rows[0].maxPos : 0) + 1;
        } catch (e) { uPosition = 99; }
      } else {
        // Keep old position
        uPosition = currentLesson.position;
      }
    }

    await pool.execute(
      "UPDATE lessons SET title=?, video_url=?, content=?, lesson_type=?, position=?, chapter_title=? WHERE id=?",
      [uTitle, uVideo, uContent, uType, uPosition, uChapter, lessonId]
    );

    // LOG
    // Link Quiz if type changed to quiz
    if (uType === 'quiz') {
      try {
        const existingQuiz = await Quiz.getByLesson(lessonId);
        if (!existingQuiz || existingQuiz.length === 0) {
          await Quiz.create({
            lesson_id: lessonId,
            title: uTitle,
            description: uContent || 'Bài kiểm tra',
            time_limit: 15,
            pass_score: 80
          });
        }
      } catch (err) { console.error("Auto create quiz on update failed:", err); }
    }

    logAction(teacher_id, 'UPDATE_LESSON', { lessonId, uTitle, uChapter, uPosition });

    res.json({ message: "Cập nhật bài học thành công" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi Server" });
  }
};

// Xóa bài học
exports.deleteLesson = async (req, res) => {
  try {
    const lessonId = req.params.id;
    const teacher_id = req.user.sub;

    const [lesson] = await pool.execute(
      "SELECT l.course_id, c.teacher_id FROM lessons l JOIN courses c ON l.course_id = c.id WHERE l.id = ?",
      [lessonId]
    );

    if (!lesson.length) return res.status(404).json({ message: "Bài học không tồn tại" });
    // if (lesson[0].teacher_id !== teacher_id && req.user.role !== 'admin') {
    //   return res.status(403).json({ message: "Không có quyền xóa" });
    // }

    await pool.execute("DELETE FROM lessons WHERE id = ?", [lessonId]);

    // LOG
    logAction(teacher_id, 'DELETE_LESSON', { lessonId });

    res.json({ message: "Xóa bài học thành công" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi Server" });
  }
};

// Cập nhật tài liệu bài học
exports.updateLessonMaterials = async (req, res) => {
  try {
    const lessonId = req.params.id;
    const { materials_url } = req.body;
    const teacher_id = req.user.sub;

    // Kiểm tra bài học tồn tại và thuộc về teacher này
    const [lessons] = await pool.execute(
      "SELECT l.*, c.teacher_id as course_teacher_id FROM lessons l JOIN courses c ON l.course_id = c.id WHERE l.id = ?",
      [lessonId]
    );

    if (!lessons.length) {
      return res.status(404).json({ message: "Bài học không tồn tại" });
    }

    const lesson = lessons[0];
    // Kiểm tra quyền (có thể bỏ qua trong dev)
    // if (lesson.course_teacher_id !== teacher_id && req.user.role !== 'admin') {
    //   return res.status(403).json({ message: "Không có quyền chỉnh sửa" });
    // }

    await pool.execute(
      "UPDATE lessons SET materials_url = ? WHERE id = ?",
      [materials_url || null, lessonId]
    );

    // LOG
    logAction(teacher_id, 'UPDATE_LESSON_MATERIALS', { lessonId, materials_url });

    res.json({ message: "Cập nhật tài liệu thành công" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi Server" });
  }
};

// ==========================================
// ADMIN ACTIONS
// ==========================================

// Lấy danh sách khóa học cho Admin
exports.listAdminCourses = async (req, res) => {
  try {
    const courses = await Course.getAdminCourses();
    res.json(courses);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi khi lấy danh sách khóa học quản trị" });
  }
};

// Duyệt hoặc từ chối khóa học
exports.updateCourseModeration = async (req, res) => {
  try {
    const { id, status, reason } = req.body;
    if (!id || !status) return res.status(400).json({ message: "Thiếu thông tin ID hoặc trạng thái" });

    // Lấy thông tin khóa học để lấy teacher_id và tên khóa học
    const course = await Course.getCourseById(id);
    if (!course) return res.status(404).json({ message: "Không tìm thấy khóa học" });

    await Course.updateCourseStatus(id, status, reason || "");

    // Gửi thông báo nếu bị từ chối
    if (status === 'rejected') {
      await Notification.sendDirectNotification(
        course.teacher_id,
        req.user.sub, // Admin ID (người gửi)
        "Khóa học của bạn bị từ chối",
        `Khóa học "${course.title}" đã bị từ chối kiểm duyệt. Lý do: ${reason || "Không có lý do cụ thể."}`,
        "system",
        id
      );
    }
    // Gửi thông báo nếu được duyệt thành công
    else if (status === 'published') {
      await Notification.sendDirectNotification(
        course.teacher_id,
        req.user.sub,
        "Khóa học đã được phê duyệt",
        `Chúc mừng! Khóa học "${course.title}" của bạn đã được phê duyệt và xuất bản.`,
        "system",
        id
      );
    }

    // Log action
    logAction(req.user.sub, `MODERATE_COURSE_${status.toUpperCase()}`, { courseId: id, reason });

    res.json({ message: `Đã ${status === 'published' ? 'duyệt' : 'từ chối'} khóa học` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi khi cập nhật trạng thái kiểm duyệt" });
  }
};

// Kiểm tra trạng thái xóa khóa học (Admin only)
exports.checkCourseDeleteStatus = async (req, res) => {
  try {
    const courseId = req.params.id;

    // Lấy thông tin khóa học
    const course = await Course.getCourseByIdIncludeDeleted(courseId);
    if (!course) {
      return res.status(404).json({ message: "Không tìm thấy khóa học" });
    }

    // Nếu là teacher, kiểm tra quyền sở hữu
    if (req.user.role === 'teacher') {
      const teacherId = req.user.sub || req.user.id;
      if (Number(course.teacher_id) !== Number(teacherId)) {
        return res.status(403).json({ message: "Bạn không có quyền truy cập thông tin khóa học này" });
      }
    }

    // Đếm số học viên đăng ký
    const enrollmentCount = await Course.countEnrollments(courseId);

    // Kiểm tra đã ẩn quá 1 năm chưa
    let hiddenOverOneYear = false;
    let hiddenDate = null;

    if (course.status === 'deleted') {
      hiddenDate = course.updated_at;
      const updatedAt = new Date(course.updated_at);
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
      hiddenOverOneYear = updatedAt < oneYearAgo;
    }

    // Xác định có thể xóa cứng hay không
    const canHardDelete = enrollmentCount === 0 || hiddenOverOneYear;

    let reason = '';
    if (canHardDelete) {
      if (enrollmentCount === 0) {
        reason = 'Khóa học chưa có ai đăng ký';
      } else {
        reason = 'Khóa học đã ẩn quá 1 năm';
      }
    } else {
      reason = `Khóa học có ${enrollmentCount} học viên và chưa ẩn đủ 1 năm`;
    }

    res.json({
      courseId,
      title: course.title,
      status: course.status,
      enrollmentCount,
      hiddenDate,
      hiddenOverOneYear,
      canHardDelete,
      reason
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi khi kiểm tra trạng thái xóa" });
  }
};

// Xuất bản khóa học (Teacher: draft -> published)
exports.publishCourse = async (req, res) => {
  try {
    const courseId = req.params.id;
    const teacherId = req.user.sub || req.user.id;

    // Kiểm tra khóa học có thuộc về giảng viên này không
    const [course] = await pool.execute(
      "SELECT id, teacher_id, status FROM courses WHERE id = ?",
      [courseId]
    );

    if (!course.length) {
      return res.status(404).json({ message: "Khóa học không tồn tại" });
    }

    // Chỉ cho phép giảng viên sở hữu hoặc admin
    if (course[0].teacher_id !== teacherId && req.user.role !== 'admin') {
      return res.status(403).json({ message: "Bạn không có quyền xuất bản khóa học này" });
    }

    // Cập nhật status thành published
    await pool.execute(
      "UPDATE courses SET status = 'published' WHERE id = ?",
      [courseId]
    );

    res.json({ message: "Khóa học đã được xuất bản thành công!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi khi xuất bản khóa học" });
  }
};
