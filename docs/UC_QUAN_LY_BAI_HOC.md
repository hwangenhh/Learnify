# 📋 BẢNG ĐẶC TẢ USE CASE: QUẢN LÝ BÀI HỌC

---

## 📊 Sơ đồ Use Case - Quản lý Bài học

```
┌─────────────────────────────────────────────────────────────┐
│                  Ứng dụng học trực tuyến                    │
│                                                             │
│    ┌──────────────┐              ┌──────────────────┐      │
│    │  Xem bài học │              │   Thêm bài học   │      │
│    └──────┬───────┘              └────────┬─────────┘      │
│           │                               │                 │
│  ○────────┤                               ├────────○        │
│ /│\       │    ┌──────────────┐           │       /│\       │
│  │        └────│  Học bài học │───────────┘        │        │
│ / \             └──────────────┘                  / \       │
│                                                             │
│ Học viên        ┌──────────────────┐          Giảng viên   │
│                 │  Cập nhật bài học│                        │
│                 └────────┬─────────┘                        │
│                          │                                  │
│                 ┌────────┴─────────┐                        │
│                 │   Xóa bài học    │                        │
│                 └──────────────────┘                        │
└─────────────────────────────────────────────────────────────┘
```

---

## 📝 Bảng 1: Đặc tả chi tiết Use Case "Học bài học"

| Mục | Nội dung |
|-----|----------|
| **ID và Tên Use Case** | UC4.5: Học bài học |
| **Ngày tạo** | 05/02/2026 |
| **Actor chính** | Học viên |
| **Actor phụ** | Không có |
| **Mô tả Use Case** | Học viên học nội dung bài học bao gồm xem video bài giảng, tài liệu đính kèm và làm bài kiểm tra (quiz). Hệ thống theo dõi và lưu tiến độ học tập. |
| **Tiền điều kiện** | PRE-1: Học viên đã đăng nhập vào hệ thống.<br>PRE-2: Học viên có quyền truy cập khóa học (đã thanh toán hoặc được ghi danh miễn phí).<br>PRE-3: Bài học thuộc khóa học đang ở trạng thái "published".<br>PRE-4: Bài học có nội dung (video_url không null). |
| **Hậu điều kiện** | POST-1: Nội dung bài học được hiển thị thành công.<br>POST-2: Tiến độ học tập được cập nhật trong hệ thống.<br>POST-3: Nếu hoàn thành, trạng thái bài học được đánh dấu "completed". |
| **Luồng sự kiện chính** | 1. Học viên vào trang "Khóa học của tôi" (my-courses.html).<br>2. Học viên chọn khóa học muốn học.<br>3. Hệ thống hiển thị danh sách bài học của khóa.<br>4. Học viên chọn bài học cần học.<br>5. Hệ thống kiểm tra quyền truy cập (enrollment status).<br>6. Hệ thống tải nội dung bài học từ database (lessons table).<br>7. Hệ thống hiển thị video bài giảng (embedded YouTube).<br>8. Học viên xem video và học nội dung.<br>9. Hệ thống cập nhật tiến độ học tập.<br>10. Khi hoàn thành, hệ thống đánh dấu bài học đã học. |
| **Luồng sự kiện thay thế** | 4a. Học viên chọn bài học tiếp theo từ danh sách.<br>8a. Học viên tạm dừng video để xem sau.<br>8b. Học viên tua nhanh/tua chậm video. |
| **Luồng ngoại lệ** | 1.0.E1: Học viên chưa đăng nhập → Hệ thống chuyển đến trang đăng nhập (signin.html).<br>1.0.E2: Học viên chưa có quyền truy cập khóa học → Hệ thống hiển thị thông báo yêu cầu đăng ký/thanh toán.<br>1.0.E3: Video không tải được → Hệ thống thông báo lỗi và yêu cầu thử lại.<br>1.0.E4: Bài học không tồn tại → Hệ thống thông báo "Không tìm thấy bài học". |
| **Quy tắc nghiệp vụ** | - Chỉ học viên có quyền truy cập khóa học (enrollment status = 'active', 'paid', 'completed') mới được xem bài học.<br>- Chỉ hiển thị bài học ở trạng thái "published".<br>- Video bài giảng được nhúng từ YouTube (embed URL).<br>- Tiến độ học được lưu theo từng bài học. |
| **Các thông tin khác** | - Có thể lưu tiến độ xem video để phục vụ trải nghiệm học tập liên tục.<br>- Hệ thống hỗ trợ responsive trên mobile.<br>- Video sử dụng YouTube embedded player với các controls chuẩn. |

