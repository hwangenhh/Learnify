-- ===============================
-- Quiz Feature Database Schema
-- Learntify - Hệ thống học trực tuyến
-- ===============================

-- Xóa bảng cũ (nếu có) theo thứ tự tránh lỗi foreign key
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS quiz_attempt_answers;
DROP TABLE IF EXISTS quiz_attempts;
DROP TABLE IF EXISTS quiz_options;
DROP TABLE IF EXISTS quiz_questions;
DROP TABLE IF EXISTS quizzes;

-- Bảng quizzes - Bài kiểm tra
CREATE TABLE quizzes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lesson_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    time_limit INT DEFAULT NULL COMMENT 'Thời gian làm bài (phút), NULL = không giới hạn',
    pass_score INT DEFAULT 60 COMMENT 'Điểm đạt (%)',
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Bảng quiz_questions - Câu hỏi
CREATE TABLE quiz_questions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    quiz_id INT NOT NULL,
    question_text TEXT NOT NULL,
    question_type ENUM('single', 'multiple') DEFAULT 'single',
    order_index INT DEFAULT 0,
    points INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bảng quiz_options - Các lựa chọn cho câu hỏi
CREATE TABLE quiz_options (
    id INT AUTO_INCREMENT PRIMARY KEY,
    question_id INT NOT NULL,
    option_text TEXT NOT NULL,
    is_correct TINYINT(1) DEFAULT 0,
    order_index INT DEFAULT 0
);

-- Bảng quiz_attempts - Lịch sử làm bài
CREATE TABLE quiz_attempts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    quiz_id INT NOT NULL,
    user_id INT NOT NULL,
    score INT DEFAULT 0,
    total_questions INT DEFAULT 0,
    correct_answers INT DEFAULT 0,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    finished_at TIMESTAMP NULL
);

-- Bảng quiz_attempt_answers - Chi tiết câu trả lời
CREATE TABLE quiz_attempt_answers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    attempt_id INT NOT NULL,
    question_id INT NOT NULL,
    option_id INT,
    is_correct TINYINT(1) DEFAULT 0,
    answered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

SET FOREIGN_KEY_CHECKS = 1;

-- Index để tăng tốc query
CREATE INDEX idx_quizzes_lesson ON quizzes(lesson_id);
CREATE INDEX idx_questions_quiz ON quiz_questions(quiz_id);
CREATE INDEX idx_options_question ON quiz_options(question_id);
CREATE INDEX idx_attempts_quiz ON quiz_attempts(quiz_id);
CREATE INDEX idx_attempts_user ON quiz_attempts(user_id);

-- ===============================
-- Sample Data - Dữ liệu mẫu
-- ===============================

-- Quiz cho ReactJS Course (lesson_id = 1)
INSERT INTO quizzes (lesson_id, title, description, time_limit, pass_score) VALUES
(1, 'Quiz React cơ bản', 'Kiểm tra kiến thức cơ bản về ReactJS và Virtual DOM', 10, 60),
(2, 'Quiz JSX', 'Kiểm tra hiểu biết về JSX syntax', 5, 70);

-- Câu hỏi cho Quiz 1 (React cơ bản)
INSERT INTO quiz_questions (quiz_id, question_text, question_type, order_index, points) VALUES
(1, 'React được phát triển bởi công ty nào?', 'single', 1, 1),
(1, 'Virtual DOM là gì?', 'single', 2, 1),
(1, 'Phương thức nào dùng để render component trong React?', 'single', 3, 1),
(1, 'Hook useState dùng để làm gì?', 'single', 4, 1);

-- Options cho câu hỏi 1
INSERT INTO quiz_options (question_id, option_text, is_correct, order_index) VALUES
(1, 'Google', 0, 1),
(1, 'Facebook (Meta)', 1, 2),
(1, 'Microsoft', 0, 3),
(1, 'Amazon', 0, 4);

-- Options cho câu hỏi 2
INSERT INTO quiz_options (question_id, option_text, is_correct, order_index) VALUES
(2, 'Một bản sao của DOM thật trong bộ nhớ', 1, 1),
(2, 'Một loại database', 0, 2),
(2, 'Một framework CSS', 0, 3),
(2, 'Một công cụ debug', 0, 4);

-- Options cho câu hỏi 3
INSERT INTO quiz_options (question_id, option_text, is_correct, order_index) VALUES
(3, 'ReactDOM.render()', 1, 1),
(3, 'React.display()', 0, 2),
(3, 'React.show()', 0, 3),
(3, 'DOM.render()', 0, 4);

-- Options cho câu hỏi 4
INSERT INTO quiz_options (question_id, option_text, is_correct, order_index) VALUES
(4, 'Quản lý routing', 0, 1),
(4, 'Quản lý state trong functional component', 1, 2),
(4, 'Kết nối database', 0, 3),
(4, 'Tạo HTTP request', 0, 4);

-- Câu hỏi cho Quiz 2 (JSX)
INSERT INTO quiz_questions (quiz_id, question_text, question_type, order_index, points) VALUES
(2, 'JSX là viết tắt của gì?', 'single', 1, 1),
(2, 'Trong JSX, thuộc tính class được viết như thế nào?', 'single', 2, 1);

-- Options cho câu hỏi 5
INSERT INTO quiz_options (question_id, option_text, is_correct, order_index) VALUES
(5, 'JavaScript XML', 1, 1),
(5, 'Java Syntax Extension', 0, 2),
(5, 'JavaScript Extension', 0, 3),
(5, 'JSON XML', 0, 4);

-- Options cho câu hỏi 6
INSERT INTO quiz_options (question_id, option_text, is_correct, order_index) VALUES
(6, 'class', 0, 1),
(6, 'className', 1, 2),
(6, 'cssClass', 0, 3),
(6, 'htmlClass', 0, 4);
