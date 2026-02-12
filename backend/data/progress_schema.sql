-- ===============================
-- Bảng lesson_progress: Theo dõi tiến độ hoàn thành bài học
-- ===============================
CREATE TABLE IF NOT EXISTS lesson_progress (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  lesson_id INT NOT NULL,
  course_id INT NOT NULL,
  completed TINYINT(1) DEFAULT 0,
  completed_at TIMESTAMP NULL,
  watch_time INT DEFAULT 0 COMMENT 'Thời gian xem (giây)',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user_lesson (user_id, lesson_id),
  INDEX idx_user_course (user_id, course_id),
  INDEX idx_lesson (lesson_id)
);

-- ===============================
-- View: Tính tiến độ khóa học của user
-- ===============================
-- (Có thể dùng query thay vì view nếu cần)