---

## 📝 Bảng 2: Đặc tả chi tiết Use Case "Xem bài học"

| Mục | Nội dung |
|-----|----------|
| **ID và Tên Use Case** | UC4.4: Xem bài học |
| **Ngày tạo** | 05/02/2026 |
| **Actor chính** | Học viên |
| **Actor phụ** | Không có |
| **Mô tả Use Case** | Học viên xem danh sách các bài học trong một khóa học để nắm được nội dung và cấu trúc khóa học. |
| **Tiền điều kiện** | PRE-1: Học viên đã đăng nhập vào hệ thống.<br>PRE-2: Khóa học tồn tại và ở trạng thái "published". |
| **Hậu điều kiện** | POST-1: Danh sách bài học được hiển thị cho học viên. |
| **Luồng sự kiện chính** | 1. Học viên truy cập trang chi tiết khóa học.<br>2. Hệ thống lấy danh sách bài học từ database (lessons WHERE course_id = ?).<br>3. Hệ thống hiển thị danh sách bài học với tiêu đề và mô tả.<br>4. Học viên xem thông tin các bài học. |
| **Luồng sự kiện thay thế** | 3a. Nếu chưa đăng ký khóa học, chỉ hiển thị tiêu đề bài học (không cho phép xem nội dung). |
| **Luồng ngoại lệ** | 1.0.E1: Khóa học không tồn tại → Hiển thị thông báo lỗi. |
| **Quy tắc nghiệp vụ** | - Hiển thị tất cả bài học thuộc khóa học.<br>- Thứ tự bài học theo ID hoặc thứ tự được định nghĩa. |

---

## 📝 Bảng 3: Đặc tả chi tiết Use Case "Thêm bài học" (Giảng viên)

| Mục | Nội dung |
|-----|----------|
| **ID và Tên Use Case** | UC4.1: Thêm bài học |
| **Ngày tạo** | 05/02/2026 |
| **Actor chính** | Giảng viên |
| **Actor phụ** | Không có |
| **Mô tả Use Case** | Giảng viên thêm bài học mới vào khóa học của mình, bao gồm tiêu đề, mô tả và URL video. |
| **Tiền điều kiện** | PRE-1: Giảng viên đã đăng nhập vào hệ thống.<br>PRE-2: Giảng viên là chủ sở hữu khóa học (teacher_id = user_id).<br>PRE-3: Khóa học tồn tại và chưa bị xóa. |
| **Hậu điều kiện** | POST-1: Bài học mới được thêm vào database (lessons table).<br>POST-2: Bài học xuất hiện trong danh sách bài học của khóa. |
| **Luồng sự kiện chính** | 1. Giảng viên vào trang quản lý khóa học của mình.<br>2. Giảng viên chọn khóa học cần thêm bài.<br>3. Giảng viên nhấn nút "Thêm bài học".<br>4. Hệ thống hiển thị form thêm bài học.<br>5. Giảng viên nhập: Tiêu đề, Mô tả, URL video YouTube.<br>6. Giảng viên nhấn "Lưu".<br>7. Hệ thống validate dữ liệu.<br>8. Hệ thống lưu bài học vào database.<br>9. Hệ thống thông báo thành công. |
| **Luồng sự kiện thay thế** | 6a. Giảng viên nhấn "Hủy" → Quay lại danh sách bài học. |
| **Luồng ngoại lệ** | 7.0.E1: Tiêu đề trống → Hiển thị lỗi validation.<br>7.0.E2: URL video không hợp lệ → Hiển thị lỗi. |
| **Quy tắc nghiệp vụ** | - Chỉ giảng viên sở hữu khóa học mới được thêm bài.<br>- Tiêu đề bài học là bắt buộc.<br>- URL video phải là định dạng YouTube embed. |

---

## 📝 Bảng 4: Đặc tả chi tiết Use Case "Cập nhật bài học" (Giảng viên)

