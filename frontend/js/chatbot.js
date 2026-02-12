/**
 * Learnify AI Chatbot - Powered by Gemini
 * Tự động tích hợp trên mọi trang
 */

(function () {
    'use strict';

    // ===== DOM Helper =====
    const $ = (s, r = document) => r.querySelector(s);

    // ===== Configuration =====
    const CONFIG = {
        LS_HISTORY_KEY: 'learnify_chat_history',
        LS_SESSION_KEY: 'learnify_chat_session_id',
        API_BASE: '/api/chat',
        USE_AI: false, // false = sử dụng rule-based (không cần API)
    };

    // ===== Inject HTML =====
    const chatHTML = `
    <div id="cbPanel" class="cb-panel" aria-live="polite" aria-label="Chatbot">
      <div class="cb-header">
        <div style="width:28px;height:28px;display:grid;place-items:center;background:#fff2;border-radius:8px">🤖</div>
        <div class="cb-title">Learnify AI</div>
        <div class="cb-actions">
          <button id="cbRestart" title="Bắt đầu hội thoại mới" style="font-size:14px;">🔄</button>
          <button id="cbMin" title="Thu gọn">—</button>
          <button id="cbClose" title="Đóng">×</button>
        </div>
      </div>
      <div id="cbBody" class="cb-body"></div>
      <div class="cb-footer">
        <input id="cbInput" class="cb-input" type="text" placeholder="Nhập câu hỏi… (Enter để gửi)">
        <button id="cbSend" class="cb-send">Gửi</button>
      </div>
    </div>

    <button id="cbLauncher" class="cb-launcher" aria-label="Mở chat">
      💬
      <span id="cbBadge" class="cb-badge" style="display:none">1</span>
    </button>
  `;

    // ===== Initialize =====
    function init() {
        // Inject HTML
        document.body.insertAdjacentHTML('beforeend', chatHTML);

        // Get elements
        const panel = $('#cbPanel');
        const launcher = $('#cbLauncher');
        const body = $('#cbBody');
        const input = $('#cbInput');
        const sendBtn = $('#cbSend');
        const badge = $('#cbBadge');
        const minBtn = $('#cbMin');
        const closeBtn = $('#cbClose');
        const restartBtn = $('#cbRestart');

        // Kiểm tra user hiện tại và reset session nếu user thay đổi
        checkUserChange();

        // Load history theo user
        const history = loadHistory();
        if (history.length) {
            history.forEach(msg => pushMessage(msg.role, msg.text, false));
        } else {
            badge.style.display = 'grid'; // Show badge for first time users
        }

        // Events
        launcher.addEventListener('click', () => togglePanel());
        minBtn.addEventListener('click', () => showPanel(false));
        closeBtn.addEventListener('click', () => showPanel(false));
        sendBtn.addEventListener('click', () => handleSend());

        // Restart button - bắt đầu hội thoại mới
        restartBtn.addEventListener('click', () => restartConversation());

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
            }
        });

        // Auto greet on first open
        const observer = new MutationObserver(() => {
            if (panel.style.display === 'flex' && body.children.length === 0) {
                greet();
            }
        });
        observer.observe(panel, { attributes: true, attributeFilter: ['style'] });
    }

    // ===== UI Functions =====
    function togglePanel() {
        const panel = $('#cbPanel');
        showPanel(panel.style.display !== 'flex');
    }

    function showPanel(open = true) {
        const panel = $('#cbPanel');
        const input = $('#cbInput');
        const badge = $('#cbBadge');

        panel.style.display = open ? 'flex' : 'none';
        if (open) {
            badge.style.display = 'none';
            input.focus();
        }
    }

    function pushMessage(role, text, save = true) {
        const body = $('#cbBody');
        const wrap = document.createElement('div');
        wrap.className = 'cb-msg ' + (role === 'bot' ? 'bot' : 'user');

        const bubble = document.createElement('div');
        bubble.className = 'bubble';
        bubble.innerHTML = text;

        wrap.appendChild(bubble);
        body.appendChild(wrap);
        body.scrollTop = body.scrollHeight;

        if (save) {
            saveMessage(role, text);
        }
    }

    function showSuggestions() {
        const body = $('#cbBody');
        // Remove old suggestions
        body.querySelectorAll('.cb-sugg').forEach(n => n.remove());

        const wrap = document.createElement('div');
        wrap.className = 'cb-sugg';

        const suggestions = [
            'Khóa học nổi bật',
            'Giá & ưu đãi',
            'Thanh toán',
            'Trở thành giảng viên'
        ];

        suggestions.forEach(label => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'cb-chip';
            chip.textContent = label;
            chip.addEventListener('click', () => {
                $('#cbInput').value = label;
                handleSend();
            });
            wrap.appendChild(chip);
        });

        body.appendChild(wrap);
        body.scrollTop = body.scrollHeight;
    }

    function greet() {
        const userName = (window.Auth?.current?.()?.full_name) || 'bạn';
        const greeting = `Xin chào ${userName}! 👋<br>Mình là trợ lý AI của Learnify. Mình có thể giúp bạn về <b>khóa học</b>, <b>giá cả</b>, <b>thanh toán</b> hay bất kỳ câu hỏi nào!<br><small>Gõ <code>clear</code> để xóa lịch sử</small>`;
        pushMessage('bot', greeting);
        showSuggestions();
    }

    // ===== Message Handling =====
    async function handleSend() {
        const input = $('#cbInput');
        const text = input.value.trim();
        if (!text) return;

        // Clear command
        if (text.toLowerCase() === 'clear' || text === '/clear') {
            clearHistory();
            $('#cbBody').innerHTML = '';
            greet();
            input.value = '';
            return;
        }

        // Show user message
        pushMessage('user', text);
        input.value = '';

        // Get AI response
        if (CONFIG.USE_AI) {
            await getAIResponse(text);
        } else {
            getRuleBasedResponse(text);
        }
    }

    async function getAIResponse(userText) {
        const sendBtn = $('#cbSend');
        sendBtn.disabled = true;
        sendBtn.textContent = '⏳';

        try {
            // Get or create session
            let sessionId = getSessionId();
            if (!sessionId) {
                sessionId = await createSession();
            }

            // Send message to API
            const res = await fetch(`${CONFIG.API_BASE}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    session_id: sessionId,
                    content: userText
                })
            });

            if (!res.ok) throw new Error('API error');

            const data = await res.json();
            const aiReply = data.aiMessage?.content || 'Xin lỗi, tôi không thể trả lời lúc này.';

            pushMessage('bot', aiReply);
            showSuggestions();

        } catch (err) {
            console.error('AI Error:', err);
            // Fallback to rule-based
            // pushMessage('bot', '<small>⚠️ Lỗi kết nối AI. Đang chuyển sang chế độ cơ bản...</small>');
            getRuleBasedResponse(userText);
        } finally {
            sendBtn.disabled = false;
            sendBtn.textContent = 'Gửi';
        }
    }

    // ===== Rule-Based Response System =====
    const CHATBOT_RESPONSES = {
        // CHÀO HỎI
        greetings: {
            patterns: ['xin chào', 'hello', 'hi', 'chào', 'hey', 'alo', 'chào bạn'],
            response: `Xin chào! 👋 Mình là trợ lý ảo của Learnify.

Mình có thể giúp bạn về:
📚 <b>Khóa học</b> - Tìm kiếm, đăng ký khóa học
💳 <b>Thanh toán</b> - Hướng dẫn mua khóa học
📖 <b>Học tập</b> - Cách sử dụng nền tảng
👤 <b>Tài khoản</b> - Đăng ký, đăng nhập, quên mật khẩu
📧 <b>Hỗ trợ</b> - Liên hệ với chúng tôi

Hãy đặt câu hỏi hoặc chọn chủ đề bên dưới nhé! 😊`
        },

        // ĐĂNG KÝ TÀI KHOẢN
        register: {
            patterns: ['đăng ký', 'tạo tài khoản', 'đăng kí', 'dang ky', 'sign up', 'signup', 'tài khoản mới'],
            response: `📝 <b>HƯỚNG DẪN ĐĂNG KÝ TÀI KHOẢN</b>

<b>Bước 1: Truy cập trang đăng ký</b>
👉 Click "Đăng ký" ở góc phải trên
👉 Hoặc: <a href="signup.html">Trang đăng ký</a>

<b>Bước 2: Chọn vai trò</b>
• 🎓 Sinh viên - Để học các khóa học
• 👨‍🏫 Giảng viên - Để tạo và dạy khóa học

<b>Bước 3: Điền thông tin</b>
• Họ và tên đầy đủ
• Email (dùng để đăng nhập)
• Mật khẩu (tối thiểu 8 ký tự)

<b>Bước 4: Click "Đăng ký"</b>
✅ Sau đó đăng nhập với tài khoản vừa tạo!`
        },

        // ĐĂNG NHẬP
        login: {
            patterns: ['đăng nhập', 'dang nhap', 'login', 'sign in', 'vào tài khoản'],
            response: `🔐 <b>HƯỚNG DẪN ĐĂNG NHẬP</b>

<b>Bước 1: Vào trang đăng nhập</b>
👉 Click "Đăng nhập" ở góc phải trên
👉 Hoặc: <a href="signin.html">Trang đăng nhập</a>

<b>Bước 2: Chọn vai trò</b>
👉 Chọn đúng vai trò giống lúc đăng ký

<b>Bước 3: Nhập thông tin</b>
• Email đã đăng ký
• Mật khẩu

<b>Bước 4: Click "Đăng nhập"</b>
✅ Thành công → Chuyển về trang chủ

💡 Tick "Nhớ tôi" để lần sau không cần nhập lại!`
        },

        // QUÊN MẬT KHẨU
        forgotPassword: {
            patterns: ['quên mật khẩu', 'quen mat khau', 'forgot password', 'reset password', 'đặt lại mật khẩu', 'lấy lại mật khẩu'],
            response: `🔑 <b>HƯỚNG DẪN LẤY LẠI MẬT KHẨU</b>

<b>Bước 1: Vào trang quên mật khẩu</b>
👉 Click "Quên mật khẩu?" ở trang đăng nhập
👉 Hoặc: <a href="forgot-password.html">Quên mật khẩu</a>

<b>Bước 2: Nhập email đã đăng ký</b>

<b>Bước 3: Kiểm tra email</b>
• Mở hộp thư (kiểm tra cả Spam)
• Tìm email từ Learnify

<b>Bước 4: Click link trong email</b>
• Nhập mật khẩu mới (tối thiểu 8 ký tự)
• Đăng nhập lại

⚠️ Link có hiệu lực trong 24 giờ!`
        },

        // ĐĂNG KÝ KHÓA HỌC
        enrollCourse: {
            patterns: ['đăng ký khóa học', 'đăng kí khóa học', 'enroll', 'mua khóa học', 'tham gia khóa học', 'học khóa', 'đăng ký học', 'cách đăng ký khóa', 'cách mua'],
            response: `📚 <b>HƯỚNG DẪN ĐĂNG KÝ KHÓA HỌC</b>

<b>Bước 1: Đăng nhập tài khoản</b>
👉 Cần đăng nhập trước khi mua

<b>Bước 2: Tìm khóa học</b>
👉 Vào <a href="courses.html">Khóa học</a>
👉 Chọn khóa học muốn đăng ký

<b>Bước 3: Xem thông tin</b>
• Đọc mô tả, nội dung bài học
• Kiểm tra giá và đánh giá

<b>Bước 4: Đăng ký/Mua</b>

📗 <b>Khóa MIỄN PHÍ:</b>
• Click "Đăng ký ngay" → Học ngay!

💳 <b>Khóa TRẢ PHÍ:</b>
• Click "Mua khóa học"
• Chuyển khoản theo hướng dẫn
• Click "Xác nhận đã thanh toán"
• Chờ nhận mã kích hoạt qua email
• Nhập mã để mở khóa

<b>Bước 5:</b> Vào <a href="my-courses.html">Khóa học của tôi</a> để học!`
        },

        // THANH TOÁN
        payment: {
            patterns: ['thanh toán', 'payment', 'chuyển khoản', 'trả tiền', 'checkout', 'giá', 'phí', 'bao nhiêu tiền'],
            response: `💳 <b>HƯỚNG DẪN THANH TOÁN</b>

<b>Phương thức:</b> Chuyển khoản ngân hàng

<b>Bước 1:</b> Chọn khóa học → Click "Mua khóa học"

<b>Bước 2:</b> Xem thông tin thanh toán
• Số tài khoản ngân hàng
• Tên chủ tài khoản
• Số tiền cần thanh toán
• Nội dung chuyển khoản (MÃ ĐƠN HÀNG)

<b>Bước 3:</b> Chuyển khoản
• Mở app ngân hàng
• Chuyển khoản theo thông tin
• ⚠️ Nhập đúng nội dung!

<b>Bước 4:</b> Xác nhận
• Click "Xác nhận đã thanh toán"
• Chờ Admin kiểm tra (trong 24h)

<b>Bước 5:</b> Nhận mã kích hoạt qua email

📧 Chờ quá 24h? Liên hệ: support@learnify.local`
        },

        // MÃ KÍCH HOẠT
        activationCode: {
            patterns: ['mã kích hoạt', 'activation code', 'nhập mã', 'kích hoạt khóa học', 'mở khóa', 'code'],
            response: `🔓 <b>HƯỚNG DẪN NHẬP MÃ KÍCH HOẠT</b>

<b>Mã kích hoạt là gì?</b>
Sau khi thanh toán được duyệt, bạn nhận mã qua email để mở khóa khóa học.

<b>Cách nhập:</b>

<b>Bước 1:</b> Đăng nhập tài khoản

<b>Bước 2:</b> Vào <a href="my-courses.html">Khóa học của tôi</a>

<b>Bước 3:</b> Tìm khóa "Chờ kích hoạt"

<b>Bước 4:</b> Nhập mã 8 ký tự từ email

<b>Bước 5:</b> Click "Kích hoạt"

✅ Mã đúng → Học ngay!
❌ Mã sai → Kiểm tra lại email

⚠️ Chưa nhận mã? Kiểm tra Spam hoặc liên hệ support@learnify.local`
        },

        // KHÓA HỌC CỦA TÔI
        myCourses: {
            patterns: ['khóa học của tôi', 'my courses', 'khóa đã đăng ký', 'xem khóa học', 'học tiếp', 'tiếp tục học'],
            response: `📖 <b>KHÓA HỌC CỦA BẠN</b>

<b>Cách truy cập:</b>
👉 Click avatar/tên ở góc phải
👉 Chọn "Khóa học của tôi"
👉 Hoặc: <a href="my-courses.html">Khóa học của tôi</a>

<b>Các trạng thái:</b>
🟢 <b>Đang học</b> - Vào học ngay
🟡 <b>Chờ kích hoạt</b> - Cần nhập mã
🔴 <b>Chờ thanh toán</b> - Cần thanh toán
✅ <b>Hoàn thành</b> - Đã học xong

<b>Trong khóa học:</b>
• Xem video bài giảng
• Làm bài kiểm tra Quiz
• Theo dõi tiến độ (%)
• Đặt câu hỏi giảng viên`
        },

        // QUIZ
        quiz: {
            patterns: ['quiz', 'bài kiểm tra', 'bài tập', 'làm bài', 'test', 'trắc nghiệm'],
            response: `📝 <b>HƯỚNG DẪN LÀM QUIZ</b>

<b>Bước 1:</b> Mở khóa học từ <a href="my-courses.html">Khóa học của tôi</a>

<b>Bước 2:</b> Click biểu tượng Quiz bên cạnh bài học

<b>Bước 3:</b> Làm bài
• Đọc kỹ câu hỏi
• Chọn đáp án
• Có thể có giới hạn thời gian

<b>Bước 4:</b> Click "Nộp bài"
• Xem điểm và đáp án đúng

<b>Điểm đạt:</b> 60% trở lên
<b>Làm lại:</b> Được, điểm cao nhất được ghi nhận!

💡 Không đạt? Xem lại video để hiểu rõ hơn!`
        },

        // GIẢNG VIÊN
        becomeTeacher: {
            patterns: ['giảng viên', 'teacher', 'dạy học', 'tạo khóa học', 'trở thành giảng viên', 'muốn dạy'],
            response: `👨‍🏫 <b>TRỞ THÀNH GIẢNG VIÊN</b>

<b>Bước 1:</b> Đăng ký với vai trò "Giảng viên"
👉 <a href="signup.html">Đăng ký</a>

<b>Bước 2:</b> Đăng nhập (chọn vai trò Giảng viên)

<b>Bước 3:</b> Vào Dashboard Giảng viên
👉 Click "Dashboard" ở menu

<b>Bước 4:</b> Tạo khóa học mới
• Click "Thêm khóa học"
• Điền: Tên, Mô tả, Giá, Ảnh bìa

<b>Bước 5:</b> Thêm bài học
• Upload video/tài liệu
• Tạo Quiz

<b>Bước 6:</b> Click "Xuất bản"
✅ Học viên có thể đăng ký!`
        },

        // LIÊN HỆ
        contact: {
            patterns: ['liên hệ', 'contact', 'hỗ trợ', 'support', 'trợ giúp', 'help', 'gặp vấn đề'],
            response: `📧 <b>LIÊN HỆ HỖ TRỢ</b>

<b>Email:</b> support@learnify.local

<b>Trang liên hệ:</b> <a href="contact.html">Liên hệ chúng tôi</a>

<b>Khi liên hệ, cung cấp:</b>
• Email tài khoản
• Mô tả vấn đề chi tiết
• Screenshot (nếu có)
• Mã đơn hàng (nếu về thanh toán)

<b>Phản hồi:</b> Trong 24-48 giờ làm việc

<b>Vấn đề thường gặp:</b>
• Không đăng nhập → <a href="forgot-password.html">Đặt lại mật khẩu</a>
• Chưa nhận mã → Kiểm tra Spam
• Lỗi video → Đổi trình duyệt`
        },

        // VỀ LEARNIFY
        about: {
            patterns: ['learnify là gì', 'giới thiệu', 'about', 'về chúng tôi'],
            response: `🎓 <b>VỀ LEARNIFY</b>

Learnify là nền tảng học trực tuyến với:

✅ Khóa học chất lượng từ giảng viên uy tín
✅ Học mọi lúc mọi nơi
✅ Hệ thống Quiz kiểm tra kiến thức
✅ Theo dõi tiến độ học tập
✅ Chứng chỉ hoàn thành
✅ Hỏi đáp với giảng viên
✅ Trợ lý ảo hỗ trợ 24/7

<b>Sứ mệnh:</b> Mang kiến thức đến gần hơn với mọi người!

👉 <a href="about.html">Tìm hiểu thêm</a>`
        },

        // DANH MỤC
        categories: {
            patterns: ['danh mục', 'category', 'loại khóa học', 'chủ đề', 'có những khóa học gì'],
            response: `📂 <b>DANH MỤC KHÓA HỌC</b>

🖥️ <b>Công nghệ thông tin</b>
• Lập trình Web, Mobile
• Backend, Database

🎨 <b>Thiết kế</b>
• UI/UX Design
• Graphic Design, Figma

📈 <b>Marketing</b>
• Digital Marketing
• SEO/SEM, Social Media

💼 <b>Kinh doanh</b>
• Khởi nghiệp
• Kỹ năng mềm

🌐 <b>Ngoại ngữ</b>
• Tiếng Anh, IELTS, TOEIC

👉 Xem tất cả: <a href="courses.html">Khóa học</a>`
        },

        // CẢM ƠN
        thanks: {
            patterns: ['cảm ơn', 'thank', 'thanks', 'tks', 'cam on'],
            response: `Không có gì! 😊 

Rất vui được hỗ trợ bạn. Nếu có thêm câu hỏi, đừng ngại hỏi mình nhé!

Chúc bạn học tập hiệu quả trên Learnify! 🎓`
        },

        // TẠM BIỆT
        goodbye: {
            patterns: ['tạm biệt', 'bye', 'goodbye', 'bai bai'],
            response: `Tạm biệt bạn! 👋

Hẹn gặp lại trên Learnify. Chúc bạn học tập vui vẻ! 

Cần hỗ trợ, hãy quay lại nhé! 😊`
        },

        // ===== CÁC CÂU HỎI CHI TIẾT VỀ KHÓA HỌC =====

        // XEM VIDEO BÀI GIẢNG
        watchVideo: {
            patterns: ['xem video', 'video bài giảng', 'xem bài giảng', 'video không chạy', 'không xem được video', 'lỗi video', 'video bị lỗi'],
            response: `📹 <b>HƯỚNG DẪN XEM VIDEO BÀI GIẢNG</b>

<b>Cách xem video:</b>
1. Vào <a href="my-courses.html">Khóa học của tôi</a>
2. Chọn khóa học muốn học
3. Click vào bài học trong danh sách
4. Video sẽ tự động phát

<b>Nếu video không chạy:</b>
• Kiểm tra kết nối internet
• Thử refresh lại trang (F5)
• Đổi trình duyệt (Chrome, Firefox, Edge)
• Xóa cache trình duyệt
• Tắt VPN nếu đang dùng

<b>Điều khiển video:</b>
• Tua nhanh/chậm
• Điều chỉnh tốc độ phát (0.5x - 2x)
• Bật/tắt phụ đề (nếu có)
• Xem fullscreen

💡 Video xem ≥90% sẽ tự động đánh dấu hoàn thành!`
        },

        // CHỨNG CHỈ HOÀN THÀNH
        certificate: {
            patterns: ['chứng chỉ', 'certificate', 'giấy chứng nhận', 'lấy chứng chỉ', 'nhận chứng chỉ', 'xem chứng chỉ', 'tải chứng chỉ'],
            response: `🎓 <b>CHỨNG CHỈ HOÀN THÀNH KHÓA HỌC</b>

<b>Điều kiện nhận chứng chỉ:</b>
✅ Hoàn thành 100% bài học
✅ Đạt điểm Quiz tối thiểu (nếu có)
✅ Khóa học có cấp chứng chỉ

<b>Cách lấy chứng chỉ:</b>
1. Hoàn thành tất cả bài học
2. Vào <a href="my-courses.html">Khóa học của tôi</a>
3. Tìm khóa học đã hoàn thành
4. Click "Xem chứng chỉ" hoặc "Tải chứng chỉ"

<b>Định dạng chứng chỉ:</b>
• PDF có thể in
• Có mã xác thực
• Ghi rõ tên học viên và khóa học

💡 Chứng chỉ có giá trị vĩnh viễn và có thể thêm vào CV/LinkedIn!`
        },

        // ĐÁNH GIÁ KHÓA HỌC
        review: {
            patterns: ['đánh giá', 'review', 'nhận xét', 'rating', 'sao', 'bình luận khóa học', 'feedback'],
            response: `⭐ <b>ĐÁNH GIÁ KHÓA HỌC</b>

<b>Cách đánh giá khóa học:</b>
1. Học ít nhất 50% khóa học
2. Vào trang chi tiết khóa học
3. Tìm phần "Đánh giá"
4. Chọn số sao (1-5)
5. Viết nhận xét (tùy chọn)
6. Click "Gửi đánh giá"

<b>Lưu ý:</b>
• Mỗi học viên chỉ đánh giá 1 lần/khóa học
• Có thể sửa đánh giá sau
• Đánh giá giúp giảng viên cải thiện

<b>Xem đánh giá khóa học:</b>
• Vào trang chi tiết khóa học
• Cuộn xuống phần "Đánh giá từ học viên"
• Xem rating trung bình và nhận xét`
        },

        // KHUYẾN MÃI / GIẢM GIÁ
        discount: {
            patterns: ['giảm giá', 'khuyến mãi', 'mã giảm giá', 'coupon', 'voucher', 'sale', 'ưu đãi', 'discount', 'promotion'],
            response: `🏷️ <b>KHUYẾN MÃI & MÃ GIẢM GIÁ</b>

<b>Cách sử dụng mã giảm giá:</b>
1. Chọn khóa học muốn mua
2. Click "Mua khóa học"
3. Tìm ô "Nhập mã giảm giá"
4. Nhập mã và click "Áp dụng"
5. Giá sẽ được cập nhật

<b>Nguồn nhận mã giảm giá:</b>
• Email từ Learnify (đăng ký nhận tin)
• Fanpage Facebook Learnify
• Các dịp lễ, sự kiện đặc biệt
• Chương trình giới thiệu bạn bè

<b>Lưu ý:</b>
• Mỗi mã có điều kiện sử dụng riêng
• Kiểm tra thời hạn mã
• Một số mã chỉ áp dụng cho khóa học cụ thể

📧 Đăng ký nhận tin để không bỏ lỡ ưu đãi!`
        },

        // HỌC OFFLINE
        offline: {
            patterns: ['học offline', 'tải video', 'download video', 'không có mạng', 'xem offline', 'tải xuống', 'học không cần mạng'],
            response: `📥 <b>HỌC OFFLINE (KHÔNG CẦN MẠNG)</b>

<b>Hiện tại:</b>
Learnify chưa hỗ trợ tải video về máy để xem offline.

<b>Lý do:</b>
• Bảo vệ bản quyền nội dung
• Đảm bảo chất lượng video

<b>Giải pháp thay thế:</b>
• Sử dụng 4G/5G khi không có WiFi
• Tải tài liệu PDF đính kèm (nếu có)
• Ghi chú lại nội dung quan trọng

<b>Trong tương lai:</b>
Chúng tôi đang phát triển tính năng học offline. Hãy theo dõi cập nhật!`
        },

        // ỨNG DỤNG MOBILE
        mobileApp: {
            patterns: ['app mobile', 'ứng dụng', 'điện thoại', 'android', 'ios', 'iphone', 'học trên điện thoại', 'mobile'],
            response: `📱 <b>HỌC TRÊN ĐIỆN THOẠI</b>

<b>Hiện tại:</b>
Learnify chưa có ứng dụng riêng, nhưng website hoạt động tốt trên điện thoại!

<b>Cách học trên điện thoại:</b>
1. Mở trình duyệt (Chrome, Safari)
2. Truy cập website Learnify
3. Đăng nhập tài khoản
4. Học bình thường như trên máy tính

<b>Mẹo:</b>
• Thêm vào màn hình chính để truy cập nhanh
• Xoay ngang điện thoại khi xem video
• Sử dụng tai nghe để nghe rõ hơn

<b>Trong tương lai:</b>
Ứng dụng mobile đang được phát triển. Hãy theo dõi cập nhật!`
        },

        // THỜI GIAN HỌC
        studyTime: {
            patterns: ['thời gian học', 'học bao lâu', 'mất bao lâu', 'thời hạn', 'hết hạn', 'bao lâu xong', 'deadline', 'thời gian truy cập'],
            response: `⏰ <b>THỜI GIAN HỌC & THỜI HẠN TRUY CẬP</b>

<b>Thời gian hoàn thành:</b>
• Tùy thuộc vào độ dài khóa học
• Xem thông tin "Tổng thời lượng" ở trang khóa học
• Học theo tốc độ riêng của bạn

<b>Thời hạn truy cập:</b>
• Hầu hết khóa học: Truy cập vĩnh viễn
• Một số khóa học có thời hạn (ghi rõ khi mua)

<b>Không có deadline:</b>
• Học linh hoạt theo lịch của bạn
• Có thể tạm dừng và tiếp tục bất cứ lúc nào
• Xem lại bài học không giới hạn

💡 Khuyên bạn nên đặt mục tiêu học mỗi ngày để hoàn thành sớm!`
        },

        // YÊU CẦU HỆ THỐNG
        requirements: {
            patterns: ['yêu cầu', 'cấu hình', 'thiết bị', 'máy tính', 'laptop', 'trình duyệt', 'browser', 'cần gì để học'],
            response: `💻 <b>YÊU CẦU HỆ THỐNG</b>

<b>Thiết bị:</b>
• Máy tính (Windows/Mac/Linux)
• Tablet hoặc điện thoại

<b>Trình duyệt:</b>
• Chrome (khuyến nghị)
• Firefox
• Safari
• Edge
• Phiên bản mới nhất

<b>Internet:</b>
• Tốc độ tối thiểu: 2 Mbps
• Khuyến nghị: 5+ Mbps cho video HD

<b>Khác:</b>
• Loa hoặc tai nghe
• Bàn phím (cho ghi chú)

💡 Không cần cài đặt phần mềm, học trực tiếp trên web!`
        },

        // HOÀN TIỀN
        refund: {
            patterns: ['hoàn tiền', 'refund', 'trả lại tiền', 'hủy mua', 'đổi trả', 'không muốn học nữa', 'hủy đơn hàng'],
            response: `💰 <b>CHÍNH SÁCH HOÀN TIỀN</b>

<b>Điều kiện hoàn tiền:</b>
✅ Yêu cầu trong vòng 7 ngày từ ngày mua
✅ Chưa hoàn thành quá 30% khóa học
✅ Có lý do chính đáng

<b>Cách yêu cầu hoàn tiền:</b>
1. Gửi email: support@learnify.local
2. Tiêu đề: "Yêu cầu hoàn tiền - [Mã đơn hàng]"
3. Nội dung: Lý do chi tiết

<b>Thời gian xử lý:</b>
• Phản hồi: 1-2 ngày làm việc
• Hoàn tiền: 5-7 ngày làm việc

<b>Không hoàn tiền nếu:</b>
❌ Đã học quá 30%
❌ Quá 7 ngày từ ngày mua
❌ Khóa học miễn phí`
        },

        // LỖI KỸ THUẬT
        technicalIssue: {
            patterns: ['lỗi kỹ thuật', 'bug', 'không load được', 'bị lỗi', 'không hoạt động', 'trang trắng', 'không hiển thị', 'lỗi hệ thống'],
            response: `🔧 <b>XỬ LÝ LỖI KỸ THUẬT</b>

<b>Các bước khắc phục cơ bản:</b>
1. Refresh trang (F5 hoặc Ctrl+R)
2. Xóa cache trình duyệt
3. Đổi trình duyệt khác
4. Kiểm tra kết nối internet
5. Tắt VPN/Proxy nếu có

<b>Xóa cache Chrome:</b>
• Ctrl + Shift + Delete
• Chọn "Cached images and files"
• Click "Clear data"

<b>Nếu vẫn lỗi:</b>
📧 Liên hệ: support@learnify.local

<b>Khi báo lỗi, cung cấp:</b>
• Mô tả lỗi chi tiết
• Screenshot màn hình
• URL trang bị lỗi
• Trình duyệt và thiết bị đang dùng`
        },

        // TIẾN ĐỘ HỌC
        progress: {
            patterns: ['tiến độ', 'progress', 'phần trăm', 'hoàn thành', 'đã học', 'còn bao nhiêu', 'xem tiến độ'],
            response: `📊 <b>THEO DÕI TIẾN ĐỘ HỌC TẬP</b>

<b>Cách xem tiến độ:</b>
1. Vào <a href="my-courses.html">Khóa học của tôi</a>
2. Xem % hoàn thành của mỗi khóa
3. Click vào khóa để xem chi tiết

<b>Tiến độ được tính dựa trên:</b>
• Số bài học đã hoàn thành
• Video đã xem (≥90% = hoàn thành)
• Quiz đã làm (nếu có)

<b>Đánh dấu hoàn thành:</b>
• Tự động khi xem ≥90% video
• Hoặc click "Đánh dấu hoàn thành"

<b>Lưu ý:</b>
• Tiến độ được lưu tự động
• Có thể xem lại bài đã học
• Hoàn thành 100% để nhận chứng chỉ!`
        },

        // NỘI DUNG KHÓA HỌC
        courseContent: {
            patterns: ['nội dung khóa học', 'học những gì', 'bài học gồm gì', 'xem trước', 'preview', 'mục lục', 'syllabus'],
            response: `📋 <b>XEM NỘI DUNG KHÓA HỌC</b>

<b>Cách xem nội dung:</b>
1. Vào trang chi tiết khóa học
2. Cuộn xuống phần "Nội dung khóa học"
3. Xem danh sách các bài học

<b>Thông tin hiển thị:</b>
• Tên bài học
• Thời lượng video
• Loại: Video/Quiz/Tài liệu
• Một số bài có thể xem miễn phí (Preview)

<b>Mẹo chọn khóa học:</b>
• Xem số lượng bài học
• Xem tổng thời lượng
• Đọc mô tả từng phần
• Xem bài Preview nếu có

💡 Nếu không chắc chắn, hãy xem các bài Preview miễn phí trước khi mua!`
        },

        // GIẢNG VIÊN / NGƯỜI DẠY
        instructor: {
            patterns: ['giảng viên là ai', 'người dạy', 'thông tin giảng viên', 'teacher info', 'ai dạy', 'kinh nghiệm giảng viên'],
            response: `👨‍🏫 <b>THÔNG TIN GIẢNG VIÊN</b>

<b>Xem thông tin giảng viên:</b>
1. Vào trang chi tiết khóa học
2. Tìm phần "Giảng viên" hoặc "Về giảng viên"

<b>Thông tin hiển thị:</b>
• Tên và ảnh giảng viên
• Mô tả về giảng viên
• Số khóa học đã tạo
• Số học viên đã dạy
• Rating trung bình

<b>Liên hệ giảng viên:</b>
• Đặt câu hỏi trong phần Q&A của khóa học
• Giảng viên sẽ trả lời qua hệ thống

💡 Chọn khóa học từ giảng viên có rating cao và nhiều học viên!`
        },

        // CẬP NHẬT KHÓA HỌC
        courseUpdate: {
            patterns: ['cập nhật khóa học', 'update', 'bài mới', 'nội dung mới', 'có update không', 'khóa học có mới không'],
            response: `🔄 <b>CẬP NHẬT NỘI DUNG KHÓA HỌC</b>

<b>Khóa học có được cập nhật không?</b>
• Tùy thuộc vào giảng viên
• Một số khóa được cập nhật thường xuyên
• Thông tin cập nhật ghi ở trang chi tiết

<b>Khi có cập nhật:</b>
• Bạn được truy cập nội dung mới miễn phí
• Nhận thông báo qua hệ thống
• Xem bài mới trong danh sách bài học

<b>Xem lịch sử cập nhật:</b>
• Vào trang chi tiết khóa học
• Tìm phần "Cập nhật gần đây" hoặc "Changelog"

💡 Khóa học công nghệ thường được cập nhật để theo kịp xu hướng!`
        },

        // HỌC NHÓM
        groupStudy: {
            patterns: ['học nhóm', 'học cùng bạn', 'mua cho nhiều người', 'tài khoản team', 'doanh nghiệp', 'corporate', 'business'],
            response: `👥 <b>HỌC NHÓM & DOANH NGHIỆP</b>

<b>Mua cho cá nhân:</b>
• Mỗi tài khoản là riêng biệt
• Không chia sẻ tài khoản

<b>Mua cho nhóm/doanh nghiệp:</b>
• Liên hệ để nhận báo giá đặc biệt
• Giảm giá khi mua số lượng lớn
• Quản lý tiến độ học viên

<b>Liên hệ mua nhóm:</b>
📧 Email: support@learnify.local
📝 Tiêu đề: "Yêu cầu báo giá doanh nghiệp"

<b>Thông tin cần cung cấp:</b>
• Tên công ty/tổ chức
• Số lượng học viên
• Khóa học quan tâm`
        },

        // NGÔN NGỮ KHÓA HỌC
        language: {
            patterns: ['ngôn ngữ', 'tiếng việt', 'tiếng anh', 'phụ đề', 'subtitle', 'language', 'có phụ đề không'],
            response: `🌐 <b>NGÔN NGỮ KHÓA HỌC</b>

<b>Ngôn ngữ giảng dạy:</b>
• Phần lớn khóa học bằng Tiếng Việt
• Một số khóa bằng Tiếng Anh

<b>Phụ đề:</b>
• Một số khóa có phụ đề
• Xem thông tin ở trang chi tiết khóa học

<b>Cách kiểm tra ngôn ngữ:</b>
1. Vào trang chi tiết khóa học
2. Tìm phần "Ngôn ngữ" hoặc "Language"
3. Xem bài Preview để nghe thử

<b>Mẹo:</b>
• Dùng chức năng tốc độ phát chậm nếu khó nghe
• Ghi chú lại từ vựng quan trọng`
        },

        // TÀI LIỆU ĐÍNH KÈM
        materials: {
            patterns: ['tài liệu', 'file đính kèm', 'download tài liệu', 'pdf', 'bài tập', 'resource', 'tải tài liệu', 'material'],
            response: `📄 <b>TÀI LIỆU ĐÍNH KÈM</b>

<b>Các loại tài liệu:</b>
• PDF bài giảng
• Code source (khóa lập trình)
• File bài tập
• Template/Mẫu
• Tài liệu tham khảo

<b>Cách tải tài liệu:</b>
1. Vào bài học có tài liệu
2. Tìm phần "Tài liệu đính kèm" hoặc "Resources"
3. Click vào file để tải về

<b>Lưu ý:</b>
• Không phải bài nào cũng có tài liệu
• Chỉ tải được khi đã đăng ký khóa học
• File được tải về máy của bạn

💡 Lưu tài liệu để xem offline hoặc in ra!`
        },

        // ĐỔI KHÓA HỌC
        changeCourse: {
            patterns: ['đổi khóa học', 'chuyển khóa', 'mua nhầm', 'đổi sang khóa khác', 'switch course'],
            response: `🔄 <b>ĐỔI KHÓA HỌC</b>

<b>Chính sách đổi khóa học:</b>
• Có thể đổi trong vòng 7 ngày
• Chưa học quá 30% khóa cũ
• Khóa mới có giá tương đương hoặc cao hơn

<b>Cách yêu cầu đổi:</b>
1. Gửi email: support@learnify.local
2. Tiêu đề: "Yêu cầu đổi khóa học"
3. Nội dung:
   • Khóa học hiện tại
   • Khóa học muốn đổi
   • Lý do đổi

<b>Lưu ý:</b>
• Nếu khóa mới đắt hơn → Thanh toán thêm
• Nếu khóa mới rẻ hơn → Không hoàn lại chênh lệch
• Chờ xử lý 2-3 ngày làm việc`
        },

        // KHÓA HỌC PHỔ BIẾN
        popularCourses: {
            patterns: ['khóa học phổ biến', 'khóa hot', 'nhiều người học', 'khóa học hay', 'nên học gì', 'recommend', 'gợi ý khóa học', 'khóa nổi bật'],
            response: `🔥 <b>KHÓA HỌC PHỔ BIẾN</b>

<b>Xem khóa học hot:</b>
• Trang chủ → Phần "Khóa học nổi bật"
• <a href="courses.html">Khóa học</a> → Sắp xếp theo "Phổ biến nhất"

<b>Tiêu chí khóa hot:</b>
• Nhiều học viên đăng ký
• Rating cao (4+ sao)
• Đánh giá tích cực

<b>Danh mục phổ biến:</b>
🖥️ Lập trình Web: HTML, CSS, JavaScript, React
📱 Mobile: Flutter, React Native
🎨 Thiết kế: UI/UX, Figma
📈 Marketing: Digital Marketing, SEO

💡 Xem đánh giá từ học viên trước khi quyết định!`
        },

        // KHÓA HỌC MIỄN PHÍ
        freeCourses: {
            patterns: ['khóa học miễn phí', 'free course', 'học miễn phí', 'không mất tiền', 'có khóa free không', 'khóa 0 đồng'],
            response: `🆓 <b>KHÓA HỌC MIỄN PHÍ</b>

<b>Tìm khóa miễn phí:</b>
1. Vào <a href="courses.html">Khóa học</a>
2. Lọc theo "Giá" → "Miễn phí"
3. Duyệt danh sách

<b>Khóa miễn phí bao gồm:</b>
• Đầy đủ bài học như khóa trả phí
• Có thể có Quiz
• Một số có chứng chỉ

<b>Tại sao có khóa miễn phí?</b>
• Giảng viên muốn chia sẻ kiến thức
• Khóa học cơ bản, nhập môn
• Marketing cho khóa nâng cao

<b>Cách đăng ký:</b>
• Click "Đăng ký ngay" → Học ngay!
• Không cần thanh toán

💡 Bắt đầu với khóa miễn phí để trải nghiệm nền tảng!`
        },

        // SO SÁNH KHÓA HỌC
        compareCourses: {
            patterns: ['so sánh khóa học', 'khóa nào tốt hơn', 'khác nhau gì', 'nên chọn khóa nào', 'compare'],
            response: `⚖️ <b>SO SÁNH & CHỌN KHÓA HỌC</b>

<b>Tiêu chí so sánh:</b>

📊 <b>Rating & Đánh giá:</b>
• Chọn khóa có rating 4+ sao
• Đọc nhận xét từ học viên

👥 <b>Số lượng học viên:</b>
• Khóa nhiều học viên = được tin tưởng

⏱️ <b>Thời lượng:</b>
• Phù hợp với thời gian bạn có

💰 <b>Giá:</b>
• So sánh giá với nội dung nhận được

👨‍🏫 <b>Giảng viên:</b>
• Kinh nghiệm và chuyên môn

📅 <b>Cập nhật:</b>
• Khóa được update mới nhất

💡 Xem bài Preview miễn phí để đánh giá phong cách giảng dạy!`
        },

        // LỘ TRÌNH HỌC
        learningPath: {
            patterns: ['lộ trình học', 'học từ đâu', 'bắt đầu từ đâu', 'thứ tự học', 'roadmap', 'học gì trước', 'beginner'],
            response: `🛤️ <b>LỘ TRÌNH HỌC TẬP</b>

<b>Nếu bạn là người mới:</b>
1. Bắt đầu với khóa "Cơ bản" / "Nhập môn"
2. Học theo thứ tự bài học
3. Làm Quiz sau mỗi phần
4. Thực hành song song

<b>Lộ trình phổ biến:</b>

🖥️ <b>Lập trình Web:</b>
HTML/CSS → JavaScript → React/Vue → Node.js

📱 <b>Mobile:</b>
JavaScript → React Native hoặc Dart → Flutter

🎨 <b>UI/UX Design:</b>
Nguyên lý thiết kế → Figma → UX Research

📈 <b>Marketing:</b>
Digital Marketing cơ bản → SEO → Social Media

<b>Mẹo:</b>
• Xem phần "Yêu cầu đầu vào" của khóa học
• Hỏi chatbot để được tư vấn lộ trình!`
        },

        // HỌC LÚC NÀO
        whenToStudy: {
            patterns: ['học lúc nào', 'thời gian học tốt', 'học bao nhiêu giờ', 'lịch học', 'schedule', 'khi nào nên học'],
            response: `📅 <b>THỜI GIAN HỌC HIỆU QUẢ</b>

<b>Ưu điểm học online:</b>
• Học mọi lúc, mọi nơi
• Không deadline cố định
• Tự điều chỉnh tốc độ

<b>Khuyến nghị:</b>
• Học 30-60 phút/ngày
• Đặt lịch học cố định
• Nghỉ giải lao mỗi 25 phút

<b>Thời điểm học tốt:</b>
• Sáng sớm (6-8h): Não tỉnh táo
• Trưa (12-13h): Tranh thủ giờ nghỉ
• Tối (20-22h): Sau giờ làm

<b>Mẹo học hiệu quả:</b>
• Tắt thông báo điện thoại
• Chuẩn bị sổ ghi chú
• Thực hành ngay sau khi học
• Ôn lại bài hôm trước

💡 Quan trọng là đều đặn, không cần học nhiều một lúc!`
        },

        // KIỂM TRA ĐƠN HÀNG
        checkOrder: {
            patterns: ['kiểm tra đơn hàng', 'xem đơn hàng', 'trạng thái đơn', 'order status', 'đơn của tôi', 'lịch sử mua'],
            response: `📦 <b>KIỂM TRA ĐƠN HÀNG</b>

<b>Xem lịch sử đơn hàng:</b>
1. Đăng nhập tài khoản
2. Click avatar → "Hồ sơ" hoặc "Profile"
3. Tìm tab "Lịch sử đơn hàng"

<b>Trạng thái đơn hàng:</b>
🟡 <b>Chờ thanh toán:</b> Cần chuyển khoản
🟠 <b>Chờ xác nhận:</b> Đã thanh toán, chờ Admin duyệt
🟢 <b>Hoàn thành:</b> Đã kích hoạt khóa học
🔴 <b>Đã hủy:</b> Đơn bị hủy/từ chối

<b>Thông tin đơn hàng:</b>
• Mã đơn hàng
• Khóa học đã mua
• Ngày mua
• Số tiền
• Trạng thái

📧 Có vấn đề? Liên hệ support@learnify.local`
        },

        // BẢO MẬT TÀI KHOẢN
        security: {
            patterns: ['bảo mật', 'đổi mật khẩu', 'security', 'tài khoản bị hack', 'mật khẩu yếu', 'bảo vệ tài khoản'],
            response: `🔒 <b>BẢO MẬT TÀI KHOẢN</b>

<b>Đổi mật khẩu:</b>
1. Đăng nhập tài khoản
2. Vào Hồ sơ → Cài đặt bảo mật
3. Nhập mật khẩu cũ và mới
4. Lưu thay đổi

<b>Mật khẩu an toàn:</b>
• Tối thiểu 8 ký tự
• Có chữ HOA, chữ thường
• Có số và ký tự đặc biệt
• Không dùng thông tin cá nhân

<b>Bảo vệ tài khoản:</b>
• Không chia sẻ mật khẩu
• Đăng xuất khi dùng máy công cộng
• Không click link lạ

<b>Nghi ngờ bị hack?</b>
• Đổi mật khẩu ngay
• Liên hệ support@learnify.local`
        },

        // CẬP NHẬT THÔNG TIN CÁ NHÂN
        updateProfile: {
            patterns: ['cập nhật thông tin', 'đổi tên', 'đổi email', 'đổi avatar', 'chỉnh sửa hồ sơ', 'edit profile', 'update profile'],
            response: `👤 <b>CẬP NHẬT THÔNG TIN CÁ NHÂN</b>

<b>Cách cập nhật:</b>
1. Đăng nhập tài khoản
2. Click avatar → "Hồ sơ" hoặc "Profile"
3. Click "Chỉnh sửa"
4. Thay đổi thông tin
5. Click "Lưu"

<b>Có thể thay đổi:</b>
✅ Họ tên
✅ Ảnh đại diện
✅ Số điện thoại
✅ Mật khẩu

<b>Không thể thay đổi:</b>
❌ Email (liên hệ support nếu cần)
❌ Vai trò (Sinh viên/Giảng viên)

💡 Cập nhật ảnh đại diện để hồ sơ chuyên nghiệp hơn!`
        },

        // XÓA TÀI KHOẢN
        deleteAccount: {
            patterns: ['xóa tài khoản', 'delete account', 'hủy tài khoản', 'không dùng nữa'],
            response: `🗑️ <b>XÓA TÀI KHOẢN</b>

<b>Lưu ý trước khi xóa:</b>
⚠️ Hành động không thể hoàn tác
⚠️ Mất toàn bộ tiến độ học
⚠️ Không thể truy cập khóa học đã mua
⚠️ Không hoàn tiền

<b>Cách xóa tài khoản:</b>
1. Gửi email: support@learnify.local
2. Tiêu đề: "Yêu cầu xóa tài khoản"
3. Xác nhận email đăng ký

<b>Thay vì xóa, bạn có thể:</b>
• Tạm ngừng học (không cần thao tác gì)
• Đổi mật khẩu nếu lo bảo mật
• Tắt thông báo email

📧 Cần hỗ trợ thêm? support@learnify.local`
        },

        // ===== CÁC KHÓA HỌC CỤ THỂ TRÊN HỆ THỐNG =====

        // KHÓA HỌC REACTJS
        reactCourse: {
            patterns: ['reactjs', 'react js', 'react', 'học react', 'khóa react', 'reactjs cơ bản'],
            response: `⚛️ <b>KHÓA HỌC REACTJS CƠ BẢN</b>

<b>Thông tin khóa học:</b>
📚 <b>Tên:</b> ReactJS Cơ Bản
👨‍🏫 <b>Giảng viên:</b> Nguyễn Văn A
💰 <b>Giá:</b> MIỄN PHÍ
📂 <b>Danh mục:</b> Lập trình Web

<b>Nội dung học:</b>
• Bài 1.1: Giới thiệu ReactJS - Tổng quan về React và Virtual DOM
• Bài 1.2: JSX là gì? - Cách viết JSX và compile sang JavaScript
• Các bài học về Components, Props, State
• Hooks: useState, useEffect
• Xây dựng ứng dụng thực tế

<b>Yêu cầu đầu vào:</b>
• Biết HTML, CSS cơ bản
• Biết JavaScript cơ bản

<b>Phù hợp với:</b>
• Người mới bắt đầu học React
• Muốn làm Frontend Developer

👉 <a href="courses.html">Đăng ký học ngay</a> (MIỄN PHÍ)`
        },

        // VIRTUAL DOM
        virtualDom: {
            patterns: ['virtual dom', 'dom ảo', 'dom là gì'],
            response: `🔄 <b>VIRTUAL DOM LÀ GÌ?</b>

Virtual DOM (DOM ảo) là một bản sao nhẹ của DOM thật trong bộ nhớ.

<b>Cách hoạt động:</b>
1️⃣ Khi state thay đổi → React tạo Virtual DOM mới
2️⃣ So sánh Virtual DOM mới với cũ (Diffing)
3️⃣ Chỉ cập nhật phần thay đổi lên DOM thật

<b>Lợi ích:</b>
✅ Tốc độ render nhanh hơn
✅ Tối ưu hiệu suất
✅ Cập nhật UI mượt mà
✅ Developer không cần lo về performance

💡 Học chi tiết trong khóa <b>ReactJS Cơ Bản</b> (MIỄN PHÍ)!

👉 <a href="courses.html">Đăng ký ngay</a>`
        },

        // JSX
        jsxInfo: {
            patterns: ['jsx', 'jsx là gì', 'viết jsx'],
            response: `📝 <b>JSX LÀ GÌ?</b>

JSX (JavaScript XML) cho phép viết HTML trong JavaScript.

<b>Ví dụ JSX:</b>
<code>const element = &lt;h1&gt;Hello, World!&lt;/h1&gt;;</code>

<b>Đặc điểm:</b>
✅ Viết HTML trong JavaScript
✅ Dễ đọc và bảo trì
✅ Compile sang JavaScript thuần

<b>Quy tắc cơ bản:</b>
• Phải có 1 element gốc bao ngoài
• Dùng <code>className</code> thay cho <code>class</code>
• Dùng {} để chèn biến JavaScript
• Self-closing tags: &lt;img /&gt;, &lt;br /&gt;

💡 Học trong <b>Bài 1.2: JSX là gì?</b> - Khóa ReactJS!

👉 <a href="courses.html">Học miễn phí</a>`
        },

        // YÊU CẦU HỌC REACT
        reactRequirements: {
            patterns: ['yêu cầu react', 'điều kiện học react', 'cần gì học react', 'học react cần biết gì'],
            response: `📋 <b>YÊU CẦU TRƯỚC KHI HỌC REACT</b>

<b>Kiến thức cần có:</b>

🌐 <b>HTML cơ bản:</b>
• Các thẻ: div, p, h1, a, img...
• Thuộc tính: id, class, src...

🎨 <b>CSS cơ bản:</b>
• Selector, properties
• Box model, Flexbox

💛 <b>JavaScript cơ bản:</b>
• Biến (let, const)
• Hàm (function, arrow function)
• Array, Object
• ES6 features

<b>Thời gian chuẩn bị:</b>
• HTML/CSS: 2-4 tuần
• JavaScript: 4-6 tuần

💡 Đã biết JS? → Học React ngay!
👉 <a href="courses.html">Khóa ReactJS - MIỄN PHÍ</a>`
        },

        // GIẢNG VIÊN REACT
        reactTeacher: {
            patterns: ['giảng viên react', 'ai dạy react', 'nguyễn văn a'],
            response: `👨‍🏫 <b>GIẢNG VIÊN KHÓA REACTJS</b>

<b>Giảng viên:</b> Nguyễn Văn A

📌 <b>Thông tin:</b>
• Chuyên gia Frontend Development
• Nhiều năm kinh nghiệm React
• Đã đào tạo nhiều học viên thành công

📚 <b>Phong cách giảng dạy:</b>
• Giải thích dễ hiểu cho người mới
• Nhiều ví dụ thực tế
• Code từng bước
• Hỗ trợ học viên tận tình

💰 <b>Khóa học:</b> ReactJS Cơ Bản
📍 <b>Giá:</b> MIỄN PHÍ

👉 <a href="courses.html">Đăng ký học ngay!</a>`
        },

        // KHÓA HỌC NODEJS
        nodeCourse: {
            patterns: ['nodejs', 'node js', 'node', 'express', 'học node', 'backend', 'api', 'khóa nodejs'],
            response: `🟢 <b>KHÓA HỌC NODE.JS & EXPRESS</b>

<b>Thông tin khóa học:</b>
📚 <b>Tên:</b> Node.js & Express
👨‍🏫 <b>Giảng viên:</b> Trần Văn B
💰 <b>Giá:</b> 500,000 VNĐ
📂 <b>Danh mục:</b> Lập trình Web

<b>Nội dung học:</b>
• Bài 1.1: Làm quen với Node.js - Cài đặt môi trường
• Bài 1.2: Express Cơ bản - Khởi tạo server đầu tiên
• Xây dựng RESTful API
• Kết nối Database (MySQL, MongoDB)
• Authentication với JWT
• Deploy ứng dụng

<b>Yêu cầu đầu vào:</b>
• Biết JavaScript cơ bản
• Hiểu về HTTP/API

<b>Sau khi học xong:</b>
• Xây dựng được Backend hoàn chỉnh
• Tạo RESTful API
• Làm Backend Developer

👉 <a href="courses.html">Xem chi tiết khóa học</a>`
        },

        // REST API
        restApi: {
            patterns: ['rest api', 'restful', 'api là gì', 'xây dựng api'],
            response: `🔌 <b>REST API LÀ GÌ?</b>

REST API là cách tiêu chuẩn để các ứng dụng giao tiếp với nhau qua HTTP.

<b>HTTP Methods:</b>
• <b>GET</b> - Lấy dữ liệu
• <b>POST</b> - Tạo mới dữ liệu
• <b>PUT</b> - Cập nhật dữ liệu
• <b>DELETE</b> - Xóa dữ liệu

<b>Ví dụ:</b>
<code>GET /api/users</code> → Lấy danh sách users
<code>POST /api/users</code> → Tạo user mới
<code>PUT /api/users/1</code> → Cập nhật user id=1
<code>DELETE /api/users/1</code> → Xóa user id=1

<b>Học trong khóa:</b>
🟢 <b>Node.js & Express</b> - 500,000 VNĐ
→ Xây dựng REST API từ đầu!

👉 <a href="courses.html">Đăng ký ngay</a>`
        },

        // NPM
        npmInfo: {
            patterns: ['npm', 'npm là gì', 'node package manager', 'cài đặt package'],
            response: `📦 <b>NPM LÀ GÌ?</b>

NPM (Node Package Manager) là trình quản lý thư viện cho Node.js.

<b>Chức năng:</b>
• Cài đặt thư viện/packages
• Quản lý dependencies
• Chạy scripts

<b>Lệnh cơ bản:</b>
• <code>npm init</code> - Tạo project mới
• <code>npm install express</code> - Cài thư viện
• <code>npm start</code> - Chạy project
• <code>npm run dev</code> - Chạy development

<b>Kho thư viện:</b>
npmjs.com - Hơn 2 triệu packages miễn phí!

💡 Học trong <b>Bài 1.1: Làm quen với Node.js</b>

👉 <a href="courses.html">Khóa Node.js & Express</a>`
        },

        // GIẢNG VIÊN NODE
        nodeTeacher: {
            patterns: ['giảng viên node', 'ai dạy node', 'trần văn b'],
            response: `👨‍🏫 <b>GIẢNG VIÊN KHÓA NODE.JS</b>

<b>Giảng viên:</b> Trần Văn B

📌 <b>Thông tin:</b>
• Chuyên gia Backend Development
• Kinh nghiệm Node.js, Express, MongoDB
• Đã xây dựng nhiều hệ thống thực tế

📚 <b>Khóa học bao gồm:</b>
• Video bài giảng chất lượng
• Source code mẫu đầy đủ
• Hướng dẫn deploy
• Hỗ trợ Q&A

💰 <b>Giá:</b> 500,000 VNĐ
⏱️ <b>Truy cập:</b> Vĩnh viễn

👉 <a href="courses.html">Đăng ký học ngay!</a>`
        },

        // HỌC NODE LÀM GÌ
        nodeCareer: {
            patterns: ['học node làm gì', 'việc làm node', 'lương backend', 'backend developer'],
            response: `💼 <b>SAU KHI HỌC NODE.JS</b>

<b>Công việc có thể làm:</b>
• Backend Developer
• API Developer
• Fullstack Developer (+ React)
• DevOps Engineer

<b>Kỹ năng đạt được:</b>
✅ Xây dựng REST API
✅ Kết nối Database
✅ Authentication/Authorization
✅ Deploy ứng dụng

<b>Mức lương (tham khảo):</b>
• Junior: 12-18 triệu/tháng
• Middle: 20-35 triệu/tháng
• Senior: 35-60 triệu/tháng

💡 Kết hợp React + Node = Fullstack!
→ Lương cao hơn 30-50%

👉 <a href="courses.html">Học Node.js - 500k</a>`
        },

        // KHÓA HỌC KHỞI NGHIỆP
        startupCourse: {
            patterns: ['khởi nghiệp', 'startup', 'kinh doanh', 'business', 'kinh doanh online', 'mở shop'],
            response: `🚀 <b>KHÓA HỌC KHỞI NGHIỆP 101</b>

<b>Thông tin khóa học:</b>
📚 <b>Tên:</b> Khởi nghiệp 101
👨‍🏫 <b>Giảng viên:</b> Lê Thị C
💰 <b>Giá:</b> 300,000 VNĐ
📂 <b>Danh mục:</b> Kinh doanh

<b>Nội dung học:</b>
• Bài 1.1: Tư duy khởi nghiệp - Những bước đi đầu tiên
• Xác định ý tưởng kinh doanh
• Nghiên cứu thị trường
• Xây dựng Business Model Canvas
• Gọi vốn và quản lý tài chính
• Marketing căn bản cho startup

<b>Phù hợp với:</b>
• Người muốn khởi nghiệp
• Chủ doanh nghiệp nhỏ
• Sinh viên có ý tưởng kinh doanh

<b>Kết quả đạt được:</b>
• Hiểu rõ quy trình khởi nghiệp
• Xây dựng được kế hoạch kinh doanh
• Tránh được các sai lầm phổ biến

👉 <a href="courses.html">Đăng ký khóa học</a>`
        },

        // BUSINESS MODEL
        businessModel: {
            patterns: ['business model', 'mô hình kinh doanh', 'canvas', 'business model canvas'],
            response: `📋 <b>BUSINESS MODEL CANVAS LÀ GÌ?</b>

Business Model Canvas là công cụ mô tả mô hình kinh doanh trên 1 trang.

<b>9 thành phần:</b>
1️⃣ <b>Customer Segments</b> - Phân khúc khách hàng
2️⃣ <b>Value Propositions</b> - Giá trị cung cấp
3️⃣ <b>Channels</b> - Kênh phân phối
4️⃣ <b>Customer Relations</b> - Quan hệ khách hàng
5️⃣ <b>Revenue Streams</b> - Nguồn doanh thu
6️⃣ <b>Key Resources</b> - Nguồn lực chính
7️⃣ <b>Key Activities</b> - Hoạt động chính
8️⃣ <b>Key Partnerships</b> - Đối tác chính
9️⃣ <b>Cost Structure</b> - Cơ cấu chi phí

<b>Lợi ích:</b>
✅ Nhìn tổng quan doanh nghiệp
✅ Dễ trình bày với investor
✅ Phát hiện điểm yếu

💡 Học trong khóa <b>Khởi nghiệp 101</b> - 300k

👉 <a href="courses.html">Đăng ký ngay</a>`
        },

        // GIẢNG VIÊN KHỞI NGHIỆP
        startupTeacher: {
            patterns: ['giảng viên khởi nghiệp', 'ai dạy startup', 'lê thị c'],
            response: `👩‍🏫 <b>GIẢNG VIÊN KHÓA KHỞI NGHIỆP</b>

<b>Giảng viên:</b> Lê Thị C

📌 <b>Thông tin:</b>
• Chuyên gia về Startup & Business
• Mentor cho nhiều startup thành công
• Kinh nghiệm thực chiến kinh doanh
• Kết nối với mạng lưới investor

📚 <b>Phong cách giảng dạy:</b>
• Chia sẻ case study thực tế
• Hướng dẫn từng bước
• Giải đáp mọi thắc mắc
• Kết nối cộng đồng khởi nghiệp

💰 <b>Giá khóa học:</b> 300,000 VNĐ
📍 <b>Đây là khóa có giá rẻ nhất!</b>

👉 <a href="courses.html">Đầu tư cho tương lai!</a>`
        },

        // KHÓA HỌC UX/UI
        uxuiCourse: {
            patterns: ['ux', 'ui', 'ux/ui', 'thiết kế giao diện', 'design', 'figma', 'ui design', 'ux design', 'trải nghiệm người dùng'],
            response: `🎨 <b>KHÓA HỌC THIẾT KẾ UX/UI</b>

<b>Thông tin khóa học:</b>
📚 <b>Tên:</b> Thiết kế UX/UI
👨‍🏫 <b>Giảng viên:</b> Phạm Văn D
💰 <b>Giá:</b> 700,000 VNĐ
📂 <b>Danh mục:</b> Thiết kế

<b>Nội dung học:</b>
• Bài 1.1: UX là gì? - Khái niệm cơ bản về UX
• Bài 1.2: Nguyên lý UI Design - Thiết kế giao diện cơ bản
• User Research & Personas
• Wireframe & Prototype
• Thiết kế với Figma
• Design System

<b>Yêu cầu đầu vào:</b>
• Không cần kinh nghiệm trước
• Có tư duy thẩm mỹ

<b>Sau khi học xong:</b>
• Thiết kế giao diện chuyên nghiệp
• Sử dụng thành thạo Figma
• Làm UX/UI Designer

👉 <a href="courses.html">Xem chi tiết khóa học</a>`
        },

        // WIREFRAME
        wireframe: {
            patterns: ['wireframe', 'wireframe là gì', 'khung sườn'],
            response: `📐 <b>WIREFRAME LÀ GÌ?</b>

Wireframe là bản phác thảo khung sườn của giao diện.

<b>Mục đích:</b>
• Xác định bố cục (layout)
• Sắp xếp nội dung
• Tập trung vào UX

<b>Loại Wireframe:</b>
• <b>Low-fidelity:</b> Phác thảo tay
• <b>Mid-fidelity:</b> Chi tiết hơn
• <b>High-fidelity:</b> Gần thiết kế cuối

<b>Công cụ:</b> Figma (học trong khóa)

💡 Học trong khóa <b>Thiết kế UX/UI</b> - 700k
👉 <a href="courses.html">Đăng ký ngay</a>`
        },

        // PROTOTYPE
        prototype: {
            patterns: ['prototype', 'prototype là gì', 'mẫu thử'],
            response: `🔗 <b>PROTOTYPE LÀ GÌ?</b>

Prototype là mô hình thử nghiệm có thể tương tác.

<b>Mục đích:</b>
• Test trải nghiệm người dùng
• Trình bày ý tưởng
• Phát hiện vấn đề trước khi code

<b>Tạo Prototype với Figma:</b>
1️⃣ Thiết kế các màn hình
2️⃣ Vào tab Prototype
3️⃣ Kết nối các màn hình
4️⃣ Preview và test

💡 Học trong khóa <b>Thiết kế UX/UI</b> - 700k
👉 <a href="courses.html">Đăng ký ngay</a>`
        },

        // GIẢNG VIÊN UX/UI
        uxuiTeacher: {
            patterns: ['giảng viên thiết kế', 'ai dạy ux', 'ai dạy ui', 'phạm văn d'],
            response: `👨‍🏫 <b>GIẢNG VIÊN KHÓA UX/UI</b>

<b>Giảng viên:</b> Phạm Văn D

📌 <b>Thông tin:</b>
• Chuyên gia UI/UX Design
• Portfolio ấn tượng
• Nhiều năm kinh nghiệm

📚 <b>Khóa học bao gồm:</b>
• Video bài giảng HD
• File Figma mẫu
• Bài tập thực hành

💰 <b>Giá:</b> 700,000 VNĐ
👉 <a href="courses.html">Đăng ký học ngay!</a>`
        },

        // VIỆC LÀM DESIGNER
        designerCareer: {
            patterns: ['việc làm designer', 'lương designer', 'học thiết kế làm gì'],
            response: `💼 <b>SAU KHI HỌC UX/UI</b>

<b>Công việc:</b>
• UI/UX Designer
• Product Designer
• Freelance Designer

<b>Mức lương:</b>
• Junior: 10-18 triệu/tháng
• Middle: 18-30 triệu/tháng
• Senior: 30-50 triệu/tháng

💡 Không cần biết code!
👉 <a href="courses.html">Học UX/UI - 700k</a>`
        },

        // TỔNG CHI PHÍ
        totalCost: {
            patterns: ['tổng chi phí', 'học hết bao nhiêu', 'mua hết khóa'],
            response: `💰 <b>TỔNG CHI PHÍ KHÓA HỌC</b>

<b>Bảng giá:</b>
⚛️ ReactJS: <b>MIỄN PHÍ</b>
🟢 Node.js: <b>500,000 VNĐ</b>
🚀 Khởi nghiệp: <b>300,000 VNĐ</b>
🎨 UX/UI: <b>700,000 VNĐ</b>

📊 <b>Tổng:</b> 1,500,000 VNĐ

<b>Gợi ý:</b>
• Fullstack: React + Node = 500k
• Designer: UX/UI = 700k
• Startup: 300k

✅ Truy cập vĩnh viễn!
👉 <a href="courses.html">Xem tất cả</a>`
        },

        // DANH MỤC: LẬP TRÌNH WEB
        webDevelopment: {
            patterns: ['lập trình web', 'web developer', 'frontend', 'front-end', 'front end', 'làm web', 'học lập trình web', 'phát triển web'],
            response: `🌐 <b>KHÓA HỌC LẬP TRÌNH WEB</b>

<b>Các khóa học trong danh mục này:</b>

⚛️ <b>1. ReactJS Cơ Bản</b> - MIỄN PHÍ
• Học React từ đầu
• Virtual DOM, Components, Hooks
• Xây dựng ứng dụng SPA

🟢 <b>2. Node.js & Express</b> - 500,000 VNĐ
• Backend với Node.js
• RESTful API
• Database kết nối

<b>Lộ trình học đề xuất:</b>
1️⃣ HTML/CSS cơ bản
2️⃣ JavaScript
3️⃣ ReactJS (Frontend)
4️⃣ Node.js (Backend)
5️⃣ Dự án thực tế

<b>Cơ hội nghề nghiệp:</b>
• Frontend Developer: 15-30 triệu/tháng
• Backend Developer: 18-35 triệu/tháng
• Fullstack Developer: 25-50 triệu/tháng

👉 <a href="courses.html">Xem tất cả khóa học Web</a>`
        },

        // DANH MỤC: THIẾT KẾ
        designCategory: {
            patterns: ['học thiết kế', 'khóa thiết kế', 'đồ họa', 'graphic design', 'photoshop', 'illustrator'],
            response: `🎨 <b>KHÓA HỌC THIẾT KẾ</b>

<b>Các khóa học trong danh mục này:</b>

🖌️ <b>Thiết kế UX/UI</b> - 700,000 VNĐ
• User Experience Design
• User Interface Design
• Figma từ cơ bản đến nâng cao

<b>Kỹ năng sẽ học:</b>
• Nguyên lý thiết kế
• Typography & Color Theory
• Wireframing & Prototyping
• Design Systems
• Công cụ: Figma, Adobe XD

<b>Lộ trình học đề xuất:</b>
1️⃣ Nguyên lý thiết kế cơ bản
2️⃣ UX Research
3️⃣ UI Design
4️⃣ Figma thực hành
5️⃣ Portfolio

<b>Cơ hội nghề nghiệp:</b>
• UI Designer: 12-25 triệu/tháng
• UX Designer: 15-35 triệu/tháng
• Product Designer: 20-45 triệu/tháng

👉 <a href="courses.html">Xem khóa học Thiết kế</a>`
        },

        // DANH MỤC: PHÁT TRIỂN CÁ NHÂN
        personalDev: {
            patterns: ['kỹ năng mềm', 'phát triển cá nhân', 'soft skill', 'giao tiếp', 'thuyết trình', 'quản lý thời gian', 'self development'],
            response: `💪 <b>KHÓA HỌC PHÁT TRIỂN CÁ NHÂN</b>

<b>Các kỹ năng được đào tạo:</b>

🗣️ <b>Kỹ năng giao tiếp</b>
• Giao tiếp hiệu quả
• Thuyết trình tự tin
• Đàm phán thương lượng

⏰ <b>Quản lý thời gian</b>
• Ưu tiên công việc
• Làm việc hiệu quả
• Work-life balance

🧠 <b>Tư duy & Sáng tạo</b>
• Critical thinking
• Problem solving
• Creative thinking

<b>Lợi ích:</b>
• Tự tin hơn trong công việc
• Thăng tiến nhanh hơn
• Cân bằng cuộc sống

👉 <a href="courses.html">Xem các khóa học</a>`
        },

        // HỌC JAVASCRIPT
        javascriptCourse: {
            patterns: ['javascript', 'js', 'học javascript', 'học js', 'java script'],
            response: `💛 <b>HỌC JAVASCRIPT</b>

<b>JavaScript là gì?</b>
JavaScript là ngôn ngữ lập trình phổ biến nhất cho web development.

<b>Tại sao nên học JavaScript?</b>
✅ Chạy được trên cả Frontend & Backend
✅ Nhiều framework mạnh mẽ (React, Vue, Node.js)
✅ Cộng đồng lớn, tài liệu phong phú
✅ Cơ hội việc làm cao

<b>Các khóa học liên quan trên Learnify:</b>
• ⚛️ <b>ReactJS Cơ Bản</b> - MIỄN PHÍ (Frontend)
• 🟢 <b>Node.js & Express</b> - 500,000 VNĐ (Backend)

<b>Lộ trình học JavaScript:</b>
1️⃣ JavaScript cơ bản (biến, hàm, vòng lặp)
2️⃣ DOM manipulation
3️⃣ ES6+ Features
4️⃣ Async/Await, Promises
5️⃣ Framework (React/Vue)

👉 <a href="courses.html">Bắt đầu học ngay</a>`
        },

        // HỌC HTML CSS
        htmlCssCourse: {
            patterns: ['html', 'css', 'html css', 'học html', 'học css', 'làm website'],
            response: `🌍 <b>HỌC HTML & CSS</b>

<b>HTML là gì?</b>
HTML (HyperText Markup Language) - Ngôn ngữ đánh dấu để tạo cấu trúc trang web.

<b>CSS là gì?</b>
CSS (Cascading Style Sheets) - Ngôn ngữ tạo kiểu để thiết kế giao diện.

<b>Tại sao cần học HTML/CSS?</b>
✅ Nền tảng của mọi website
✅ Dễ học, dễ thực hành
✅ Bắt buộc cho Web Developer

<b>Nội dung cần học:</b>

📝 <b>HTML:</b>
• Cấu trúc trang web
• Các thẻ cơ bản (div, p, h1, a, img...)
• Form và Input
• Semantic HTML

🎨 <b>CSS:</b>
• Selector, Properties
• Box Model, Flexbox, Grid
• Responsive Design
• Animation

<b>Bước tiếp theo sau HTML/CSS:</b>
→ Học JavaScript → ReactJS

👉 <a href="courses.html">Xem khóa học lập trình web</a>`
        },

        // HỌC PYTHON
        pythonCourse: {
            patterns: ['python', 'học python', 'lập trình python', 'machine learning', 'ai', 'data science'],
            response: `🐍 <b>VỀ PYTHON & DATA SCIENCE</b>

<b>Python là gì?</b>
Python là ngôn ngữ lập trình đa năng, phổ biến cho AI/ML và Data Science.

<b>Ứng dụng của Python:</b>
• 🤖 Machine Learning / AI
• 📊 Data Science / Phân tích dữ liệu
• 🌐 Web Development (Django, Flask)
• 🔧 Automation / Scripting

<b>Hiện tại trên Learnify:</b>
Chúng tôi đang phát triển các khóa học Python. Hãy đăng ký nhận thông báo!

<b>Khóa học liên quan có sẵn:</b>
• <b>Node.js & Express</b> - Backend Development

<b>Lộ trình học Python đề xuất:</b>
1️⃣ Python cơ bản
2️⃣ Libraries (NumPy, Pandas)
3️⃣ Data Visualization
4️⃣ Machine Learning

📧 Đăng ký nhận tin để biết khi có khóa mới!`
        },

        // MOBILE APP DEVELOPMENT
        mobileDevCourse: {
            patterns: ['flutter', 'react native', 'mobile development', 'làm app', 'ứng dụng di động', 'android development', 'ios development'],
            response: `📱 <b>PHÁT TRIỂN ỨNG DỤNG MOBILE</b>

<b>Các công nghệ phổ biến:</b>

📘 <b>React Native:</b>
• Dùng JavaScript/React
• Cross-platform (iOS + Android)
• Phù hợp nếu đã biết React

💙 <b>Flutter:</b>
• Dùng ngôn ngữ Dart
• UI đẹp, performance tốt
• Hot reload nhanh

<b>Học gì trước khi làm Mobile:</b>
1️⃣ JavaScript (cho React Native)
2️⃣ Dart (cho Flutter)
3️⃣ Hiểu về UI/UX

<b>Khóa học liên quan trên Learnify:</b>
• ⚛️ <b>ReactJS Cơ Bản</b> - Nền tảng cho React Native
• 🎨 <b>Thiết kế UX/UI</b> - Thiết kế app đẹp

<b>Cơ hội nghề nghiệp:</b>
• Mobile Developer: 15-40 triệu/tháng
• iOS Developer: 20-50 triệu/tháng
• Android Developer: 18-45 triệu/tháng

👉 <a href="courses.html">Xem các khóa học</a>`
        },

        // CÂU HỎI VỀ GIÁ KHÓA HỌC
        coursePrices: {
            patterns: ['giá khóa học', 'học phí', 'bảng giá', 'chi phí học', 'mức giá'],
            response: `💰 <b>BẢNG GIÁ KHÓA HỌC LEARNIFY</b>

<b>Khóa học hiện có:</b>

🆓 <b>MIỄN PHÍ:</b>
• ReactJS Cơ Bản - 0 VNĐ

💳 <b>CÓ PHÍ:</b>
• Khởi nghiệp 101 - 300,000 VNĐ
• Node.js & Express - 500,000 VNĐ
• Thiết kế UX/UI - 700,000 VNĐ

<b>So với thị trường:</b>
Giá Learnify rẻ hơn 50-70% so với các nền tảng khác!

<b>Ưu đãi:</b>
• Khóa học miễn phí cho người mới
• Giảm giá theo mùa
• Mã giảm giá cho học viên cũ

<b>Phương thức thanh toán:</b>
• Chuyển khoản ngân hàng
• Truy cập vĩnh viễn sau khi mua

👉 <a href="courses.html">Xem tất cả khóa học</a>`
        },

        // KHÓA HỌC NÀO PHÙ HỢP
        courseRecommend: {
            patterns: ['nên học gì', 'khóa nào phù hợp', 'bắt đầu từ đâu', 'mới bắt đầu', 'tư vấn khóa học', 'chọn khóa nào'],
            response: `🎯 <b>TƯ VẤN CHỌN KHÓA HỌC</b>

<b>Bạn muốn làm nghề gì?</b>

🖥️ <b>Frontend Developer (Làm giao diện web):</b>
→ Học: ReactJS Cơ Bản (MIỄN PHÍ)
→ Yêu cầu: Biết HTML/CSS/JS cơ bản

🔧 <b>Backend Developer (Xử lý logic, database):</b>
→ Học: Node.js & Express (500k)
→ Yêu cầu: Biết JavaScript

🎨 <b>UI/UX Designer (Thiết kế giao diện):</b>
→ Học: Thiết kế UX/UI (700k)
→ Không cần kinh nghiệm trước

🚀 <b>Khởi nghiệp / Kinh doanh:</b>
→ Học: Khởi nghiệp 101 (300k)
→ Phù hợp mọi đối tượng

<b>❓ Không biết nên học gì?</b>
→ Bắt đầu với <b>ReactJS Cơ Bản</b> (MIỄN PHÍ) để thử!

<b>📊 Theo xu hướng 2026:</b>
1. Lập trình Web (React, Node.js)
2. UX/UI Design
3. Data Science / AI

👉 <a href="courses.html">Xem tất cả khóa học</a>`
        },

        // THÔNG TIN BÀI HỌC
        lessonInfo: {
            patterns: ['bài học', 'nội dung bài', 'số bài', 'có bao nhiêu bài', 'lesson', 'video bài giảng'],
            response: `📖 <b>THÔNG TIN BÀI HỌC</b>

<b>Các khóa học và số bài:</b>

⚛️ <b>ReactJS Cơ Bản:</b>
• Bài 1.1: Giới thiệu ReactJS
• Bài 1.2: JSX là gì?
• + Nhiều bài học khác...

🟢 <b>Node.js & Express:</b>
• Bài 1.1: Làm quen với Node.js
• Bài 1.2: Express Cơ bản
• + Nhiều bài học khác...

🚀 <b>Khởi nghiệp 101:</b>
• Bài 1.1: Tư duy khởi nghiệp
• + Các bài về business model, marketing...

🎨 <b>Thiết kế UX/UI:</b>
• Bài 1.1: UX là gì?
• Bài 1.2: Nguyên lý UI Design
• + Bài về Figma, Wireframe...

<b>Mỗi bài học bao gồm:</b>
📹 Video bài giảng
📝 Tài liệu đính kèm (nếu có)
✅ Bài kiểm tra (Quiz)

👉 <a href="courses.html">Xem chi tiết nội dung</a>`
        },

        // SO SÁNH KHÓA HỌC CỤ THỂ
        compareProgramming: {
            patterns: ['react hay node', 'frontend hay backend', 'nên học react hay vue', 'so sánh react'],
            response: `⚖️ <b>SO SÁNH: REACT vs NODE.JS</b>

<b>⚛️ ReactJS (Frontend):</b>
• Làm giao diện người dùng
• Những gì người dùng nhìn thấy
• Phù hợp: Thích thiết kế, tương tác

<b>🟢 Node.js (Backend):</b>
• Xử lý logic, database
• API, server
• Phù hợp: Thích logic, dữ liệu

<b>Nên học gì trước?</b>
→ <b>Khuyến nghị:</b> React trước → Node.js sau
→ Lý do: Dễ thấy kết quả, tạo động lực

<b>Lương so sánh:</b>
• Frontend (React): 15-30 triệu
• Backend (Node): 18-35 triệu
• Fullstack (Cả 2): 25-50 triệu

<b>Trên Learnify:</b>
• ReactJS Cơ Bản - MIỄN PHÍ ⭐
• Node.js & Express - 500,000 VNĐ

💡 <b>Mẹo:</b> Học React miễn phí trước, sau đó quyết định học thêm Node.js!`
        },

        // XEM TRƯỚC KHÓA HỌC
        previewCourse: {
            patterns: ['xem trước', 'học thử', 'preview', 'trial', 'dùng thử', 'xem demo'],
            response: `👁️ <b>XEM TRƯỚC KHÓA HỌC</b>

<b>Cách xem trước nội dung:</b>
1. Vào <a href="courses.html">Khóa học</a>
2. Chọn khóa học muốn xem
3. Xem phần "Nội dung khóa học"
4. Một số bài có nhãn "Preview" - xem miễn phí

<b>Khóa học MIỄN PHÍ:</b>
⚛️ <b>ReactJS Cơ Bản</b> - Học toàn bộ không mất tiền!

<b>Thông tin bạn xem được trước khi mua:</b>
✅ Mô tả khóa học chi tiết
✅ Danh sách bài học
✅ Thời lượng từng bài
✅ Thông tin giảng viên
✅ Đánh giá từ học viên
✅ Một số bài Preview

<b>Chính sách hoàn tiền:</b>
Nếu không hài lòng, hoàn tiền trong 7 ngày!

👉 <a href="courses.html">Xem khóa học ngay</a>`
        },

        // ===== CÁC KHÓA HỌC CHƯA CÓ NHƯNG HAY ĐƯỢC HỎI =====

        // JAVA
        javaCourse: {
            patterns: ['java', 'học java', 'khóa học java', 'lập trình java', 'spring boot', 'spring'],
            response: `☕ <b>VỀ KHÓA HỌC JAVA</b>

<b>Hiện tại trên Learnify:</b>
Chúng tôi chưa có khóa học Java, nhưng đang phát triển!

<b>Java là gì?</b>
• Ngôn ngữ lập trình phổ biến
• Dùng cho: Android, Web Backend, Enterprise
• Học: Java Core → Spring Boot

<b>Khóa học thay thế có sẵn:</b>
🟢 <b>Node.js & Express</b> - Backend Development
→ Cùng mục đích: Xây dựng API, Backend
→ Giá: 500,000 VNĐ

⚛️ <b>ReactJS Cơ Bản</b> - Frontend
→ MIỄN PHÍ

<b>Tại sao chọn Node.js thay Java?</b>
• Học nhanh hơn nếu biết JavaScript
• Phổ biến cho startup và dự án mới
• Cùng làm được Backend, API

📧 Đăng ký nhận tin khi có khóa Java!
👉 <a href="courses.html">Xem các khóa học hiện có</a>`
        },

        // C/C++
        cppCourse: {
            patterns: ['c++', 'c#', 'học c', 'lập trình c', 'c sharp', 'csharp', '.net', 'dotnet'],
            response: `💻 <b>VỀ KHÓA HỌC C/C++/C#</b>

<b>Hiện tại trên Learnify:</b>
Chúng tôi chưa có khóa học C/C++/C#.

<b>Các ngôn ngữ này dùng để làm gì?</b>
• <b>C/C++:</b> Game, Embedded, System Programming
• <b>C#:</b> Game (Unity), Windows Apps, .NET

<b>Khóa học thay thế có sẵn:</b>

Nếu bạn muốn làm <b>Web Developer</b>:
⚛️ <b>ReactJS Cơ Bản</b> - MIỄN PHÍ
🟢 <b>Node.js & Express</b> - 500k

Nếu bạn muốn làm <b>UI/UX Designer</b>:
🎨 <b>Thiết kế UX/UI</b> - 700k

📧 Đăng ký nhận tin khi có khóa mới!
👉 <a href="courses.html">Xem các khóa học hiện có</a>`
        },

        // PHP
        phpCourse: {
            patterns: ['php', 'học php', 'laravel', 'wordpress', 'lập trình php'],
            response: `🐘 <b>VỀ KHÓA HỌC PHP</b>

<b>Hiện tại trên Learnify:</b>
Chưa có khóa học PHP, nhưng đang phát triển!

<b>PHP dùng để làm gì?</b>
• Backend cho website
• WordPress development
• Framework: Laravel, CodeIgniter

<b>Khóa học thay thế có sẵn:</b>
🟢 <b>Node.js & Express</b> - Backend Development
→ Cùng mục đích: Xây dựng Backend, API
→ Hiện đại và phổ biến
→ Giá: 500,000 VNĐ

<b>So sánh PHP vs Node.js:</b>
• PHP: Truyền thống, WordPress
• Node.js: Hiện đại, Real-time, JSON API

📧 Đăng ký nhận tin khi có khóa PHP!
👉 <a href="courses.html">Xem các khóa học hiện có</a>`
        },

        // SQL / DATABASE
        sqlCourse: {
            patterns: ['sql', 'mysql', 'database', 'cơ sở dữ liệu', 'mongodb', 'postgresql', 'học sql'],
            response: `🗄️ <b>VỀ KHÓA HỌC SQL & DATABASE</b>

<b>Hiện tại trên Learnify:</b>
Chưa có khóa học riêng về SQL/Database.

<b>Tuy nhiên, bạn sẽ học Database trong:</b>
🟢 <b>Node.js & Express</b> - 500,000 VNĐ
• Kết nối MySQL
• Thiết kế Database
• CRUD Operations
• Query cơ bản

<b>SQL dùng để làm gì?</b>
• Lưu trữ và truy vấn dữ liệu
• Bắt buộc cho Backend Developer
• MySQL, PostgreSQL, MongoDB

<b>Lộ trình học:</b>
1️⃣ Học Backend (Node.js)
2️⃣ Học SQL song song
3️⃣ Thực hành với dự án

👉 <a href="courses.html">Xem khóa Node.js & Express</a>`
        },

        // MARKETING DIGITAL
        marketingCourse: {
            patterns: ['marketing', 'digital marketing', 'seo', 'quảng cáo', 'facebook ads', 'google ads', 'content marketing'],
            response: `📈 <b>VỀ KHÓA HỌC MARKETING</b>

<b>Hiện tại trên Learnify:</b>
Chưa có khóa Digital Marketing chuyên sâu.

<b>Tuy nhiên, bạn có thể học:</b>
🚀 <b>Khởi nghiệp 101</b> - 300,000 VNĐ
• Marketing căn bản cho startup
• Xây dựng thương hiệu
• Chiến lược kinh doanh

<b>Digital Marketing bao gồm:</b>
• SEO (Tối ưu công cụ tìm kiếm)
• Facebook/Google Ads
• Content Marketing
• Email Marketing
• Social Media

<b>Khóa liên quan:</b>
🎨 <b>Thiết kế UX/UI</b> - 700k
→ Giúp thiết kế landing page đẹp

📧 Đăng ký nhận tin khi có khóa Marketing!
👉 <a href="courses.html">Xem các khóa học hiện có</a>`
        },

        // TIẾNG ANH / NGOẠI NGỮ
        englishCourse: {
            patterns: ['tiếng anh', 'english', 'ielts', 'toeic', 'ngoại ngữ', 'học tiếng anh', 'giao tiếp tiếng anh'],
            response: `🌍 <b>VỀ KHÓA HỌC TIẾNG ANH</b>

<b>Hiện tại trên Learnify:</b>
Chúng tôi tập trung vào khóa học công nghệ và kỹ năng.

<b>Chưa có khóa học tiếng Anh.</b>

<b>Tuy nhiên, nếu bạn muốn:</b>

📚 <b>Học lập trình bằng tiếng Việt:</b>
• Tất cả khóa học đều bằng tiếng Việt
• Dễ hiểu cho người Việt Nam

💼 <b>Nâng cao tiếng Anh chuyên ngành IT:</b>
→ Học lập trình sẽ giúp bạn đọc tài liệu tiếng Anh tốt hơn!

<b>Khóa học gợi ý:</b>
⚛️ <b>ReactJS Cơ Bản</b> - MIỄN PHÍ

📧 Liên hệ nếu cần hỗ trợ thêm!
👉 <a href="courses.html">Xem các khóa học</a>`
        },

        // EXCEL / OFFICE
        excelCourse: {
            patterns: ['excel', 'word', 'powerpoint', 'office', 'tin học văn phòng', 'microsoft office'],
            response: `📊 <b>VỀ KHÓA HỌC TIN HỌC VĂN PHÒNG</b>

<b>Hiện tại trên Learnify:</b>
Chưa có khóa học Excel/Office.

<b>Chúng tôi tập trung vào:</b>
• Lập trình Web
• Thiết kế UX/UI
• Kinh doanh & Khởi nghiệp

<b>Nếu bạn làm văn phòng, có thể quan tâm:</b>
🚀 <b>Khởi nghiệp 101</b> - 300k
→ Kỹ năng kinh doanh, quản lý

💪 <b>Phát triển cá nhân</b>
→ Kỹ năng mềm, quản lý thời gian

📧 Đăng ký nhận tin khi có khóa mới!
👉 <a href="courses.html">Xem các khóa học hiện có</a>`
        },

        // VUE.JS / ANGULAR
        vueCourse: {
            patterns: ['vue', 'vuejs', 'vue.js', 'angular', 'angularjs', 'học vue'],
            response: `💚 <b>VỀ VUE.JS & ANGULAR</b>

<b>Hiện tại trên Learnify:</b>
Chưa có khóa học Vue.js hoặc Angular.

<b>Nhưng chúng tôi có:</b>
⚛️ <b>ReactJS Cơ Bản</b> - MIỄN PHÍ

<b>So sánh:</b>
• <b>React:</b> Phổ biến nhất, nhiều việc làm
• <b>Vue:</b> Dễ học, cú pháp gọn
• <b>Angular:</b> Enterprise, phức tạp hơn

<b>Tại sao nên học React trước?</b>
✅ Thị phần lớn nhất
✅ Nhu cầu tuyển dụng cao
✅ Dễ chuyển sang Vue/Angular sau
✅ MIỄN PHÍ trên Learnify!

<b>Sau khi học React:</b>
→ Bạn sẽ dễ dàng tự học Vue/Angular

👉 <a href="courses.html">Học ReactJS miễn phí</a>`
        },

        // GAME DEVELOPMENT
        gameCourse: {
            patterns: ['game', 'làm game', 'unity', 'unreal', 'game development', 'phát triển game', 'lập trình game'],
            response: `🎮 <b>VỀ KHÓA HỌC LÀM GAME</b>

<b>Hiện tại trên Learnify:</b>
Chưa có khóa học Game Development.

<b>Làm game cần học gì?</b>
• <b>Unity:</b> Dùng C#, phổ biến nhất
• <b>Unreal:</b> Dùng C++, AAA games
• <b>Godot:</b> Miễn phí, nhẹ

<b>Khóa học liên quan có sẵn:</b>

🎨 <b>Thiết kế UX/UI</b> - 700k
→ Thiết kế giao diện game
→ Hiểu về User Experience

⚛️ <b>ReactJS Cơ Bản</b> - MIỄN PHÍ
→ Nền tảng JavaScript
→ Có thể làm web game đơn giản

📧 Đăng ký nhận tin khi có khóa Game!
👉 <a href="courses.html">Xem các khóa học hiện có</a>`
        },

        // DEVOPS / CLOUD
        devopsCourse: {
            patterns: ['devops', 'docker', 'kubernetes', 'aws', 'cloud', 'azure', 'ci/cd', 'deploy'],
            response: `☁️ <b>VỀ DEVOPS & CLOUD</b>

<b>Hiện tại trên Learnify:</b>
Chưa có khóa học DevOps chuyên sâu.

<b>Trong khóa Node.js có phần:</b>
🟢 <b>Node.js & Express</b> - 500k
• Deploy ứng dụng
• Quản lý server cơ bản

<b>DevOps bao gồm:</b>
• Docker, Kubernetes
• CI/CD (Jenkins, GitHub Actions)
• Cloud (AWS, Azure, GCP)
• Monitoring

<b>Lộ trình học DevOps:</b>
1️⃣ Học Backend (Node.js) ← Có trên Learnify
2️⃣ Linux cơ bản
3️⃣ Docker
4️⃣ Cloud services

📧 Đăng ký nhận tin khi có khóa DevOps!
👉 <a href="courses.html">Xem khóa Node.js</a>`
        },

        // DATA ANALYST
        dataAnalyst: {
            patterns: ['data analyst', 'phân tích dữ liệu', 'data', 'power bi', 'tableau', 'business analyst'],
            response: `📊 <b>VỀ DATA ANALYST</b>

<b>Hiện tại trên Learnify:</b>
Chưa có khóa học Data Analyst.

<b>Data Analyst cần học:</b>
• Excel nâng cao
• SQL (truy vấn dữ liệu)
• Python (Pandas, NumPy)
• Visualization (Power BI, Tableau)

<b>Khóa học liên quan có sẵn:</b>
🟢 <b>Node.js & Express</b> - 500k
→ Có phần về Database, SQL

🚀 <b>Khởi nghiệp 101</b> - 300k
→ Hiểu về Business, phân tích thị trường

<b>Nếu muốn làm Data:</b>
1️⃣ Học SQL cơ bản
2️⃣ Python + Pandas
3️⃣ Data Visualization

📧 Đăng ký nhận tin khi có khóa Data!
👉 <a href="courses.html">Xem các khóa học</a>`
        },

        // KHÓA HỌC CHUNG (catch-all cho "khóa học" + từ khóa không biết)
        courseGeneral: {
            patterns: ['khóa học'],
            response: `📚 <b>CÁC KHÓA HỌC TRÊN LEARNIFY</b>

<b>Khóa học hiện có:</b>

🆓 <b>MIỄN PHÍ:</b>
⚛️ <b>ReactJS Cơ Bản</b>
• Lập trình Frontend
• Giảng viên: Nguyễn Văn A

💰 <b>CÓ PHÍ:</b>
🟢 <b>Node.js & Express</b> - 500k
• Lập trình Backend, API

🚀 <b>Khởi nghiệp 101</b> - 300k
• Kinh doanh, Startup

🎨 <b>Thiết kế UX/UI</b> - 700k
• UI/UX Design, Figma

<b>Bạn muốn tìm khóa học gì?</b>
Hãy hỏi cụ thể hơn, ví dụ:
• "Khóa học lập trình web"
• "Học thiết kế"
• "Bắt đầu từ đâu?"

👉 <a href="courses.html">Xem tất cả khóa học</a>`
        }
    };

    // Hàm tìm câu trả lời phù hợp
    function findBestResponse(userText) {
        const msg = userText.toLowerCase().trim();

        for (const key in CHATBOT_RESPONSES) {
            const item = CHATBOT_RESPONSES[key];
            if (item.patterns) {
                for (const pattern of item.patterns) {
                    if (msg.includes(pattern.toLowerCase())) {
                        return item.response;
                    }
                }
            }
        }

        // Response mặc định
        return `Xin lỗi, mình chưa hiểu câu hỏi của bạn. 🤔

Bạn có thể hỏi về:
📚 <b>Khóa học</b> - "Cách đăng ký khóa học?"
💳 <b>Thanh toán</b> - "Thanh toán như thế nào?"
👤 <b>Tài khoản</b> - "Cách đăng ký tài khoản?"
🔑 <b>Mật khẩu</b> - "Quên mật khẩu?"
📖 <b>Học tập</b> - "Xem tiến độ học?"

Hoặc chọn chủ đề gợi ý bên dưới! 👇`;
    }

    function getRuleBasedResponse(userText) {
        const reply = findBestResponse(userText);

        setTimeout(() => {
            pushMessage('bot', reply);
            showSuggestions();
        }, 500);
    }

    // ===== API Functions =====
    async function createSession() {
        try {
            const userId = localStorage.getItem('user_id') || 'guest_' + Date.now();
            const res = await fetch(`${CONFIG.API_BASE}/sessions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: userId,
                    source: 'web'
                })
            });

            if (!res.ok) throw new Error('Failed to create session');

            const data = await res.json();
            localStorage.setItem(getSessionKey(), data.id);
            return data.id;
        } catch (err) {
            console.error('Session error:', err);
            // Create fallback session ID
            const fallbackId = 'local_' + Date.now();
            localStorage.setItem(getSessionKey(), fallbackId);
            return fallbackId;
        }
    }

    function getSessionId() {
        return localStorage.getItem(getSessionKey());
    }

    // ===== User-Specific Storage =====

    // Lấy user_id hiện tại (hoặc 'guest' nếu chưa đăng nhập)
    function getCurrentUserId() {
        return localStorage.getItem('user_id') || 'guest';
    }

    // Tạo key riêng cho từng user
    function getHistoryKey() {
        return `${CONFIG.LS_HISTORY_KEY}_${getCurrentUserId()}`;
    }

    function getSessionKey() {
        return `${CONFIG.LS_SESSION_KEY}_${getCurrentUserId()}`;
    }

    function getLastUserKey() {
        return 'learnify_chat_last_user';
    }

    // Kiểm tra nếu user thay đổi thì reset session
    function checkUserChange() {
        const currentUser = getCurrentUserId();
        const lastUser = localStorage.getItem(getLastUserKey());

        if (lastUser && lastUser !== currentUser) {
            // User đã thay đổi, không cần xóa history cũ (giữ lại cho user cũ)
            // Chỉ cần cập nhật last user
            console.log(`🔄 User changed from ${lastUser} to ${currentUser}`);
        }

        localStorage.setItem(getLastUserKey(), currentUser);
    }

    // Restart hội thoại - tạo session mới
    function restartConversation() {
        // Xóa history và session của user hiện tại
        localStorage.removeItem(getHistoryKey());
        localStorage.removeItem(getSessionKey());

        // Xóa UI
        $('#cbBody').innerHTML = '';

        // Hiển thị lời chào mới
        greet();

        console.log('🔄 Conversation restarted for user:', getCurrentUserId());
    }

    function loadHistory() {
        try {
            return JSON.parse(localStorage.getItem(getHistoryKey()) || '[]');
        } catch {
            return [];
        }
    }

    function saveMessage(role, text) {
        const history = loadHistory();
        history.push({ role, text, at: Date.now() });
        // Keep only last 50 messages
        if (history.length > 50) history.shift();
        localStorage.setItem(getHistoryKey(), JSON.stringify(history));
    }

    function clearHistory() {
        localStorage.removeItem(getHistoryKey());
        localStorage.removeItem(getSessionKey());
    }

    // ===== Auto-init on DOM ready =====
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
