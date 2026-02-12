/**
 * Learnify Chatbot - Rule-Based Responses
 * Danh sách câu hỏi và câu trả lời cho chatbot
 */

const CHATBOT_RESPONSES = {
    // ===== CHÀO HỎI =====
    greetings: {
        patterns: ['xin chào', 'hello', 'hi', 'chào', 'hey', 'alo', 'chào bạn', 'xin chao'],
        response: `Xin chào! 👋 Mình là trợ lý ảo của Learnify.

Mình có thể giúp bạn về:
📚 **Khóa học** - Tìm kiếm, đăng ký khóa học
💳 **Thanh toán** - Hướng dẫn mua khóa học
📖 **Học tập** - Cách sử dụng nền tảng
👤 **Tài khoản** - Đăng ký, đăng nhập, quên mật khẩu
📧 **Hỗ trợ** - Liên hệ với chúng tôi

Hãy đặt câu hỏi hoặc chọn chủ đề bên dưới nhé! 😊`
    },

    // ===== ĐĂNG KÝ TÀI KHOẢN =====
    register: {
        patterns: ['đăng ký', 'tạo tài khoản', 'đăng kí', 'dang ky', 'tao tai khoan', 'sign up', 'signup', 'tài khoản mới', 'mở tài khoản'],
        response: `📝 **HƯỚNG DẪN ĐĂNG KÝ TÀI KHOẢN LEARNIFY**

**Bước 1: Truy cập trang đăng ký**
👉 Click vào nút "Đăng ký" ở góc phải trên của trang web
👉 Hoặc truy cập trực tiếp: <a href="signup.html">Trang đăng ký</a>

**Bước 2: Chọn vai trò**
- 🎓 **Sinh viên**: Để học các khóa học
- 👨‍🏫 **Giảng viên**: Để tạo và dạy khóa học

**Bước 3: Điền thông tin**
- Họ và tên đầy đủ
- Email (dùng để đăng nhập)
- Mật khẩu (tối thiểu 8 ký tự)
- Xác nhận mật khẩu

**Bước 4: Hoàn tất**
👉 Click "Đăng ký" và chờ hệ thống xử lý
👉 Sau đó đăng nhập với email và mật khẩu vừa tạo

⚠️ **Lưu ý**: Mỗi email chỉ được đăng ký 1 tài khoản!`
    },

    // ===== ĐĂNG NHẬP =====
    login: {
        patterns: ['đăng nhập', 'dang nhap', 'login', 'sign in', 'signin', 'vào tài khoản', 'truy cập tài khoản'],
        response: `🔐 **HƯỚNG DẪN ĐĂNG NHẬP**

**Bước 1: Truy cập trang đăng nhập**
👉 Click "Đăng nhập" ở góc phải trên
👉 Hoặc truy cập: <a href="signin.html">Trang đăng nhập</a>

**Bước 2: Chọn vai trò phù hợp**
- Chọn đúng vai trò (Sinh viên/Giảng viên/Admin) giống lúc đăng ký

**Bước 3: Nhập thông tin**
- Email đã đăng ký
- Mật khẩu

**Bước 4: Click "Đăng nhập"**
✅ Nếu thành công → Chuyển về trang chủ
❌ Nếu sai thông tin → Kiểm tra lại email/mật khẩu

💡 **Mẹo**: Tick "Nhớ tôi" để lần sau không cần nhập lại!`
    },

    // ===== QUÊN MẬT KHẨU =====
    forgotPassword: {
        patterns: ['quên mật khẩu', 'quen mat khau', 'forgot password', 'reset password', 'đặt lại mật khẩu', 'không nhớ mật khẩu', 'lấy lại mật khẩu'],
        response: `🔑 **HƯỚNG DẪN LẤY LẠI MẬT KHẨU**

**Bước 1: Vào trang quên mật khẩu**
👉 Click "Quên mật khẩu?" ở trang đăng nhập
👉 Hoặc truy cập: <a href="forgot-password.html">Quên mật khẩu</a>

**Bước 2: Nhập email**
- Nhập email bạn đã dùng để đăng ký tài khoản

**Bước 3: Kiểm tra email**
- Mở hộp thư email (kiểm tra cả Spam/Junk)
- Tìm email từ Learnify với tiêu đề "Đặt lại mật khẩu"

**Bước 4: Đặt mật khẩu mới**
- Click vào link trong email
- Nhập mật khẩu mới (tối thiểu 8 ký tự)
- Xác nhận và đăng nhập lại

⚠️ **Lưu ý**: Link đặt lại mật khẩu chỉ có hiệu lực trong 24 giờ!`
    },

    // ===== ĐĂNG KÝ KHÓA HỌC =====
    enrollCourse: {
        patterns: ['đăng ký khóa học', 'đăng kí khóa học', 'enroll', 'mua khóa học', 'tham gia khóa học', 'học khóa', 'đăng ký học', 'cách đăng ký khóa'],
        response: `📚 **HƯỚNG DẪN ĐĂNG KÝ KHÓA HỌC**

**Bước 1: Đăng nhập tài khoản**
👉 Bạn cần đăng nhập trước khi đăng ký khóa học

**Bước 2: Tìm khóa học**
👉 Vào menu <a href="courses.html">Khóa học</a>
👉 Duyệt theo danh mục hoặc tìm kiếm
👉 Click vào khóa học muốn xem chi tiết

**Bước 3: Xem thông tin khóa học**
- Đọc mô tả khóa học
- Xem danh sách bài học
- Kiểm tra giá và đánh giá

**Bước 4: Đăng ký/Mua khóa học**

📗 **Khóa học MIỄN PHÍ**:
- Click "Đăng ký ngay" → Học ngay lập tức!

💳 **Khóa học TRẢ PHÍ**:
- Click "Mua khóa học"
- Chọn phương thức thanh toán
- Thực hiện chuyển khoản
- Click "Xác nhận đã thanh toán"
- Chờ Admin duyệt và gửi mã kích hoạt qua email
- Nhập mã kích hoạt để mở khóa

**Bước 5: Bắt đầu học**
👉 Vào <a href="my-courses.html">Khóa học của tôi</a> để học!`
    },

    // ===== THANH TOÁN =====
    payment: {
        patterns: ['thanh toán', 'payment', 'chuyển khoản', 'mua', 'trả tiền', 'checkout', 'giá', 'phí', 'bao nhiêu tiền'],
        response: `💳 **HƯỚNG DẪN THANH TOÁN**

**Phương thức thanh toán**: Chuyển khoản ngân hàng

**Bước 1: Chọn khóa học và click "Mua khóa học"**

**Bước 2: Xem thông tin thanh toán**
- Số tài khoản ngân hàng
- Tên chủ tài khoản
- Số tiền cần thanh toán
- Nội dung chuyển khoản (MÃ ĐƠN HÀNG)

**Bước 3: Thực hiện chuyển khoản**
- Mở app ngân hàng của bạn
- Chuyển khoản theo thông tin hiển thị
- ⚠️ QUAN TRỌNG: Nhập đúng nội dung chuyển khoản!

**Bước 4: Xác nhận thanh toán**
- Quay lại trang Learnify
- Click "Xác nhận đã thanh toán"
- Chờ Admin kiểm tra (thường trong vòng 24h)

**Bước 5: Nhận mã kích hoạt**
- Kiểm tra email để nhận mã kích hoạt
- Vào <a href="my-courses.html">Khóa học của tôi</a>
- Nhập mã kích hoạt để mở khóa khóa học

📧 Nếu chờ quá 24h, hãy liên hệ: support@learnify.local`
    },

    // ===== MÃ KÍCH HOẠT =====
    activationCode: {
        patterns: ['mã kích hoạt', 'activation code', 'nhập mã', 'kích hoạt khóa học', 'mở khóa khóa học', 'code kích hoạt'],
        response: `🔓 **HƯỚNG DẪN NHẬP MÃ KÍCH HOẠT**

**Mã kích hoạt là gì?**
Sau khi thanh toán được duyệt, bạn sẽ nhận được mã kích hoạt qua email để mở khóa khóa học.

**Cách nhập mã kích hoạt:**

**Bước 1**: Đăng nhập tài khoản Learnify

**Bước 2**: Vào <a href="my-courses.html">Khóa học của tôi</a>

**Bước 3**: Tìm khóa học đang chờ kích hoạt (trạng thái: Chờ kích hoạt)

**Bước 4**: Nhập mã kích hoạt (8 ký tự) vào ô nhập

**Bước 5**: Click "Kích hoạt"

✅ Nếu mã đúng → Khóa học được mở khóa, bạn có thể học ngay!
❌ Nếu mã sai → Kiểm tra lại mã trong email

⚠️ **Chưa nhận được mã?**
- Kiểm tra thư mục Spam/Junk trong email
- Liên hệ support@learnify.local`
    },

    // ===== XEM KHÓA HỌC CỦA TÔI =====
    myCourses: {
        patterns: ['khóa học của tôi', 'my courses', 'khóa đã đăng ký', 'xem khóa học', 'học tiếp', 'tiếp tục học'],
        response: `📖 **HƯỚNG DẪN XEM KHÓA HỌC CỦA BẠN**

**Cách truy cập**:
👉 Click vào avatar/tên của bạn ở góc phải trên
👉 Chọn "Khóa học của tôi"
👉 Hoặc truy cập: <a href="my-courses.html">Khóa học của tôi</a>

**Các trạng thái khóa học**:
- 🟢 **Đang học**: Có thể vào học ngay
- 🟡 **Chờ kích hoạt**: Cần nhập mã kích hoạt
- 🔴 **Chờ thanh toán**: Cần hoàn tất thanh toán
- ✅ **Hoàn thành**: Đã học xong

**Trong mỗi khóa học bạn có thể**:
- Xem danh sách bài học
- Xem video bài giảng
- Làm bài kiểm tra (Quiz)
- Theo dõi tiến độ học (%)
- Đặt câu hỏi cho giảng viên`
    },

    // ===== TIẾN ĐỘ HỌC =====
    progress: {
        patterns: ['tiến độ', 'progress', 'hoàn thành', 'đã học', 'phần trăm', 'xem tiến độ'],
        response: `📊 **HƯỚNG DẪN XEM TIẾN ĐỘ HỌC TẬP**

**Cách xem tiến độ**:
1. Vào <a href="my-courses.html">Khóa học của tôi</a>
2. Mỗi khóa học hiển thị % hoàn thành
3. Click vào khóa học để xem chi tiết

**Tiến độ được tính dựa trên**:
- ✅ Số bài học đã hoàn thành
- 📹 Phần trăm video đã xem (≥90% = hoàn thành)
- 📝 Bài kiểm tra đã làm

**Cách đánh dấu hoàn thành bài học**:
- Xem video đến ≥90% → Tự động hoàn thành
- Hoặc click nút "Đánh dấu hoàn thành"

**Chứng chỉ**: Hoàn thành 100% khóa học để nhận chứng chỉ!`
    },

    // ===== LÀM BÀI KIỂM TRA (QUIZ) =====
    quiz: {
        patterns: ['quiz', 'bài kiểm tra', 'bài tập', 'làm bài', 'test', 'trắc nghiệm', 'kiểm tra'],
        response: `📝 **HƯỚNG DẪN LÀM BÀI KIỂM TRA (QUIZ)**

**Bước 1: Vào khóa học**
👉 Mở khóa học từ <a href="my-courses.html">Khóa học của tôi</a>

**Bước 2: Tìm bài kiểm tra**
👉 Mỗi bài học có thể có Quiz riêng
👉 Click vào biểu tượng Quiz bên cạnh bài học

**Bước 3: Làm bài**
- Đọc kỹ câu hỏi
- Chọn đáp án (có thể 1 hoặc nhiều đáp án)
- Có thời gian giới hạn (nếu được đặt)

**Bước 4: Nộp bài**
- Click "Nộp bài" khi hoàn thành
- Xem điểm và đáp án đúng

**Điểm đạt**: Thường là 60% trở lên
**Được làm lại**: Có, điểm cao nhất sẽ được ghi nhận

💡 **Mẹo**: Xem lại video bài học nếu không đạt để hiểu rõ hơn!`
    },

    // ===== HỎI ĐÁP GIẢNG VIÊN =====
    qa: {
        patterns: ['hỏi giảng viên', 'đặt câu hỏi', 'q&a', 'hỏi đáp', 'thắc mắc', 'hỏi bài'],
        response: `❓ **HƯỚNG DẪN ĐẶT CÂU HỎI CHO GIẢNG VIÊN**

**Bước 1: Vào khóa học**
👉 Mở khóa học bạn đang học

**Bước 2: Vào mục Hỏi đáp**
👉 Click tab "Hỏi đáp" hoặc "Q&A"

**Bước 3: Đặt câu hỏi mới**
- Click "Đặt câu hỏi mới"
- Nhập tiêu đề câu hỏi (ngắn gọn)
- Mô tả chi tiết thắc mắc
- Có thể đính kèm hình ảnh nếu cần

**Bước 4: Gửi và chờ phản hồi**
- Giảng viên sẽ trả lời qua hệ thống
- Bạn nhận thông báo khi có phản hồi

💡 **Mẹo viết câu hỏi hay**:
- Mô tả rõ vấn đề gặp phải
- Cho biết bạn đang ở bài học nào
- Đính kèm screenshot nếu là lỗi kỹ thuật`
    },

    // ===== TRỞ THÀNH GIẢNG VIÊN =====
    becomeTeacher: {
        patterns: ['giảng viên', 'teacher', 'dạy học', 'tạo khóa học', 'trở thành giảng viên', 'đăng ký giảng viên', 'muốn dạy'],
        response: `👨‍🏫 **HƯỚNG DẪN TRỞ THÀNH GIẢNG VIÊN**

**Bước 1: Đăng ký tài khoản Giảng viên**
👉 Vào <a href="signup.html">Đăng ký</a>
👉 Chọn vai trò "Giảng viên"
👉 Điền thông tin và đăng ký

**Bước 2: Đăng nhập với vai trò Giảng viên**
👉 Chọn đúng vai trò "Giảng viên" khi đăng nhập

**Bước 3: Truy cập Dashboard Giảng viên**
👉 Click "Dashboard" ở menu
👉 Tại đây bạn có thể quản lý khóa học

**Bước 4: Tạo khóa học mới**
👉 Click "Thêm khóa học mới"
👉 Điền thông tin:
   - Tên khóa học
   - Mô tả
   - Danh mục
   - Ảnh bìa
   - Giá (hoặc miễn phí)

**Bước 5: Thêm bài học**
👉 Sau khi tạo khóa học, thêm các bài học
👉 Upload video hoặc tài liệu
👉 Tạo Quiz nếu cần

**Bước 6: Xuất bản**
👉 Click "Xuất bản" để học viên có thể đăng ký`
    },

    // ===== THÔNG BÁO =====
    notifications: {
        patterns: ['thông báo', 'notification', 'tin nhắn', 'cập nhật'],
        response: `🔔 **HƯỚNG DẪN XEM THÔNG BÁO**

**Cách xem thông báo**:
👉 Click biểu tượng 🔔 ở góc phải trên
👉 Danh sách thông báo sẽ hiện ra

**Các loại thông báo**:
- 📢 **Thông báo từ giảng viên**: Cập nhật về khóa học
- ✅ **Hệ thống**: Thanh toán được duyệt, mã kích hoạt
- 💬 **Phản hồi**: Giảng viên trả lời câu hỏi

**Đánh dấu đã đọc**:
- Click vào thông báo để đánh dấu đã đọc
- Hoặc click "Đánh dấu tất cả đã đọc"`
    },

    // ===== LIÊN HỆ HỖ TRỢ =====
    contact: {
        patterns: ['liên hệ', 'contact', 'hỗ trợ', 'support', 'trợ giúp', 'help', 'gặp vấn đề', 'báo lỗi'],
        response: `📧 **THÔNG TIN LIÊN HỆ HỖ TRỢ**

**Email hỗ trợ**: support@learnify.local

**Trang liên hệ**: <a href="contact.html">Liên hệ chúng tôi</a>

**Khi liên hệ, vui lòng cung cấp**:
- Email đăng ký tài khoản
- Mô tả chi tiết vấn đề gặp phải
- Screenshot lỗi (nếu có)
- Mã đơn hàng (nếu liên quan đến thanh toán)

**Thời gian phản hồi**: Trong vòng 24-48 giờ làm việc

**Các vấn đề thường gặp**:
- Không đăng nhập được → <a href="forgot-password.html">Đặt lại mật khẩu</a>
- Chưa nhận mã kích hoạt → Kiểm tra email Spam
- Lỗi video → Thử đổi trình duyệt hoặc xóa cache`
    },

    // ===== DANH MỤC KHÓA HỌC =====
    categories: {
        patterns: ['danh mục', 'category', 'loại khóa học', 'chủ đề', 'lĩnh vực'],
        response: `📂 **DANH MỤC KHÓA HỌC LEARNIFY**

🖥️ **Công nghệ thông tin**
- Lập trình Web (HTML, CSS, JavaScript)
- Backend Development (Node.js, Python)
- Mobile App Development
- Database & SQL

🎨 **Thiết kế**
- UI/UX Design
- Graphic Design
- Figma, Adobe XD

📈 **Marketing**
- Digital Marketing
- SEO/SEM
- Social Media Marketing
- Content Marketing

💼 **Kinh doanh**
- Khởi nghiệp
- Quản lý dự án
- Kỹ năng mềm

🌐 **Ngoại ngữ**
- Tiếng Anh giao tiếp
- IELTS, TOEIC

👉 Xem tất cả: <a href="courses.html">Khóa học</a>`
    },

    // ===== VỀ LEARNIFY =====
    about: {
        patterns: ['learnify là gì', 'giới thiệu', 'about', 'về chúng tôi', 'thông tin'],
        response: `🎓 **GIỚI THIỆU VỀ LEARNIFY**

**Learnify** là nền tảng học trực tuyến hàng đầu, cung cấp:

✅ **Khóa học chất lượng** từ các giảng viên uy tín
✅ **Học mọi lúc mọi nơi** - Web responsive, mobile friendly
✅ **Hệ thống Quiz** - Kiểm tra kiến thức sau mỗi bài học
✅ **Theo dõi tiến độ** - Biết mình đã học đến đâu
✅ **Chứng chỉ hoàn thành** - Sau khi hoàn thành khóa học
✅ **Hỏi đáp trực tiếp** - Đặt câu hỏi cho giảng viên
✅ **Trợ lý AI** - Hỗ trợ 24/7

**Sứ mệnh**: Mang kiến thức đến gần hơn với mọi người!

👉 Tìm hiểu thêm: <a href="about.html">Về chúng tôi</a>`
    },

    // ===== CHÍNH SÁCH HOÀN TIỀN =====
    refund: {
        patterns: ['hoàn tiền', 'refund', 'đổi trả', 'hủy đơn', 'hủy khóa học'],
        response: `💰 **CHÍNH SÁCH HOÀN TIỀN**

**Điều kiện hoàn tiền**:
- Yêu cầu trong vòng **7 ngày** kể từ ngày mua
- Chưa hoàn thành quá **30%** khóa học
- Lý do chính đáng (nội dung không đúng mô tả, lỗi kỹ thuật...)

**Cách yêu cầu hoàn tiền**:
1. Gửi email đến: support@learnify.local
2. Tiêu đề: "Yêu cầu hoàn tiền - [Mã đơn hàng]"
3. Nội dung: Lý do hoàn tiền chi tiết

**Thời gian xử lý**: 5-7 ngày làm việc

⚠️ **Không hoàn tiền nếu**:
- Đã học quá 30% khóa học
- Quá 7 ngày kể từ ngày mua
- Khóa học miễn phí`
    },

    // ===== TÌM KIẾM KHÓA HỌC =====
    search: {
        patterns: ['tìm kiếm', 'search', 'tìm khóa học', 'tìm', 'kiếm'],
        response: `🔍 **HƯỚNG DẪN TÌM KIẾM KHÓA HỌC**

**Cách 1: Thanh tìm kiếm**
👉 Sử dụng ô tìm kiếm ở đầu trang
👉 Nhập từ khóa (ví dụ: "javascript", "marketing")
👉 Nhấn Enter hoặc click biểu tượng tìm kiếm

**Cách 2: Lọc theo danh mục**
👉 Vào trang <a href="courses.html">Khóa học</a>
👉 Chọn danh mục bên trái (Công nghệ, Thiết kế, Marketing...)

**Cách 3: Lọc theo giá**
👉 Chọn: Tất cả / Miễn phí / Có phí

**Cách 4: Sắp xếp**
👉 Mới nhất / Phổ biến nhất / Giá thấp đến cao

💡 **Mẹo**: Xem phần "Khóa học nổi bật" ở trang chủ!`
    },

    // ===== CẢM ƠN =====
    thanks: {
        patterns: ['cảm ơn', 'thank', 'thanks', 'tks', 'thankiu', 'cam on'],
        response: `Không có gì! 😊 

Rất vui được hỗ trợ bạn. Nếu có thêm câu hỏi nào, đừng ngại hỏi mình nhé!

Chúc bạn học tập hiệu quả trên Learnify! 🎓`
    },

    // ===== TẠM BIỆT =====
    goodbye: {
        patterns: ['tạm biệt', 'bye', 'goodbye', 'bai', 'bai bai', 'see you'],
        response: `Tạm biệt bạn! 👋

Hẹn gặp lại bạn trên Learnify. Chúc bạn học tập vui vẻ! 

Nếu cần hỗ trợ, hãy quay lại chat với mình nhé! 😊`
    },

    // ===== MẶC ĐỊNH =====
    default: {
        response: `Xin lỗi, mình chưa hiểu câu hỏi của bạn. 🤔

Bạn có thể hỏi về:
📚 **Khóa học** - "Cách đăng ký khóa học?"
💳 **Thanh toán** - "Thanh toán như thế nào?"
👤 **Tài khoản** - "Cách đăng ký tài khoản?"
🔑 **Mật khẩu** - "Quên mật khẩu?"
📖 **Học tập** - "Xem tiến độ học?"
📧 **Hỗ trợ** - "Liên hệ hỗ trợ"

Hoặc chọn chủ đề gợi ý bên dưới! 👇`
    }
};

// Hàm tìm câu trả lời phù hợp
function findResponse(userMessage) {
    const msg = userMessage.toLowerCase().trim();

    // Duyệt qua tất cả các responses
    for (const key in CHATBOT_RESPONSES) {
        if (key === 'default') continue;

        const item = CHATBOT_RESPONSES[key];
        if (item.patterns) {
            for (const pattern of item.patterns) {
                if (msg.includes(pattern.toLowerCase())) {
                    return item.response;
                }
            }
        }
    }

    // Trả về response mặc định
    return CHATBOT_RESPONSES.default.response;
}

// Export cho sử dụng
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CHATBOT_RESPONSES, findResponse };
}
