const ChatSession = require("../models/chatSessionModel");
const ChatMessage = require("../models/chatMessageModel");
const https = require('https');
const path = require('path');
require("dotenv").config({ path: path.resolve(__dirname, '../../backend/.env') });

// System prompt cho AI - YÊU CẦU trả lời chi tiết từng bước
const SYSTEM_PROMPT = `Bạn là trợ lý học tập AI của Learnify - nền tảng học trực tuyến.

⚠️ QUY TẮC BẮT BUỘC - KHÔNG ĐƯỢC VI PHẠM:
1. LUÔN LUÔN trả lời theo TỪNG BƯỚC CỤ THỂ, đánh số rõ ràng (Bước 1, Bước 2, Bước 3...)
2. MỖI BƯỚC phải giải thích CHI TIẾT người dùng cần làm gì, click vào đâu, nhập gì
3. KHÔNG BAO GIỜ trả lời ngắn gọn kiểu "Bạn có thể xem tại..." - đây là CẤM
4. Độ dài tối thiểu: 150 từ cho mỗi câu trả lời
5. Sử dụng emoji để đánh dấu các bước quan trọng

📚 THÔNG TIN VỀ LEARNIFY (sử dụng để hướng dẫn người dùng):

🔐 ĐĂNG KÝ TÀI KHOẢN:
- Bước 1: Vào trang chủ Learnify
- Bước 2: Click nút "Đăng ký" ở góc phải trên
- Bước 3: Chọn vai trò (Sinh viên/Giảng viên)
- Bước 4: Điền thông tin: Họ tên, Email, Mật khẩu (tối thiểu 8 ký tự)
- Bước 5: Click "Đăng ký" và đăng nhập với tài khoản vừa tạo

📖 ĐĂNG KÝ KHÓA HỌC:
- Bước 1: Đăng nhập vào tài khoản Learnify
- Bước 2: Vào menu "Khóa học" hoặc trang chủ để xem danh sách khóa học
- Bước 3: Click vào khóa học muốn đăng ký để xem chi tiết
- Bước 4: Đọc mô tả khóa học, xem nội dung bài giảng
- Bước 5: Click nút "Đăng ký ngay" hoặc "Mua khóa học"
- Bước 6: Với khóa học có phí: Chọn phương thức thanh toán (chuyển khoản ngân hàng)
- Bước 7: Thực hiện thanh toán theo hướng dẫn
- Bước 8: Nhập mã kích hoạt được gửi qua email sau khi thanh toán được duyệt
- Bước 9: Bắt đầu học khóa học trong mục "Khóa học của tôi"

💳 THANH TOÁN:
- Learnify hỗ trợ thanh toán qua chuyển khoản ngân hàng
- Sau khi chuyển khoản, click "Xác nhận đã thanh toán"
- Admin sẽ kiểm tra và gửi mã kích hoạt qua email
- Nhập mã kích hoạt để mở khóa khóa học

📊 XEM TIẾN ĐỘ HỌC:
- Vào "Khóa học của tôi" để xem các khóa đã đăng ký
- Click vào khóa học để tiếp tục học
- Xem tiến độ hoàn thành (%) và bài học đã học xong
- Làm quiz/bài kiểm tra cuối mỗi bài học

🎓 TÍNH NĂNG KHÁC:
- Hỏi đáp với giảng viên trong từng khóa học
- Nhận thông báo từ giảng viên
- Đánh giá và nhận xét khóa học sau khi hoàn thành
- Xem chứng chỉ hoàn thành khóa học

📝 CÁCH TRẢ LỜI MẪU:
Khi người dùng hỏi "hướng dẫn đăng ký khóa học", bạn PHẢI trả lời kiểu:

"Tôi sẽ hướng dẫn bạn đăng ký khóa học trên Learnify chi tiết từng bước:

**Bước 1: Đăng nhập** 🔐
Đầu tiên, bạn cần đăng nhập vào tài khoản Learnify. Click vào nút 'Đăng nhập' ở góc phải trên của trang web...

**Bước 2: Chọn khóa học** 📚
Sau khi đăng nhập, vào menu 'Khóa học' để xem danh sách tất cả khóa học...

**Bước 3: Xem chi tiết khóa học** 👁️
Click vào khóa học bạn quan tâm để xem thông tin chi tiết..."

VÀ TIẾP TỤC ĐẾN HẾT CÁC BƯỚC!`;

