-- Thêm cột materials_url vào bảng lessons để lưu link tài liệu đính kèm
ALTER TABLE lessons ADD COLUMN materials_url VARCHAR(500) NULL;

-- Ví dụ cập nhật tài liệu cho một số bài học (demo)
-- UPDATE lessons SET materials_url = 'https://example.com/docs/lesson1.pdf' WHERE id = 1;
