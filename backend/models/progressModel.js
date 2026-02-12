const { pool } = require("../db/connect");

// Đánh dấu bài học đã hoàn thành
exports.markLessonComplete = async (userId, lessonId, courseId) => {
    const [result] = await pool.query(
        `INSERT INTO lesson_progress (user_id, lesson_id, course_id, completed, completed_at)
         VALUES (?, ?, ?, 1, NOW())
         ON DUPLICATE KEY UPDATE completed = 1, completed_at = NOW()`,
        [userId, lessonId, courseId]
    );
    return result;
};

// Đánh dấu bài học chưa hoàn thành
exports.markLessonIncomplete = async (userId, lessonId) => {
    const [result] = await pool.query(
        `UPDATE lesson_progress SET completed = 0, completed_at = NULL WHERE user_id = ? AND lesson_id = ?`,
        [userId, lessonId]
    );
    return result;
};

// Cập nhật thời gian xem
exports.updateWatchTime = async (userId, lessonId, courseId, watchTime) => {
    const [result] = await pool.query(
        `INSERT INTO lesson_progress (user_id, lesson_id, course_id, watch_time)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE watch_time = GREATEST(watch_time, ?)`,
        [userId, lessonId, courseId, watchTime, watchTime]
    );
    return result;
};

// Lấy tiến độ của user trong 1 khóa học
exports.getCourseProgress = async (userId, courseId) => {
    const [rows] = await pool.query(
        `SELECT lp.lesson_id, lp.completed, lp.completed_at, lp.watch_time
         FROM lesson_progress lp
         WHERE lp.user_id = ? AND lp.course_id = ?`,
        [userId, courseId]
    );
    return rows;
};

// Lấy tiến độ tổng hợp của user theo khóa học
exports.getCourseProgressSummary = async (userId, courseId) => {
    const [rows] = await pool.query(
        `SELECT 
           COUNT(DISTINCT l.id) as total_lessons,
           COUNT(DISTINCT CASE WHEN lp.completed = 1 THEN lp.lesson_id END) as completed_lessons,
           ROUND(COUNT(DISTINCT CASE WHEN lp.completed = 1 THEN lp.lesson_id END) * 100 / COUNT(DISTINCT l.id), 0) as progress_percent
         FROM lessons l
         LEFT JOIN lesson_progress lp ON l.id = lp.lesson_id AND lp.user_id = ?
         WHERE l.course_id = ?`,
        [userId, courseId]
    );
    return rows[0];
};

// Lấy tiến độ tổng hợp cho nhiều khóa học
exports.getMultiCourseProgress = async (userId, courseIds) => {
    if (!courseIds.length) return [];

    const placeholders = courseIds.map(() => '?').join(',');
    const [rows] = await pool.query(
        `SELECT 
           l.course_id,
           COUNT(DISTINCT l.id) as total_lessons,
           COUNT(DISTINCT CASE WHEN lp.completed = 1 THEN lp.lesson_id END) as completed_lessons,
           COALESCE(ROUND(COUNT(DISTINCT CASE WHEN lp.completed = 1 THEN lp.lesson_id END) * 100 / NULLIF(COUNT(DISTINCT l.id), 0), 0), 0) as progress_percent
         FROM lessons l
         LEFT JOIN lesson_progress lp ON l.id = lp.lesson_id AND lp.user_id = ?
         WHERE l.course_id IN (${placeholders})
         GROUP BY l.course_id`,
        [userId, ...courseIds]
    );
    return rows;
};

// Kiểm tra bài học đã hoàn thành chưa
exports.isLessonCompleted = async (userId, lessonId) => {
    const [rows] = await pool.query(
        `SELECT completed FROM lesson_progress WHERE user_id = ? AND lesson_id = ?`,
        [userId, lessonId]
    );
    return rows.length > 0 && rows[0].completed === 1;
};

// Cập nhật tiến độ xem video (%)
exports.updateVideoProgress = async (userId, lessonId, courseId, videoProgress, videoDuration) => {
    const [result] = await pool.query(
        `INSERT INTO lesson_progress (user_id, lesson_id, course_id, video_progress, video_duration, watch_time)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE 
            video_progress = GREATEST(video_progress, ?),
            video_duration = ?,
            watch_time = GREATEST(watch_time, ?)`,
        [userId, lessonId, courseId, videoProgress, videoDuration, videoProgress, videoProgress, videoDuration, videoProgress]
    );

    // Tự động đánh dấu hoàn thành nếu xem >= 90%
    if (videoProgress >= 90) {
        await pool.query(
            `UPDATE lesson_progress SET completed = 1, completed_at = NOW() 
             WHERE user_id = ? AND lesson_id = ? AND completed = 0`,
            [userId, lessonId]
        );
    }

    return result;
};

// Lấy tiến độ chi tiết của từng bài học (bao gồm video progress và quiz status)
exports.getDetailedCourseProgress = async (userId, courseId) => {
    const [rows] = await pool.query(
        `SELECT 
            l.id as lesson_id,
            l.title as lesson_title,
            l.lesson_type,
            COALESCE(lp.completed, 0) as completed,
            lp.completed_at,
            COALESCE(lp.watch_time, 0) as watch_time,
            COALESCE(lp.video_progress, 0) as video_progress,
            COALESCE(lp.video_duration, 0) as video_duration,
            q.id as quiz_id,
            (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.user_id = ?) as quiz_attempts,
            (SELECT MAX(qa.score) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.user_id = ?) as quiz_best_score,
            (SELECT MAX(qa.score) >= q.pass_score FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.user_id = ?) as quiz_passed
         FROM lessons l
         LEFT JOIN lesson_progress lp ON l.id = lp.lesson_id AND lp.user_id = ?
         LEFT JOIN quizzes q ON l.id = q.lesson_id
         WHERE l.course_id = ?
         ORDER BY l.position ASC, l.id ASC`,
        [userId, userId, userId, userId, courseId]
    );
    return rows;
};

// Lấy trạng thái quiz của user
exports.getUserQuizStatus = async (userId, lessonId) => {
    const [rows] = await pool.query(
        `SELECT 
            q.id as quiz_id,
            q.title as quiz_title,
            q.pass_score,
            COUNT(qa.id) as attempts,
            MAX(qa.score) as best_score,
            MAX(qa.finished_at) as last_attempt,
            CASE WHEN MAX(qa.score) >= q.pass_score THEN 1 ELSE 0 END as passed
         FROM quizzes q
         LEFT JOIN quiz_attempts qa ON q.id = qa.quiz_id AND qa.user_id = ?
         WHERE q.lesson_id = ?
         GROUP BY q.id`,
        [userId, lessonId]
    );
    return rows[0] || null;
};