| Mục | Nội dung |
|-----|----------|
| **ID và Tên Use Case** | UC4.2: Cập nhật bài học |
| **Ngày tạo** | 05/02/2026 |
| **Actor chính** | Giảng viên |
| **Actor phụ** | Không có |
| **Mô tả Use Case** | Giảng viên chỉnh sửa thông tin bài học đã tạo (tiêu đề, mô tả, video URL). |
| **Tiền điều kiện** | PRE-1: Giảng viên đã đăng nhập.<br>PRE-2: Giảng viên là chủ khóa học chứa bài học.<br>PRE-3: Bài học tồn tại. |
| **Hậu điều kiện** | POST-1: Thông tin bài học được cập nhật trong database. |
| **Luồng sự kiện chính** | 1. Giảng viên vào trang quản lý bài học.<br>2. Giảng viên chọn bài học cần chỉnh sửa.<br>3. Hệ thống hiển thị form với dữ liệu hiện tại.<br>4. Giảng viên chỉnh sửa thông tin.<br>5. Giảng viên nhấn "Cập nhật".<br>6. Hệ thống validate và lưu thay đổi.<br>7. Hệ thống thông báo cập nhật thành công. |
| **Luồng ngoại lệ** | 6.0.E1: Dữ liệu không hợp lệ → Hiển thị lỗi. |
| **Quy tắc nghiệp vụ** | - Chỉ giảng viên sở hữu khóa học mới được sửa bài học. |

---

## 📝 Bảng 5: Đặc tả chi tiết Use Case "Xóa bài học" (Giảng viên)

| Mục | Nội dung |
|-----|----------|
| **ID và Tên Use Case** | UC4.3: Xóa bài học |
| **Ngày tạo** | 05/02/2026 |
| **Actor chính** | Giảng viên |
| **Actor phụ** | Không có |
| **Mô tả Use Case** | Giảng viên xóa bài học khỏi khóa học của mình. |
| **Tiền điều kiện** | PRE-1: Giảng viên đã đăng nhập.<br>PRE-2: Giảng viên là chủ khóa học.<br>PRE-3: Bài học tồn tại. |
| **Hậu điều kiện** | POST-1: Bài học bị xóa khỏi database. |
| **Luồng sự kiện chính** | 1. Giảng viên vào trang quản lý bài học.<br>2. Giảng viên chọn bài học cần xóa.<br>3. Giảng viên nhấn nút "Xóa".<br>4. Hệ thống hiển thị xác nhận.<br>5. Giảng viên xác nhận xóa.<br>6. Hệ thống xóa bài học khỏi database.<br>7. Hệ thống thông báo xóa thành công. |
| **Luồng sự kiện thay thế** | 5a. Giảng viên hủy xác nhận → Quay lại danh sách. |
| **Quy tắc nghiệp vụ** | - Chỉ giảng viên sở hữu khóa học mới được xóa bài học.<br>- Cần xác nhận trước khi xóa. |

---

## 📊 Bảng tổng hợp các Use Case trong nhóm "Quản lý Bài học"

| ID | Tên Use Case | Actor | Mô tả ngắn |
|----|--------------|-------|------------|
| UC4.1 | Thêm bài học | Giảng viên | Thêm bài học mới vào khóa học |
| UC4.2 | Cập nhật bài học | Giảng viên | Chỉnh sửa thông tin bài học |
| UC4.3 | Xóa bài học | Giảng viên | Xóa bài học khỏi khóa học |
| UC4.4 | Xem bài học | Học viên | Xem danh sách bài học trong khóa |
| UC4.5 | Học bài học | Học viên | Học nội dung bài học (video/tài liệu) |

---

## 🗄️ Cấu trúc Database liên quan

### Bảng `lessons`
```sql
CREATE TABLE lessons (
    id INT PRIMARY KEY AUTO_INCREMENT,
    course_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    video_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id)
);
```

### Bảng `enrollments` (Kiểm tra quyền truy cập)
```sql
CREATE TABLE enrollments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    course_id INT NOT NULL,
    status ENUM('pending', 'active', 'paid', 'completed'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (course_id) REFERENCES courses(id)
);
```

---

## 📱 Giao diện liên quan

| Trang | Mô tả | Actor |
|-------|-------|-------|
| `my-courses.html` | Danh sách khóa học đã đăng ký | Học viên |
| `lesson.html` | Trang xem bài học (video player) | Học viên |
| `teacher-lessons.html` | Quản lý bài học của giảng viên | Giảng viên |

---

*Tài liệu đặc tả Use Case - Hệ thống Learnify*
*Cập nhật: 05/02/2026*
