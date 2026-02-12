/**
 * Email Service
 * Gửi email sử dụng Nodemailer
 * Hỗ trợ: Gmail SMTP hoặc Ethereal Email (testing)
 */

const nodemailer = require('nodemailer');

// Tạo transporter
let transporter = null;
let testAccountInfo = null;

const path = require('path');

async function initTransporter() {
    // 🔥 Force reload .env file from correct path
    require('dotenv').config({
        path: path.join(__dirname, '../.env'),
        override: true
    });

    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpPort = parseInt(process.env.SMTP_PORT || '587');

    console.log('🔄 Init Transporter with:', { host: smtpHost, user: smtpUser, port: smtpPort });

    // Nếu có cấu hình SMTP thực (Gmail, Brevo...)
    if (smtpHost && smtpUser && smtpPass && smtpUser !== 'your_email@gmail.com') {
        transporter = nodemailer.createTransport({
            host: smtpHost,
            port: smtpPort,
            secure: smtpPort === 465, // True for 465, false for other ports
            auth: {
                user: smtpUser,
                pass: smtpPass
            },
            tls: {
                rejectUnauthorized: false // Help avoid certificate errors in development
            }
        });
        console.log('✅ Email transporter created (SMTP Real mode)');
        return transporter;
    }

    // Sử dụng Ethereal Email cho testing (Fallback)
    try {
        if (!testAccountInfo) { // Chỉ tạo test account 1 lần để đỡ spam log
            testAccountInfo = await nodemailer.createTestAccount();
        }

        transporter = nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            secure: false,
            auth: {
                user: testAccountInfo.user,
                pass: testAccountInfo.pass
            }
        });

        console.log('⚠️ Using Ethereal Test Account (Fallback)');
        return transporter;
    } catch (e) {
        console.error('❌ Failed to create email transporter:', e.message);
        return null;
    }
}

/**
 * Gửi email mật khẩu mới
 * @param {string} toEmail - Email người nhận
 * @param {string} userName - Tên người dùng
 * @param {string} newPassword - Mật khẩu mới
 */
