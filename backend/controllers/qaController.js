const qaModel = require("../models/qaModel");

// -- Student Actions --

// Gửi câu hỏi
exports.postQuestion = async (req, res) => {
    try {
        const { courseId, content } = req.body;
        const userId = req.user.sub || req.user.id; // Lấy ID từ token (sub hoặc id)

        if (!content) return res.status(400).json({ error: "Nội dung không được để trống" });

        await qaModel.createQuestion(courseId, userId, content);
        res.json({ message: "Đã gửi câu hỏi thành công" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Lỗi server" });
    }
};

// Lấy câu hỏi của khóa học
exports.getCourseQuestions = async (req, res) => {
    try {
        const { courseId } = req.params;
        const questions = await qaModel.getQuestionsByCourse(courseId);
        res.json(questions);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Lỗi server" });
    }
};

// -- Teacher Actions --

// Lấy câu hỏi cần trả lời (cho giảng viên - tất cả câu hỏi)
exports.getTeacherQuestions = async (req, res) => {
    try {
        // Kiểm tra role teacher hoặc admin
        if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
            return res.status(403).json({ error: "Chức năng chỉ dành cho giảng viên" });
        }

        // Lấy tất cả câu hỏi (không giới hạn khóa học)
        const questions = await qaModel.getQuestionsForTeacher();
        res.json(questions);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Lỗi server" });
    }
};

// Trả lời câu hỏi (tất cả giảng viên đều có thể trả lời)
exports.replyQuestion = async (req, res) => {
    try {
        const { questionId, content } = req.body;
        const userId = req.user.sub; // Lấy ID từ token

        // Chỉ cần kiểm tra role là teacher hoặc admin
        if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
            return res.status(403).json({ error: "Chỉ giảng viên mới có thể trả lời" });
        }

        // Lưu câu trả lời
        await qaModel.createAnswer(questionId, userId, content);
        res.json({ message: "Đã trả lời câu hỏi" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Lỗi server" });
    }
};

// Cập nhật câu trả lời
exports.updateAnswer = async (req, res) => {
    try {
        const { id } = req.params;
        const { content } = req.body;
        const userId = req.user.sub;

        const answer = await qaModel.getAnswerById(id);
        if (!answer) return res.status(404).json({ error: "Không tìm thấy câu trả lời" });

        // Chỉ người tạo hoặc admin mới được sửa
        if (answer.user_id !== userId && req.user.role !== 'admin') {
            return res.status(403).json({ error: "Không có quyền sửa câu trả lời này" });
        }

        await qaModel.updateAnswer(id, content);
        res.json({ message: "Cập nhật thành công" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Lỗi server" });
    }
};

// Xóa câu trả lời
exports.deleteAnswer = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.sub;

        const answer = await qaModel.getAnswerById(id);
        if (!answer) return res.status(404).json({ error: "Không tìm thấy câu trả lời" });

        // Chỉ người tạo hoặc admin mới được xóa
        if (answer.user_id !== userId && req.user.role !== 'admin') {
            return res.status(403).json({ error: "Không có quyền xóa câu trả lời này" });
        }

        await qaModel.deleteAnswer(id);
        res.json({ message: "Xóa thành công" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Lỗi server" });
    }
};
