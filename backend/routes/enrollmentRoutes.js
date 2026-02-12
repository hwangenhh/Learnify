const express = require("express");
const router = express.Router();
const enrollmentController = require("../controllers/enrollmentController");
const { authRequired } = require("../middleware/authMiddleware");

// ==========================================
// PAYMENT CONFIRMATION FLOW (New)
// ==========================================

// Tạo đơn hàng pending (khi user xác nhận đã chuyển khoản)
router.post("/create-pending-order", enrollmentController.createPendingOrder);

// Xác nhận thanh toán + Gửi mã kích hoạt tự động (Luồng đơn giản)
router.post("/purchase-and-send-code", enrollmentController.purchaseAndSendCode);

// Lấy danh sách đơn hàng pending (Admin only)
router.get("/pending-orders", authRequired, enrollmentController.getPendingOrders);

// Duyệt đơn hàng và gửi mã kích hoạt (Admin only)
router.post("/approve-order", authRequired, enrollmentController.approveOrder);

// Từ chối đơn hàng (Admin only)
router.post("/reject-order", authRequired, enrollmentController.rejectOrder);

// User nhập mã kích hoạt để active khóa học
router.post("/activate", authRequired, enrollmentController.activateCourse);

// Lấy danh sách đơn hàng của user
router.get("/my-orders", authRequired, enrollmentController.getMyOrders);

// ==========================================
// EXISTING ROUTES
// ==========================================

// Teacher routes - Duyệt học viên thủ công 
router.get("/pending", authRequired, enrollmentController.getPendingEnrollments);
router.post("/approve", authRequired, enrollmentController.approveEnrollment);

// Kiểm tra user đã đăng ký khóa học chưa
router.get("/check/:userId/:courseId", enrollmentController.checkEnrollment);

// Lấy khóa học của user hiện tại
router.get("/my", enrollmentController.getMyEnrollments);

// Đăng ký khóa học (miễn phí)
router.post("/", enrollmentController.createEnrollment);

// Mua khóa học (có phí) - Legacy, vẫn giữ để tương thích
router.post("/purchase", enrollmentController.purchaseCourse);

// Lấy danh sách đăng ký (có thể lọc theo ?user_id=)
router.get("/", enrollmentController.listEnrollments);

// Lấy danh sách đăng ký theo course
router.get("/course/:courseId", enrollmentController.getByCourse);

module.exports = router;
