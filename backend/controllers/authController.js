const { validationResult } = require("express-validator");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { findByEmail, createUser, findById } = require("../models/userModel");
require("dotenv").config();

// Số vòng salt cho bcrypt (10-12 là chuẩn)
const SALT_ROUNDS = 10;
// TẠM THỜI COMMENT - Uncomment sau khi chạy: npm install google-auth-library
// const { OAuth2Client } = require('google-auth-library');
// const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
let client = null; // Placeholder

const signToken = (payload, remember = false) => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET_NOT_SET");
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: remember ? "30d" : "1d",
  });
};

// =====================
// Đăng ký tài khoản
// =====================
async function register(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    let { fullName, firstName, lastName, email, password, role } = req.body;
    if (!fullName && (firstName || lastName)) {
      fullName = `${firstName || ""} ${lastName || ""}`.trim();
    }

    // ✅ Mặc định luôn là 'student', chỉ Admin mới có quyền đổi sang teacher
    role = "student";
    email = String(email || "").toLowerCase().trim();

    const existed = await findByEmail(email);
    if (existed)
      return res.status(409).json({ message: "Email already registered" });

    // ✅ Hash mật khẩu trước khi lưu vào database
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const id = await createUser({
      fullName: fullName || null,
      email,
      password: hashedPassword, // mật khẩu đã được hash
      role,
    });

    const token = signToken({ sub: id, email, role });
    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(201).json({
      message: "Đăng ký thành công!",
      id,
      full_name: fullName,
      email,
      role,
    });
  } catch (e) {
    console.error("[SIGNUP ERROR]", e);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// =====================
// Đăng nhập tài khoản
// =====================
async function login(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const email = String(req.body.email || "").toLowerCase().trim();
    const { password, remember } = req.body;

    const user = await findByEmail(email);
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    // Check blocked
    if (user.status === 'blocked') {
      return res.status(403).json({ message: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên." });
    }

    // ✅ So sánh mật khẩu an toàn bằng bcrypt
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword)
      return res.status(401).json({ message: "Invalid credentials" });

    const token = signToken({ sub: user.id, email, role: user.role }, !!remember);
    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: (remember ? 30 : 1) * 24 * 60 * 60 * 1000,
    });

    return res.json({
      message: "Đăng nhập thành công!",
      token, // Return token for frontend usage
      id: user.id,
      full_name: user.full_name,
      email,
      role: user.role,
    });
  } catch (e) {
    console.error("[SIGNIN ERROR]", e);
    return res.status(500).json({ message: "Internal server error" });
  }
}

async function me(req, res) {
  try {
    const token =
      req.cookies?.token || req.headers.authorization?.replace("Bearer ", "");
    if (!token) return res.status(401).json({ message: "No token" });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await findById(payload.sub);
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
    });
  } catch (e) {
    res.status(401).json({ message: "Invalid token" });
  }
}

function logout(req, res) {
  res.clearCookie("token");
  res.json({ ok: true });
}

// =====================
// Quên mật khẩu
// =====================
async function forgotPassword(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const email = String(req.body.email || "").toLowerCase().trim();

    const user = await findByEmail(email);
    if (!user) {
      return res.status(404).json({ message: "Email không tồn tại trong hệ thống" });
    }

    // Tạo mật khẩu mới ngẫu nhiên (8 ký tự)
    const newPassword = Math.random().toString(36).slice(-8);

    // Hash mật khẩu mới trước khi lưu
    const hashedNewPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

    // Cập nhật mật khẩu mới (đã hash) vào database
    const { updateUserPassword } = require("../models/userModel");
    await updateUserPassword(user.id, hashedNewPassword);

    // Gửi email mật khẩu mới
    const { sendNewPasswordEmail } = require("../services/emailService");
    const emailResult = await sendNewPasswordEmail(
      user.email,
      user.full_name || user.username,
      newPassword
    );

    // Trả về kết quả
    if (emailResult.mock) {
      // Email service không khả dụng - hiển thị mật khẩu trực tiếp
      return res.json({
        message: "Đặt lại mật khẩu thành công!",
        email: user.email,
        newPassword: newPassword,
        note: "⚠️ Email service không khả dụng. Mật khẩu mới hiển thị trực tiếp."
      });
    } else if (emailResult.success && emailResult.isTest) {
      // Ethereal Email (testing) - có link xem email
      return res.json({
        message: "Đặt lại mật khẩu thành công!",
        email: user.email,
        previewUrl: emailResult.previewUrl,
        note: "📧 Email đã được gửi (Test Mode). Click link bên dưới để xem email."
      });
    } else if (emailResult.success) {
      // Gửi email thành công (SMTP thực)
      return res.json({
        message: "Đặt lại mật khẩu thành công!",
        email: user.email,
        note: "Mật khẩu mới đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư."
      });
    } else {
      // Gửi email thất bại nhưng mật khẩu đã đổi
      return res.json({
        message: "Đặt lại mật khẩu thành công!",
        email: user.email,
        newPassword: newPassword,
        note: "Không thể gửi email. Mật khẩu mới hiển thị ở đây, vui lòng lưu lại."
      });
    }

  } catch (e) {
    console.error("[FORGOT PASSWORD ERROR]", e);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// =====================
// Google Login
// =====================
async function googleLogin(req, res) {
  try {
    // Kiểm tra thư viện đã được cài đặt chưa
    if (!client) {
      return res.status(503).json({
        message: "Tính năng đăng nhập Google chưa sẵn sàng. Vui lòng cài đặt: npm install google-auth-library"
      });
    }

    const { token, role } = req.body;
    if (!token) return res.status(400).json({ message: "No token provided" });

    // Verify token
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const { email, name, picture } = payload;

    if (!email) return res.status(400).json({ message: "Google token missing email" });

    let user = await findByEmail(email);
    let isNewUser = false;

    if (!user) {
      // Auto register
      isNewUser = true;
      const randomPw = Math.random().toString(36).slice(-10) + Math.random().toString(36).slice(-10);
      const hashedPw = await bcrypt.hash(randomPw, SALT_ROUNDS); // Hash mật khẩu
      const id = await createUser({
        fullName: name,
        email: email,
        password: hashedPw, // Lưu mật khẩu đã hash
        role: "student",
      });
      user = await findById(id);
    }

    if (user.status && user.status !== 'active') {
      return res.status(403).json({ message: "Account is locked/inactive" });
    }

    const authToken = signToken({ sub: user.id, email: user.email, role: user.role }, true);

    res.cookie("token", authToken, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    return res.json({
      message: isNewUser ? "Đăng ký thành công qua Google" : "Đăng nhập thành công",
      token: authToken,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        avatar: picture // Frontend can use this if not in DB
      },
      isNewUser
    });

  } catch (err) {
    console.error("Google Login Error:", err);
    res.status(401).json({ message: "Google authentication failed", error: err.message });
  }
}

module.exports = { register, login, me, logout, forgotPassword, googleLogin };
