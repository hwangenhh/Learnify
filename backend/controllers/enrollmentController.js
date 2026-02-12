const { pool } = require("../db/connect");

// Kiểm tra user đã đăng ký/thanh toán khóa học chưa
exports.checkEnrollment = async (req, res) => {
  try {
    const { userId, courseId } = req.params;

    const [rows] = await pool.query(
      "SELECT * FROM enrollments WHERE user_id = ? AND course_id = ? AND status IN ('active', 'paid', 'completed')",
      [userId, courseId]
    );

    res.json({
      enrolled: rows.length > 0,
      enrollment: rows[0] || null
    });
  } catch (err) {
    console.error("❌ checkEnrollment error:", err);
    res.status(500).json({ message: "Lỗi khi kiểm tra đăng ký", error: err.message });
  }
};

// Đăng ký khóa học miễn phí
exports.enrollCourse = async (req, res) => {
  try {
    const { user_id, course_id } = req.body;

    if (!user_id || !course_id) {
      return res.status(400).json({ message: "user_id và course_id là bắt buộc" });
    }

    // Kiểm tra khóa học
    const [courses] = await pool.query("SELECT * FROM courses WHERE id = ?", [course_id]);
    if (!courses.length) {
      return res.status(404).json({ message: "Không tìm thấy khóa học" });
    }

    const course = courses[0];

    // Kiểm tra đã đăng ký chưa
    const [existing] = await pool.query(
      "SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?",
      [user_id, course_id]
    );

    if (existing.length > 0) {
      return res.json({ message: "Bạn đã đăng ký khóa học này rồi", enrolled: true });
    }

    // Nếu khóa học có phí → yêu cầu thanh toán
    if (course.price > 0) {
      return res.status(400).json({
        message: "Khóa học có phí, cần thanh toán",
        requirePayment: true,
        price: course.price
      });
    }

    // Nếu miễn phí → enroll trực tiếp
    const [result] = await pool.query(
      "INSERT INTO enrollments (user_id, course_id, status) VALUES (?, ?, 'active')",
      [user_id, course_id]
    );

    res.status(201).json({
      message: "Đăng ký khóa học thành công",
      enrolled: true,
      enrollmentId: result.insertId
    });
  } catch (err) {
    console.error("❌ enrollCourse error:", err);
    res.status(500).json({ message: "Lỗi khi đăng ký khóa học", error: err.message });
  }
};

// Thanh toán và đăng ký khóa học có phí
exports.purchaseCourse = async (req, res) => {
  try {
    const { user_id, course_id, payment_method } = req.body;

    if (!user_id || !course_id) {
      return res.status(400).json({ message: "user_id và course_id là bắt buộc" });
    }

    // Kiểm tra khóa học
    const [courses] = await pool.query("SELECT * FROM courses WHERE id = ?", [course_id]);
    if (!courses.length) {
      return res.status(404).json({ message: "Không tìm thấy khóa học" });
    }

    // Kiểm tra đã đăng ký chưa (bất kể trạng thái)
    const [existing] = await pool.query(
      "SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?",
      [user_id, course_id]
    );

    if (existing.length > 0) {
      return res.json({ message: "Bạn đã sở hữu khóa học này", enrolled: true });
    }

    // TODO: Tích hợp cổng thanh toán thực (VNPay, MoMo, etc.)
    // Hiện tại giả lập thanh toán thành công

    const [result] = await pool.query(
      "INSERT INTO enrollments (user_id, course_id, status) VALUES (?, ?, ?)",
      [user_id, course_id, 'active'] // <--- Đã được set active tại đây
    );

    console.log("Enrollment result:", result);

    res.status(201).json({
      message: "Thanh toán thành công! Khóa học đã được kích hoạt.",
      enrolled: true,
      enrollmentId: result.insertId,
      status: 'active'
    });
  } catch (err) {
    console.error("❌ purchaseCourse error:", err);
    res.status(500).json({ message: "Lỗi khi thanh toán", error: err.message });
  }
};