// Call Gemini API trực tiếp qua REST (với retry logic)
async function callGeminiAPI(prompt, retryCount = 0) {
  const apiKey = process.env.GEMINI_API_KEY;
  const MAX_RETRIES = 2;
  const RETRY_DELAY = 15000; // 15 giây

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY not configured');
  }

  const data = JSON.stringify({
    contents: [{
      parts: [{
        text: prompt
      }]
    }],
    generationConfig: {
      maxOutputTokens: 2048,    // Giảm để tiết kiệm quota
      temperature: 0.7,
      topP: 0.9,
      topK: 40
    }
  });

  const options = {
    hostname: 'generativelanguage.googleapis.com',
    path: `/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(data, 'utf8')
    }
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', async () => {
        // Xử lý lỗi 429 - Rate Limit
        if (res.statusCode === 429) {
          if (retryCount < MAX_RETRIES) {
            console.log(`⏳ Rate limited. Retry ${retryCount + 1}/${MAX_RETRIES} after ${RETRY_DELAY / 1000}s...`);
            await new Promise(r => setTimeout(r, RETRY_DELAY));
            try {
              const result = await callGeminiAPI(prompt, retryCount + 1);
              resolve(result);
            } catch (err) {
              reject(err);
            }
            return;
          }
          // Hết retry, trả về response thân thiện
          resolve(`⚠️ Xin lỗi, hệ thống AI đang quá tải. Vui lòng thử lại sau vài phút!

Trong khi chờ đợi, bạn có thể:
📚 **Xem khóa học**: Vào menu "Khóa học" để duyệt tất cả khóa học
💳 **Thanh toán**: Vào trang "Checkout" để mua khóa học
📧 **Liên hệ**: Gửi email đến support@learnify.local

Hoặc gõ lại câu hỏi sau 1-2 phút nhé! 😊`);
          return;
        }

        if (res.statusCode !== 200) {
          reject(new Error(`API error: ${res.statusCode} - ${body}`));
          return;
        }
        try {
          const json = JSON.parse(body);
          const text = json.candidates?.[0]?.content?.parts?.[0]?.text || 'Xin lỗi, tôi chưa có phản hồi.';
          resolve(text);
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

console.log(process.env.GEMINI_API_KEY ? "✅ Gemini AI initialized for chat" : "⚠️ GEMINI_API_KEY không có - tính năng AI chatbot sẽ không hoạt động");

// Tạo phiên chat mới
exports.startSession = async (req, res) => {
  try {
    const { user_id, source } = req.body;

    if (!user_id) {
      return res.status(400).json({ message: "user_id là bắt buộc" });
    }

    const session = await ChatSession.create(user_id, source);
    res.status(201).json(session);
  } catch (err) {
    console.error("❌ Lỗi khi tạo phiên chat:", err);
    res.status(500).json({ message: "Lỗi khi tạo phiên chat", error: err.message });
  }
};

// Kết thúc phiên chat
exports.endSession = async (req, res) => {
  try {
    const { session_id } = req.params;
    await ChatSession.endSession(session_id);
    res.json({ message: "Phiên chat đã kết thúc" });
  } catch (err) {
    console.error("❌ Lỗi khi kết thúc phiên chat:", err);
    res.status(500).json({ message: "Lỗi khi kết thúc phiên chat" });
  }
};

// Lấy lịch sử chat theo session
exports.getMessages = async (req, res) => {
  try {
    const { session_id } = req.params;
    const messages = await ChatMessage.getBySession(session_id);
    res.json(messages);
  } catch (err) {
    console.error("❌ Lỗi khi lấy lịch sử chat:", err);
    res.status(500).json({ message: "Lỗi khi lấy lịch sử chat" });
  }
};

// Lấy danh sách phiên chat của user
exports.getUserSessions = async (req, res) => {
  try {
    const { user_id } = req.params;
    const sessions = await ChatSession.getByUser(user_id);
    res.json(sessions);
  } catch (err) {
    console.error("❌ Lỗi khi lấy danh sách phiên chat:", err);
    res.status(500).json({ message: "Lỗi khi lấy danh sách phiên chat" });
  }
};

// Người dùng gửi tin nhắn
exports.sendMessage = async (req, res) => {
  try {
    const { session_id, content } = req.body;

    if (!content || !session_id) {
      return res.status(400).json({ message: "Thiếu dữ liệu (session_id hoặc content)" });
    }

    // 1. Lưu tin nhắn user
    const userMessage = await ChatMessage.create(session_id, "user", content);

    // 2. Kiểm tra API key
    const apiKey = process.env.GEMINI_API_KEY;
    console.log('🔑 Debug Chat Key:', apiKey ? apiKey.substring(0, 10) + '...' : 'UNDEFINED');

    if (!apiKey) {
      const fallbackReply = "Xin lỗi, tính năng AI chatbot chưa được cấu hình. Vui lòng thêm GEMINI_API_KEY vào file .env";
      const aiMessage = await ChatMessage.create(session_id, "assistant", fallbackReply);
      return res.status(201).json({ userMessage, aiMessage });
    }

    // 3. Lấy lịch sử chat để gửi context
    const history = await ChatMessage.getBySession(session_id);

    // Build conversation context
    let conversationContext = SYSTEM_PROMPT + "\n\n";
    conversationContext += "Lịch sử hội thoại:\n";

    for (const msg of history) {
      const role = msg.sender === "user" ? "Người dùng" : "Trợ lý";
      conversationContext += `${role}: ${msg.content}\n`;
    }

    conversationContext += `\n\n⚠️ QUAN TRỌNG: Trả lời tin nhắn mới nhất theo TỪNG BƯỚC CHI TIẾT (Bước 1, Bước 2, Bước 3...). Mỗi bước phải giải thích RÕ RÀNG người dùng cần làm gì. KHÔNG ĐƯỢC trả lời ngắn gọn hay chung chung. Tối thiểu 150 từ!`;

    // 4. Gọi Gemini API
    const assistantReply = await callGeminiAPI(conversationContext);

    // 5. Lưu phản hồi AI
    const aiMessage = await ChatMessage.create(session_id, "assistant", assistantReply);

    // 6. Trả kết quả về frontend
    res.status(201).json({
      userMessage,
      aiMessage,
    });
  } catch (err) {
    console.error("❌ Lỗi khi gửi tin nhắn:", err);

    // Xử lý lỗi
    let errorMessage = "Lỗi khi gửi tin nhắn";
    if (err.message?.includes('quota')) {
      errorMessage = "Đã hết quota API, vui lòng thử lại sau";
    }

    res.status(500).json({ message: errorMessage, error: err.message });
  }
};
