-- Xoá dữ liệu cũ (theo thứ tự tránh lỗi ràng buộc khoá ngoại)
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE lessons;
TRUNCATE TABLE courses;
TRUNCATE TABLE course_categories;
SET FOREIGN_KEY_CHECKS = 1;

-- ===============================
-- 1. Bảng course_categories
-- ===============================
INSERT INTO course_categories (id, name, description) VALUES
(1, 'Lập trình Web', 'Các khoá học về phát triển web front-end và back-end'),
(2, 'Kinh doanh', 'Khoá học kỹ năng kinh doanh và khởi nghiệp'),
(3, 'Thiết kế', 'Khoá học về UI/UX và thiết kế đồ hoạ'),
(4, 'Phát triển cá nhân', 'Khoá học kỹ năng mềm và quản lý bản thân');

-- ===============================
-- 2. Bảng courses
-- ===============================
INSERT INTO courses (id, category_id, title, description, price, thumbnail, instructor)
VALUES
(1, 1, 'ReactJS Cơ Bản', 'Khoá học nhập môn ReactJS cho người mới bắt đầu', 0, 'https://i.ytimg.com/vi/dGcsHMXbSOA/maxresdefault.jpg', 'Nguyễn Văn A'),
(2, 1, 'Node.js & Express', 'Học cách xây dựng API với Node.js và Express', 500000, 'https://i.ytimg.com/vi/Oe421EPjeBE/maxresdefault.jpg', 'Trần Văn B'),
(3, 2, 'Khởi nghiệp 101', 'Kiến thức nền tảng để bắt đầu kinh doanh', 300000, 'https://i.ytimg.com/vi/Z8Q6vF5jD7I/maxresdefault.jpg', 'Lê Thị C'),
(4, 3, 'Thiết kế UX/UI', 'Nguyên lý cơ bản về trải nghiệm người dùng', 700000, 'https://i.ytimg.com/vi/9B1t0eYJ2aI/maxresdefault.jpg', 'Phạm Văn D');

-- ===============================
-- 3. Bảng lessons (có video nhúng YouTube)
-- ===============================
INSERT INTO lessons (id, course_id, title, description, video_url)
VALUES
-- ReactJS Cơ Bản (Free)//đã nhúng//
(1, 1, 'Bài 1.1: Giới thiệu ReactJS', 'Tổng quan về React và Virtual DOM', 'https://www.youtube.com/embed/Up3YNeLA6MQ'), 
(2, 1, 'Bài 1.2: JSX là gì?', 'Cách viết JSX và compile sang JavaScript', 'https://www.youtube.com/embed/samx2yC15Pg'),

-- Node.js & Express
(3, 2, 'Bài 1.1: Làm quen với Node.js', 'Cài đặt môi trường Node.js và npm', 'https://www.youtube.com/embed/Oe421EPjeBE'),
(4, 2, 'Bài 1.2: Express Cơ bản', 'Khởi tạo server Express đầu tiên', 'https://www.youtube.com/embed/L72fhGm1tfE'),

-- Khởi nghiệp 101
(5, 3, 'Bài 1.1: Tư duy khởi nghiệp', 'Những bước đi đầu tiên trong startup', 'https://www.youtube.com/embed/3fqC6rZ6M0c'),

-- Thiết kế UX/UI
(6, 4, 'Bài 1.1: UX là gì?', 'Khái niệm cơ bản về UX', 'https://www.youtube.com/embed/T1hq3uE1YbI'),
(7, 4, 'Bài 1.2: Nguyên lý UI Design', 'Học cách thiết kế giao diện cơ bản', 'https://www.youtube.com/embed/F8s4Ng-re0E');
