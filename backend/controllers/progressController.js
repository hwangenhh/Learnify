const progressModel = require("../models/progressModel");
const { pool } = require("../db/connect");

// Đánh dấu hoàn thành bài học
exports.markComplete = async (req, res) => {
    try {
        const userId = req.user.sub || req.user.id;
        const { lessonId, courseId } = req.body;

        if (!lessonId || !courseId) {
            return res.status(400).json({ message: "lessonId và courseId là bắt buộc" });
        }

        await progressModel.markLessonComplete(userId, lessonId, courseId);

        // Lấy tiến độ mới
        const summary = await progressModel.getCourseProgressSummary(userId, courseId);

        res.json({
            message: "Đã đánh dấu hoàn thành bài học",
            progress: summary
        });
    } catch (err) {
        console.error("❌ markComplete error:", err);
        res.status(500).json({ message: "Lỗi server" });
    }
};

// Bỏ đánh dấu hoàn thành
exports.markIncomplete = async (req, res) => {
    try {
        const userId = req.user.sub || req.user.id;
        const { lessonId, courseId } = req.body;

        await progressModel.markLessonIncomplete(userId, lessonId);

        const summary = await progressModel.getCourseProgressSummary(userId, courseId);

        res.json({
            message: "Đã bỏ đánh dấu hoàn thành",
            progress: summary
        });
    } catch (err) {
        console.error("❌ markIncomplete error:", err);
        res.status(500).json({ message: "Lỗi server" });
    }
};

// Cập nhật thời gian xem video
exports.updateWatchTime = async (req, res) => {
    try {
        const userId = req.user.sub || req.user.id;
        const { lessonId, courseId, watchTime } = req.body;

        await progressModel.updateWatchTime(userId, lessonId, courseId, watchTime);

        res.json({ message: "Đã cập nhật thời gian xem" });
    } catch (err) {
        console.error("❌ updateWatchTime error:", err);
        res.status(500).json({ message: "Lỗi server" });
    }
};

// Cập nhật tiến độ xem video (%)
exports.updateVideoProgress = async (req, res) => {
    try {
        const userId = req.user.sub || req.user.id;
        const { lessonId, courseId, videoProgress, videoDuration } = req.body;

        if (!lessonId || !courseId) {
            return res.status(400).json({ message: "lessonId và courseId là bắt buộc" });
        }

        await progressModel.updateVideoProgress(userId, lessonId, courseId, videoProgress || 0, videoDuration || 0);

        // Lấy tiến độ mới
        const summary = await progressModel.getCourseProgressSummary(userId, courseId);

        res.json({
            message: "Đã cập nhật tiến độ video",
            videoProgress,
            progress: summary,
            autoCompleted: videoProgress >= 90
        });
    } catch (err) {
        console.error("❌ updateVideoProgress error:", err);
        res.status(500).json({ message: "Lỗi server" });
    }
};

// Lấy tiến độ theo khóa học
exports.getCourseProgress = async (req, res) => {
    try {
        const userId = req.user.sub || req.user.id;
        const { courseId } = req.params;

        const lessons = await progressModel.getCourseProgress(userId, courseId);
        const summary = await progressModel.getCourseProgressSummary(userId, courseId);

        res.json({
            courseId,
            summary,
            lessons
        });
    } catch (err) {
        console.error("❌ getCourseProgress error:", err);
        res.status(500).json({ message: "Lỗi server" });
    }
};

// Lấy tiến độ chi tiết (bao gồm video progress và quiz status)
exports.getDetailedProgress = async (req, res) => {
    try {
        const userId = req.user.sub || req.user.id;
        const { courseId } = req.params;

        const lessons = await progressModel.getDetailedCourseProgress(userId, courseId);
        const summary = await progressModel.getCourseProgressSummary(userId, courseId);

        res.json({
            courseId,
            summary,
            lessons: lessons.map(l => ({
                ...l,
                status: getStatusLabel(l)
            }))
        });
    } catch (err) {
        console.error("❌ getDetailedProgress error:", err);
        res.status(500).json({ message: "Lỗi server" });
    }
};

// Helper: Xác định nhãn trạng thái
function getStatusLabel(lesson) {
    if (lesson.completed) return 'completed';
    if (lesson.lesson_type === 'quiz') {
        if (lesson.quiz_passed) return 'quiz_passed';
        if (lesson.quiz_attempts > 0) return 'quiz_attempted';
        return 'quiz_pending';
    }
    if (lesson.video_progress > 0) return 'in_progress';
    return 'not_started';
}

