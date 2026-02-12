-- ===============================
-- Q&A Feature Database Schema
-- Learntify - Hệ thống học trực tuyến
-- ===============================

-- Xóa bảng cũ (nếu có)
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS answers;
DROP TABLE IF EXISTS questions;

-- Bảng questions - Câu hỏi của học viên
CREATE TABLE questions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT NOT NULL,
    user_id INT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Bảng answers - Câu trả lời
CREATE TABLE answers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    question_id INT NOT NULL,
    user_id INT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

SET FOREIGN_KEY_CHECKS = 1;

-- Index để tăng tốc query
CREATE INDEX idx_questions_course ON questions(course_id);
CREATE INDEX idx_questions_user ON questions(user_id);
CREATE INDEX idx_answers_question ON answers(question_id);
CREATE INDEX idx_answers_user ON answers(user_id);

-- Dữ liệu mẫu
INSERT INTO questions (course_id, user_id, content) VALUES
(1, 1, 'Virtual DOM hoạt động như thế nào trong ReactJS?'),
(1, 1, 'Làm sao để tối ưu performance cho React app?'),
(2, 2, 'Sự khác biệt giữa let và const trong JavaScript là gì?');

INSERT INTO answers (question_id, user_id, content) VALUES
(1, 2, 'Virtual DOM là bản sao của Real DOM được lưu trong bộ nhớ. Khi state thay đổi, React so sánh Virtual DOM mới với cũ (diffing) và chỉ cập nhật những phần thay đổi lên Real DOM. Điều này giúp tăng hiệu suất đáng kể!'),
(2, 2, 'Có nhiều cách tối ưu: sử dụng React.memo, useMemo, useCallback, lazy loading components, và tránh re-render không cần thiết.');