// Alias cho createEnrollment
exports.createEnrollment = exports.enrollCourse;

// Lấy danh sách đăng ký của user
exports.listEnrollments = async (req, res) => {
  try {
    const { user_id } = req.query;

    if (!user_id) {
      return res.status(400).json({ message: "user_id là bắt buộc" });
    }

    const [rows] = await pool.query(
      `SELECT e.*, c.title as course_title, c.cover_image, c.price 
       FROM enrollments e 
       JOIN courses c ON e.course_id = c.id 
       WHERE e.user_id = ?
       ORDER BY e.created_at DESC`,
      [user_id]
    );

    res.json({ items: rows });
  } catch (err) {
    console.error("❌ listEnrollments error:", err);
    res.status(500).json({ message: "Lỗi khi lấy danh sách đăng ký" });
  }
};

// Lấy khóa học của user hiện tại (dùng cookie/session)
exports.getMyEnrollments = async (req, res) => {
  try {
    // TODO: Lấy user_id từ session/token
    const user_id = req.user?.id || req.query.user_id;

    if (!user_id) {
      return res.status(401).json({ message: "Chưa đăng nhập" });
    }

    const [rows] = await pool.query(
      `SELECT e.*, c.title as course_title, c.cover_image, c.price, c.description
       FROM enrollments e 
       JOIN courses c ON e.course_id = c.id 
       WHERE e.user_id = ? AND e.status IN ('active', 'paid', 'completed', 'pending')
       ORDER BY e.created_at DESC`,
      [user_id]
    );

    res.json(rows);
  } catch (err) {
    console.error("❌ getMyEnrollments error:", err);
    res.status(500).json({ message: "Lỗi khi lấy khóa học của bạn" });
  }
};

// Lấy danh sách đăng ký theo course
exports.getByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    const [rows] = await pool.query(
      "SELECT * FROM enrollments WHERE course_id = ?",
      [courseId]
    );

    res.json({ courseId, enrollments: rows });
  } catch (err) {
    console.error("❌ getByCourse error:", err);
    res.status(500).json({ message: "Lỗi khi lấy danh sách đăng ký" });
  }
};
// Lấy danh sách học viên chờ duyệt của giảng viên
exports.getPendingEnrollments = async (req, res) => {
  try {
    const teacherId = req.user.sub || req.user.id;

    // Lấy tất cả enrollment trạng thái 'pending' của các khóa học do teacherId dạy
    const [rows] = await pool.query(
      `SELECT e.id, e.created_at, u.full_name, u.email, c.title as course_title, c.price
       FROM enrollments e
       JOIN courses c ON e.course_id = c.id
       JOIN users u ON e.user_id = u.id
       WHERE c.teacher_id = ? AND e.status = 'pending'
       ORDER BY e.created_at ASC`,
      [teacherId]
    );

    res.json(rows);
  } catch (err) {
    console.error("❌ getPendingEnrollments error:", err);
    res.status(500).json({ message: "Lỗi khi lấy danh sách duyệt" });
  }
};