async function sendNewPasswordEmail(toEmail, userName, newPassword) {
    const trans = await initTransporter();

    if (!trans) {
        console.log('📧 [MOCK EMAIL] Gửi mật khẩu mới đến:', toEmail);
        console.log('📧 [MOCK EMAIL] Mật khẩu mới:', newPassword);
        return {
            success: true,
            mock: true,
            message: 'Email service không khả dụng. Mật khẩu mới được hiển thị trực tiếp.'
        };
    }

    const mailOptions = {
        from: process.env.SMTP_FROM || '"Learnify" <noreply@learnify.com>',
        to: toEmail,
        subject: '🔐 Mật khẩu mới của bạn - Learnify',
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: linear-gradient(135deg, #6a11cb, #2575fc); color: white; padding: 30px; text-align: center; border-radius: 12px 12px 0 0; }
                    .content { background: #f9fafb; padding: 30px; border-radius: 0 0 12px 12px; }
                    .password-box { background: #fff; border: 2px dashed #2575fc; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; }
                    .password { font-size: 28px; font-weight: bold; color: #6a11cb; letter-spacing: 3px; font-family: monospace; }
                    .btn { display: inline-block; background: linear-gradient(135deg, #6a11cb, #2575fc); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; margin-top: 20px; }
                    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1 style="margin:0;">🎓 Learnify</h1>
                        <p style="margin:10px 0 0;">Nền tảng học trực tuyến</p>
                    </div>
                    <div class="content">
                        <h2>Xin chào ${userName || 'bạn'}! 👋</h2>
                        <p>Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản <strong>${toEmail}</strong>.</p>
                        <p>Mật khẩu mới của bạn là:</p>
                        
                        <div class="password-box">
                            <div class="password">${newPassword}</div>
                        </div>
                        
                        <p>⚠️ <strong>Lưu ý quan trọng:</strong></p>
                        <ul>
                            <li>Hãy đăng nhập ngay và đổi mật khẩu mới</li>
                            <li>Không chia sẻ mật khẩu này với bất kỳ ai</li>
                        </ul>
                        
                        <div style="text-align: center;">
                            <a href="http://localhost:3000/signin.html" class="btn">Đăng nhập ngay</a>
                        </div>
                    </div>
                    <div class="footer">
                        <p>© ${new Date().getFullYear()} Learnify. All rights reserved.</p>
                    </div>
                </div>
            </body>
            </html>
        `
    };

    try {
        const info = await trans.sendMail(mailOptions);
        console.log('✅ Email sent:', info.messageId);

        // Nếu sử dụng Ethereal, trả về link xem email
        const previewUrl = nodemailer.getTestMessageUrl(info);
        if (previewUrl) {
            console.log('🔗 Preview URL:', previewUrl);
            return {
                success: true,
                messageId: info.messageId,
                previewUrl: previewUrl,
                isTest: true
            };
        }

        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('❌ Email send error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Lấy thông tin test account (nếu có)
 */
function getTestAccountInfo() {
    return testAccountInfo;
}

/**
 * Gửi email mã kích hoạt khóa học
 * @param {string} toEmail - Email người nhận
 * @param {string} userName - Tên người dùng
 * @param {string} activationCode - Mã kích hoạt
 * @param {string} orderCode - Mã đơn hàng
 */
async function sendActivationCodeEmail(toEmail, userName, activationCode, orderCode) {
    const trans = await initTransporter();

    if (!trans) {
        console.log('📧 [MOCK EMAIL] Gửi mã kích hoạt đến:', toEmail);
        console.log('📧 [MOCK EMAIL] Mã kích hoạt:', activationCode);
        return {
            success: true,
            mock: true,
            message: 'Email service không khả dụng. Mã kích hoạt được hiển thị trong console.'
        };
    }

    const mailOptions = {
        from: process.env.SMTP_FROM || '"Learnify" <noreply@learnify.com>',
        to: toEmail,
        subject: '🎉 Mã kích hoạt khóa học của bạn - Learnify',
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 30px; text-align: center; border-radius: 12px 12px 0 0; }
                    .content { background: #f9fafb; padding: 30px; border-radius: 0 0 12px 12px; }
                    .code-box { background: #fff; border: 3px dashed #10b981; padding: 25px; text-align: center; margin: 20px 0; border-radius: 12px; }
                    .code { font-size: 36px; font-weight: bold; color: #059669; letter-spacing: 5px; font-family: monospace; }
                    .order-info { background: #dbeafe; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0; border-radius: 0 8px 8px 0; }
                    .btn { display: inline-block; background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 15px 40px; text-decoration: none; border-radius: 8px; margin-top: 20px; font-weight: bold; }
                    .steps { background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; }
                    .steps ol { margin: 10px 0; padding-left: 25px; }
                    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1 style="margin:0;">🎓 Learnify</h1>
                        <p style="margin:10px 0 0;">Thanh toán đã được xác nhận!</p>
                    </div>
                    <div class="content">
                        <h2>Xin chào ${userName || 'bạn'}! 🎉</h2>
                        <p>Thanh toán cho đơn hàng của bạn đã được xác nhận thành công.</p>
                        
                        <div class="order-info">
                            <strong>📋 Mã đơn hàng:</strong> ${orderCode || 'N/A'}
                        </div>
                        
                        <p>Đây là mã kích hoạt khóa học của bạn:</p>
                        
                        <div class="code-box">
                            <div class="code">${activationCode}</div>
                        </div>
                        
                        <div class="steps">
                            <strong>📝 Hướng dẫn kích hoạt:</strong>
                            <ol>
                                <li>Đăng nhập vào tài khoản Learnify</li>
                                <li>Vào trang <strong>"Khóa học của tôi"</strong></li>
                                <li>Nhấn nút <strong>"Nhập mã kích hoạt"</strong></li>
                                <li>Nhập mã: <strong>${activationCode}</strong></li>
                                <li>Khóa học sẽ được mở khóa ngay lập tức!</li>
                            </ol>
                        </div>
                        
                        <div style="text-align: center;">
                            <a href="http://localhost:3000/my-courses.html" class="btn">Kích hoạt ngay →</a>
                        </div>
                        
                        <p style="margin-top: 25px; font-size: 13px; color: #6b7280;">
                            ⚠️ Mã kích hoạt chỉ sử dụng được 1 lần. Không chia sẻ mã này với người khác.
                        </p>
                    </div>
                    <div class="footer">
                        <p>© ${new Date().getFullYear()} Learnify. All rights reserved.</p>
                    </div>
                </div>
            </body>
            </html>
        `
    };

    try {
        const info = await trans.sendMail(mailOptions);
        console.log('✅ Activation email sent:', info.messageId);

        const previewUrl = nodemailer.getTestMessageUrl(info);
        if (previewUrl) {
            console.log('🔗 Preview URL:', previewUrl);
            return {
                success: true,
                messageId: info.messageId,
                previewUrl: previewUrl,
                isTest: true
            };
        }

        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('❌ Activation email error:', error);
        return { success: false, error: error.message };
    }
}

module.exports = {
    sendNewPasswordEmail,
    sendActivationCodeEmail,
    initTransporter,
    getTestAccountInfo
};
