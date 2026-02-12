/**
 * Test Chatbot API - Gửi tin nhắn đến backend local
 */

const http = require('http');

// Giả lập user session
const SESSION_ID = 'test-session-' + Date.now();
const USER_ID = 12; // Admin user

async function testChatbot() {
    console.log('🤖 Đang test Chatbot API...');
    console.log(`Session ID: ${SESSION_ID}`);

    // 1. Tạo session
    console.log('\n1. Tạo phiên chat...');
    await callAPI('/api/chat/sessions', 'POST', { user_id: USER_ID, source: 'test_script' });

    // 2. Gửi tin nhắn
    console.log('\n2. Gửi tin nhắn: "Xin chào"');
    const response = await callAPI('/api/chat/messages', 'POST', {
        session_id: SESSION_ID,
        content: 'Xin chào, bạn là ai?'
    });

    console.log('\n✅ KẾT QUẢ:');
    if (response) {
        console.log('User:', response.userMessage?.content);
        console.log('AI:', response.aiMessage?.content);

        if (response.aiMessage?.content?.includes('Xin lỗi')) {
            console.log('\n⚠️ Vẫn còn lỗi cấu hình!');
        } else {
            console.log('\n🎉 CHATBOT ĐÃ HOẠT ĐỘNG TỐT!');
        }
    }
}

function callAPI(path, method, data) {
    return new Promise((resolve, reject) => {
        const req = http.request({
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: method,
            headers: { 'Content-Type': 'application/json' }
        }, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    const json = JSON.parse(body);
                    resolve(json);
                } catch (e) {
                    console.log('Raw response:', body);
                    resolve(null);
                }
            });
        });

        req.on('error', (e) => {
            console.error('❌ Lỗi kết nối server:', e.message);
            console.log('💡 Gợi ý: Hãy chắc chắn server đang chạy (npm start)');
            resolve(null);
        });

        if (data) req.write(JSON.stringify(data));
        req.end();
    });
}

testChatbot();
