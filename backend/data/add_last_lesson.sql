-- ===============================
-- Thêm cột last_lesson_id vào bảng enrollments
-- Dùng để lưu bài học cuối cùng mà user đang xem
-- ===============================

ALTER TABLE enrollments 
ADD COLUMN last_lesson_id INT NULL COMMENT 'Bài học cuối cùng user đang xem',
ADD COLUMN last_access TIMESTAMP NULL COMMENT 'Thời điểm truy cập gần nhất';

-- Thêm index để tối ưu query
ALTER TABLE enrollments 
ADD INDEX idx_last_lesson (last_lesson_id);