// Lấy "Khóa học của tôi" với tiến độ đầy đủ
exports.getMyCoursesWithProgress = async (req, res) => {
    try {
        const userId = req.user.sub || req.user.id;

        // Lấy danh sách khóa học đã đăng ký
        const [enrollments] = await pool.query(
            `SELECT e.*, c.title as course_title, c.cover_image, c.price, c.description,
                    u.full_name as instructor_name,
                    (SELECT COUNT(*) FROM lessons WHERE course_id = c.id) as total_lessons,
                    e.last_lesson_id,
                    e.last_access,
                    ll.title as last_lesson_title
             FROM enrollments e
             JOIN courses c ON e.course_id = c.id
             LEFT JOIN users u ON c.teacher_id = u.id
             LEFT JOIN lessons ll ON e.last_lesson_id = ll.id
             WHERE e.user_id = ? AND e.status IN ('active', 'paid', 'completed', 'pending')
             ORDER BY e.last_access DESC, e.created_at DESC`,
            [userId]
        );

        if (enrollments.length === 0) {
            return res.json([]);
        }

        // Lấy courseIds
        const courseIds = enrollments.map(e => e.course_id);

        // Lấy tiến độ cho tất cả khóa học
        const progressList = await progressModel.getMultiCourseProgress(userId, courseIds);
        const progressMap = {};
        progressList.forEach(p => {
            progressMap[p.course_id] = p;
        });

        // Gộp dữ liệu
        const result = enrollments.map(enrollment => {
            const progress = progressMap[enrollment.course_id] || {
                total_lessons: enrollment.total_lessons || 0,
                completed_lessons: 0,
                progress_percent: 0
            };

            return {
                ...enrollment,
                progress: {
                    total: progress.total_lessons || enrollment.total_lessons || 0,
                    completed: progress.completed_lessons || 0,
                    percent: progress.progress_percent || 0
                },
                lastLesson: enrollment.last_lesson_id ? {
                    id: enrollment.last_lesson_id,
                    title: enrollment.last_lesson_title
                } : null
            };
        });

        res.json(result);
    } catch (err) {
        console.error("❌ getMyCoursesWithProgress error:", err);
        res.status(500).json({ message: "Lỗi khi lấy danh sách khóa học" });
    }
};

// Cập nhật bài học cuối cùng đang xem
exports.updateLastLesson = async (req, res) => {
    try {
        const userId = req.user.sub || req.user.id;
        const { courseId, lessonId } = req.body;

        if (!courseId || !lessonId) {
            return res.status(400).json({ message: "courseId và lessonId là bắt buộc" });
        }

        // Cập nhật last_lesson_id và last_access trong enrollments
        await pool.query(
            `UPDATE enrollments 
             SET last_lesson_id = ?, last_access = NOW() 
             WHERE user_id = ? AND course_id = ?`,
            [lessonId, userId, courseId]
        );

        res.json({
            message: "Đã lưu vị trí học",
            lastLessonId: lessonId
        });
    } catch (err) {
        console.error("❌ updateLastLesson error:", err);
        res.status(500).json({ message: "Lỗi server" });
    }
};

// Lấy bài học cuối cùng của user trong khóa học
exports.getLastLesson = async (req, res) => {
    try {
        const userId = req.user.sub || req.user.id;
        const { courseId } = req.params;

        // Lấy last_lesson_id từ enrollments
        const [rows] = await pool.query(
            `SELECT e.last_lesson_id, e.last_access, l.title as lesson_title, l.position
             FROM enrollments e
             LEFT JOIN lessons l ON e.last_lesson_id = l.id
             WHERE e.user_id = ? AND e.course_id = ?`,
            [userId, courseId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Chưa đăng ký khóa học này" });
        }

        const enrollment = rows[0];

        // Nếu chưa có last_lesson, trả về bài đầu tiên
        if (!enrollment.last_lesson_id) {
            const [firstLesson] = await pool.query(
                `SELECT id, title, position FROM lessons WHERE course_id = ? ORDER BY position ASC, id ASC LIMIT 1`,
                [courseId]
            );

            if (firstLesson.length > 0) {
                return res.json({
                    lastLessonId: firstLesson[0].id,
                    lessonTitle: firstLesson[0].title,
                    position: firstLesson[0].position,
                    isFirstLesson: true
                });
            }

            return res.json({ lastLessonId: null, message: "Khóa học chưa có bài học" });
        }

        res.json({
            lastLessonId: enrollment.last_lesson_id,
            lessonTitle: enrollment.lesson_title,
            position: enrollment.position,
            lastAccess: enrollment.last_access,
            isFirstLesson: false
        });
    } catch (err) {
        console.error("❌ getLastLesson error:", err);
        res.status(500).json({ message: "Lỗi server" });
    }
};

