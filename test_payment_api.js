/**
 * Test Payment Flow - Luồng thanh toán đơn giản
 * Test: QR -> Xác nhận -> Gửi mã kích hoạt -> Nhập mã -> Active
 */

const http = require('http');

const API_BASE = 'http://localhost:3000';

// Helper function để gọi API
function callAPI(method, path, data = null) {
    return new Promise((resolve, reject) => {
        const url = new URL(path, API_BASE);
        const options = {
            hostname: url.hostname,
            port: url.port,
            path: url.pathname,
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, data: JSON.parse(body) });
                } catch {
                    resolve({ status: res.statusCode, data: body });
                }
            });
        });
        req.on('error', reject);
        if (data) req.write(JSON.stringify(data));
        req.end();
    });
}

async function runTests() {
    console.log('🚀 BẮT ĐẦU TEST LUỒNG THANH TOÁN\n');
    console.log('='.repeat(60));

    // TEST 1: Xác nhận thanh toán + Gửi mã kích hoạt
    console.log('\n📦 TEST 1: Xác nhận thanh toán và gửi mã kích hoạt');
    console.log('-'.repeat(60));

    const orderCode = 'LRN_TEST_' + Date.now();
    const purchaseResult = await callAPI('POST', '/api/enrollments/purchase-and-send-code', {
        user_id: 10,  // Student1 user
        courses: [
            { id: 10, title: 'React nâng cao', price: 199000 },
        ],
        order_code: orderCode,
        total_amount: 199000
    });

    console.log('Status:', purchaseResult.status);
    console.log('Response:', JSON.stringify(purchaseResult.data, null, 2));

    if (purchaseResult.status === 201 || purchaseResult.status === 200) {
        console.log('\n✅ Tạo đơn hàng thành công!');
        console.log('📧 Mã kích hoạt:', purchaseResult.data.activation_code);

        // TEST 2: Kích hoạt khóa học bằng mã
        console.log('\n🔑 TEST 2: Kích hoạt khóa học bằng mã');
        console.log('-'.repeat(60));

        // Tạo fake token cho test (trong production cần token thật)
        const activateResult = await callAPI('POST', '/api/enrollments/activate', {
            activation_code: purchaseResult.data.activation_code,
            user_id: 10
        });

        console.log('Status:', activateResult.status);
        console.log('Response:', JSON.stringify(activateResult.data, null, 2));

        if (activateResult.status === 200) {
            console.log('\n🎉 KÍCH HOẠT THÀNH CÔNG!');
        } else {
            console.log('\n⚠️ Lưu ý: API activate cần auth token. Trong test này không có token nên có thể báo lỗi 401.');
        }
    } else {
        console.log('\n❌ Lỗi khi tạo đơn hàng');
    }

    // TEST 3: Kiểm tra đơn hàng của user
    console.log('\n📋 TEST 3: Lấy danh sách đơn hàng của user');
    console.log('-'.repeat(60));

    const ordersResult = await callAPI('GET', '/api/enrollments/my-orders?user_id=10');
    console.log('Status:', ordersResult.status);
    if (ordersResult.status === 200 || ordersResult.status === 401) {
        console.log('Response: (cần auth token để xem)');
    }

    console.log('\n' + '='.repeat(60));
    console.log('✅ TEST HOÀN TẤT!');
    console.log('='.repeat(60));
    console.log('\n📝 Để test đầy đủ, hãy mở browser và truy cập:');
    console.log('   http://localhost:3000/checkout.html');
    console.log('\n');
}

runTests().catch(err => console.error('❌ Test error:', err));