// Duyệt học viên
exports.approveEnrollment = async (req, res) => {
  try {
    const { enrollmentId } = req.body;
    const teacherId = req.user.sub || req.user.id;

    // Kiểm tra quyền (khóa học phải thuộc về teacher này)
    const [rows] = await pool.query(
      `SELECT c.teacher_id 
       FROM enrollments e 
       JOIN courses c ON e.course_id = c.id 
       WHERE e.id = ?`,
      [enrollmentId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy đăng ký này" });
    }

    if (rows[0].teacher_id != teacherId && req.user.role !== 'admin') {
      return res.status(403).json({ message: "Không có quyền duyệt" });
    }

    // Cập nhật trạng thái
    await pool.query(
      "UPDATE enrollments SET status = 'active' WHERE id = ?",
      [enrollmentId]
    );

    res.json({ message: "Đã duyệt học viên vào lớp thành công" });
  } catch (err) {
    console.error("❌ approveEnrollment error:", err);
    res.status(500).json({ message: "Lỗi khi duyệt học viên" });
  }
};

// ==========================================
// PAYMENT CONFIRMATION FLOW
// ==========================================

// Tạo đơn hàng pending (khi user xác nhận đã thanh toán)
exports.createPendingOrder = async (req, res) => {
  try {
    const { user_id, courses, order_code, total_amount } = req.body;

    if (!user_id || !courses || !courses.length || !order_code) {
      return res.status(400).json({ message: "Thiếu thông tin đơn hàng" });
    }

    // Tạo enrollments với status = 'pending' cho từng khóa học
    const enrollmentIds = [];
    for (const course of courses) {
      // Kiểm tra đã đăng ký chưa
      const [existing] = await pool.query(
        "SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?",
        [user_id, course.id]
      );

      if (existing.length > 0) {
        // Nếu đã có enrollment, bỏ qua
        continue;
      }

      // Tạo enrollment pending
      const [result] = await pool.query(
        `INSERT INTO enrollments (user_id, course_id, status, order_code, amount) 
         VALUES (?, ?, 'pending', ?, ?)`,
        [user_id, course.id, order_code, course.price || 0]
      );
      enrollmentIds.push(result.insertId);
    }

    if (enrollmentIds.length === 0) {
      return res.status(400).json({ message: "Bạn đã đăng ký tất cả các khóa học này rồi" });
    }

    console.log(`📦 Created pending order: ${order_code} for user ${user_id}, ${enrollmentIds.length} courses`);

    res.status(201).json({
      message: "Đơn hàng đã được tạo, chờ xác nhận thanh toán",
      order_code,
      enrollments: enrollmentIds
    });
  } catch (err) {
    console.error("❌ createPendingOrder error:", err);
    res.status(500).json({ message: "Lỗi khi tạo đơn hàng", error: err.message });
  }
};

// Lấy danh sách đơn hàng pending (Admin)
exports.getPendingOrders = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        e.id,
        e.order_code,
        e.amount,
        e.created_at,
        e.status,
        u.id as user_id,
        u.full_name,
        u.email,
        c.id as course_id,
        c.title as course_title,
        c.price as course_price
      FROM enrollments e
      JOIN users u ON e.user_id = u.id
      JOIN courses c ON e.course_id = c.id
      WHERE e.status = 'pending'
      ORDER BY e.created_at DESC
    `);

    // Group by order_code
    const orders = {};
    rows.forEach(row => {
      const code = row.order_code || `ORDER_${row.id}`;
      if (!orders[code]) {
        orders[code] = {
          order_code: code,
          user_id: row.user_id,
          user_name: row.full_name,
          user_email: row.email,
          created_at: row.created_at,
          total_amount: 0,
          courses: [],
          enrollment_ids: []
        };
      }
      orders[code].courses.push({
        id: row.course_id,
        title: row.course_title,
        price: row.course_price
      });
      orders[code].total_amount += (row.amount || row.course_price || 0);
      orders[code].enrollment_ids.push(row.id);
    });

    res.json(Object.values(orders));
  } catch (err) {
    console.error("❌ getPendingOrders error:", err);
    res.status(500).json({ message: "Lỗi khi lấy danh sách đơn hàng", error: err.message });
  }
};

// Tạo mã kích hoạt ngẫu nhiên
function generateActivationCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Duyệt đơn hàng và gửi mã kích hoạt (Admin)
exports.approveOrder = async (req, res) => {
  try {
    const { order_code, enrollment_ids } = req.body;

    if (!enrollment_ids || !enrollment_ids.length) {
      return res.status(400).json({ message: "Thiếu thông tin enrollment" });
    }

    // Tạo mã kích hoạt
    const activationCode = generateActivationCode();

    // Cập nhật tất cả enrollments thuộc đơn hàng này
    await pool.query(
      `UPDATE enrollments 
       SET status = 'awaiting_activation', activation_code = ? 
       WHERE id IN (?)`,
      [activationCode, enrollment_ids]
    );

    // Lấy thông tin user để gửi email
    const [enrollments] = await pool.query(
      `SELECT DISTINCT u.email, u.full_name 
       FROM enrollments e 
       JOIN users u ON e.user_id = u.id 
       WHERE e.id IN (?)`,
      [enrollment_ids]
    );

    if (enrollments.length > 0) {
      const user = enrollments[0];

      // Gửi email mã kích hoạt
      try {
        const { sendActivationCodeEmail } = require("../services/emailService");
        await sendActivationCodeEmail(user.email, user.full_name, activationCode, order_code);
        console.log(`📧 Sent activation code to ${user.email}`);
      } catch (emailErr) {
        console.error("⚠️ Email error:", emailErr);
        // Vẫn trả về thành công, chỉ log lỗi email
      }
    }

    res.json({
      message: "Đã duyệt đơn hàng và gửi mã kích hoạt",
      activation_code: activationCode,
      order_code
    });
  } catch (err) {
    console.error("❌ approveOrder error:", err);
    res.status(500).json({ message: "Lỗi khi duyệt đơn hàng", error: err.message });
  }
};

// Từ chối đơn hàng (Admin)
exports.rejectOrder = async (req, res) => {
  try {
    const { enrollment_ids, reason } = req.body;

    if (!enrollment_ids || !enrollment_ids.length) {
      return res.status(400).json({ message: "Thiếu thông tin enrollment" });
    }

    await pool.query(
      `UPDATE enrollments SET status = 'rejected', reject_reason = ? WHERE id IN (?)`,
      [reason || 'Không xác nhận được thanh toán', enrollment_ids]
    );

    res.json({ message: "Đã từ chối đơn hàng" });
  } catch (err) {
    console.error("❌ rejectOrder error:", err);
    res.status(500).json({ message: "Lỗi khi từ chối đơn hàng", error: err.message });
  }
};

// User nhập mã kích hoạt để active khóa học
exports.activateCourse = async (req, res) => {
  try {
    const { activation_code } = req.body;
    const userId = req.user?.sub || req.user?.id || req.body.user_id;

    if (!activation_code || !userId) {
      return res.status(400).json({ message: "Thiếu mã kích hoạt hoặc thông tin user" });
    }

    // Tìm enrollments với mã kích hoạt này thuộc về user
    const [enrollments] = await pool.query(
      `SELECT e.*, c.title as course_title 
       FROM enrollments e 
       JOIN courses c ON e.course_id = c.id
       WHERE e.activation_code = ? AND e.user_id = ? AND e.status = 'awaiting_activation'`,
      [activation_code.toUpperCase(), userId]
    );

    if (enrollments.length === 0) {
      return res.status(400).json({ message: "Mã kích hoạt không hợp lệ hoặc đã được sử dụng" });
    }

    // Kích hoạt tất cả khóa học với mã này
    const enrollmentIds = enrollments.map(e => e.id);
    await pool.query(
      `UPDATE enrollments SET status = 'active', activated_at = NOW() WHERE id IN (?)`,
      [enrollmentIds]
    );

    const courseNames = enrollments.map(e => e.course_title).join(', ');

    res.json({
      message: `Kích hoạt thành công ${enrollments.length} khóa học!`,
      courses: courseNames,
      activated_count: enrollments.length
    });
  } catch (err) {
    console.error("❌ activateCourse error:", err);
    res.status(500).json({ message: "Lỗi khi kích hoạt khóa học", error: err.message });
  }
};

// Lấy trạng thái đơn hàng của user
exports.getMyOrders = async (req, res) => {
  try {
    const userId = req.user?.sub || req.user?.id || req.query.user_id;

    if (!userId) {
      return res.status(401).json({ message: "Chưa đăng nhập" });
    }

    const [rows] = await pool.query(`
      SELECT 
        e.id,
        e.order_code,
        e.status,
        e.created_at,
        e.activated_at,
        c.id as course_id,
        c.title as course_title,
        c.cover_image,
        c.price
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      WHERE e.user_id = ?
      ORDER BY e.created_at DESC
    `, [userId]);

    res.json(rows);
  } catch (err) {
    console.error("❌ getMyOrders error:", err);
    res.status(500).json({ message: "Lỗi khi lấy danh sách đơn hàng", error: err.message });
  }
};

// ==========================================
// PURCHASE AND SEND CODE - Tự động gửi mã kích hoạt
// ==========================================

// Tạo mã kích hoạt ngẫu nhiên (8 ký tự)
function generateActivationCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Xác nhận thanh toán + Gửi mã kích hoạt tự động
exports.purchaseAndSendCode = async (req, res) => {
  try {
    const { user_id, courses, order_code, total_amount } = req.body;

    if (!user_id || !courses || !courses.length || !order_code) {
      return res.status(400).json({ message: "Thiếu thông tin đơn hàng" });
    }

    // Lấy thông tin user
    const [users] = await pool.query("SELECT * FROM users WHERE id = ?", [user_id]);
    if (!users.length) {
      return res.status(404).json({ message: "Không tìm thấy user" });
    }
    const user = users[0];

    // Tạo mã kích hoạt
    const activationCode = generateActivationCode();

    // Tạo enrollments với status = 'awaiting_activation'
    const enrollmentIds = [];
    const enrolledCourses = [];

    for (const course of courses) {
      // Kiểm tra đã đăng ký chưa
      const [existing] = await pool.query(
        "SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?",
        [user_id, course.id]
      );

      if (existing.length > 0) {
        // Nếu đã có enrollment active, bỏ qua
        if (['active', 'completed'].includes(existing[0].status)) {
          continue;
        }
        // Nếu pending/awaiting_activation, cập nhật
        await pool.query(
          `UPDATE enrollments SET status = 'awaiting_activation', activation_code = ?, order_code = ?, amount = ? WHERE id = ?`,
          [activationCode, order_code, course.price || 0, existing[0].id]
        );
        enrollmentIds.push(existing[0].id);
        enrolledCourses.push(course.title);
      } else {
        // Tạo enrollment mới
        const [result] = await pool.query(
          `INSERT INTO enrollments (user_id, course_id, status, order_code, activation_code, amount) 
           VALUES (?, ?, 'awaiting_activation', ?, ?, ?)`,
          [user_id, course.id, order_code, activationCode, course.price || 0]
        );
        enrollmentIds.push(result.insertId);
        enrolledCourses.push(course.title);
      }
    }

    if (enrollmentIds.length === 0) {
      return res.status(400).json({ message: "Bạn đã sở hữu tất cả các khóa học này rồi" });
    }

    // Gửi email mã kích hoạt
    let emailResult = { success: false };
    try {
      const emailService = require('../services/emailService');
      emailResult = await emailService.sendActivationCodeEmail(
        user.email,
        user.full_name,
        activationCode,
        order_code
      );
      console.log(`📧 Activation email sent to ${user.email}:`, emailResult);
    } catch (emailErr) {
      console.error("❌ Email error:", emailErr);
      // Vẫn tiếp tục dù gửi email lỗi
    }

    console.log(`🎉 Purchase complete: ${order_code} for user ${user_id}, code: ${activationCode}`);

    res.status(201).json({
      message: "Thanh toán thành công! Mã kích hoạt đã gửi qua email.",
      order_code,
      activation_code: activationCode,
      enrollments: enrollmentIds,
      courses: enrolledCourses.join(', '),
      email_sent: emailResult.success
    });
  } catch (err) {
    console.error("❌ purchaseAndSendCode error:", err);
    res.status(500).json({ message: "Lỗi khi xử lý thanh toán", error: err.message });
  }
};
