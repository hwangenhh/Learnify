/**
 * Test Gemini API Key
 */

require('dotenv').config({ path: './backend/.env' });
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testGeminiKey() {
    console.log('🧪 Testing Gemini API Key...\n');
    console.log('API Key:', process.env.GEMINI_API_KEY ?
        process.env.GEMINI_API_KEY.substring(0, 10) + '...' :
        '❌ KHÔNG TÌM THẤY');

    if (!process.env.GEMINI_API_KEY) {
        console.log('\n❌ Lỗi: Không tìm thấy GEMINI_API_KEY trong file .env');
        return;
    }

    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

        console.log('\n📤 Gửi test request đến Gemini...');
        const result = await model.generateContent('Xin chào, trả lời ngắn gọn bằng tiếng Việt');
        const response = await result.response;
        const text = response.text();

        console.log('\n✅ API Key hợp lệ!');
        console.log('📨 Phản hồi từ Gemini:', text);

    } catch (err) {
        console.log('\n❌ API Key KHÔNG hợp lệ hoặc đã hết hạn!');
        console.log('Chi tiết lỗi:', err.message);

        if (err.message?.includes('API_KEY_INVALID')) {
            console.log('\n💡 Giải pháp:');
            console.log('1. Truy cập: https://makersuite.google.com/app/apikey');
            console.log('2. Tạo API key mới');
            console.log('3. Thay thế GEMINI_API_KEY trong file backend/.env');
        }
    }
}

testGeminiKey();
