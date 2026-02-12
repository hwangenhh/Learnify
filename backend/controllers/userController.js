const userModel = require("../models/userModel");
const bcrypt = require("bcryptjs");

// Số vòng salt cho bcrypt
const SALT_ROUNDS = 10;

exports.listTeachers = async (req, res) => {
    try {
        const teachers = await userModel.getTeachersWithCourses();

        // Format lại dữ liệu cho đẹp
        const formatted = teachers.map(t => {
            const titles = t.course_titles ? t.course_titles.split('|||') : [];
            const ids = t.course_ids ? t.course_ids.split('|||') : [];

            const courses = titles.map((title, index) => ({
                id: ids[index],
                title: title
            }));

            return {
                id: t.id,
                full_name: t.full_name,
                email: t.email, // Có thể ẩn email nếu muốn bảo mật
                avatar: t.avatar,
                bio: t.bio,
                total_courses: t.total_courses,
                courses: courses
            };
        });

        res.json(formatted);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi lấy danh sách giảng viên" });
    }
};
exports.listAllUsers = async (req, res) => {
    try {
        const users = await userModel.getAllUsers();
        res.json(users);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi lấy danh sách người dùng" });
    }
};

exports.toggleStatus = async (req, res) => {
    try {
        const { userId, status } = req.body;
        if (!userId || !status) {
            return res.status(400).json({ message: "Thiếu thông tin người dùng hoặc trạng thái" });
        }
        await userModel.updateUserStatus(userId, status);
        res.json({ message: `Đã cập nhật trạng thái người dùng sang ${status}` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi cập nhật trạng thái người dùng" });
    }
};

// Lấy thông tin cá nhân
exports.getProfile = async (req, res) => {
    try {
        const userId = req.user.sub || req.user.id;
        const user = await userModel.getUserProfile(userId);
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json(user);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi lấy thông tin cá nhân" });
    }
};

// Cập nhật thông tin cá nhân
exports.updateProfile = async (req, res) => {
    try {
        const userId = req.user.sub || req.user.id;
        const { full_name, bio, avatar } = req.body;

        await userModel.updateProfile(userId, { full_name, bio, avatar });

        // Trả về thông tin mới
        const updatedUser = await userModel.getUserProfile(userId);
        res.json(updatedUser);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi cập nhật thông tin" });
    }
};

// Đổi mật khẩu
exports.changePassword = async (req, res) => {
    try {
        const userId = req.user.sub || req.user.id;
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: "Vui lòng nhập đầy đủ mật khẩu" });
        }

        // 1. Kiểm tra mật khẩu cũ bằng bcrypt
        const userSecret = await userModel.getUserSecrets(userId);
        if (!userSecret) {
            return res.status(400).json({ message: "Không tìm thấy thông tin người dùng" });
        }

        const isValidPassword = await bcrypt.compare(currentPassword, userSecret.password);
        if (!isValidPassword) {
            return res.status(400).json({ message: "Mật khẩu hiện tại không đúng" });
        }

        // 2. Hash mật khẩu mới trước khi lưu
        const hashedNewPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
        await userModel.updateUserPassword(userId, hashedNewPassword);

        res.json({ message: "Đổi mật khẩu thành công" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi đổi mật khẩu" });
    }
};
// --- Admin CRUD ---
exports.createUser = async (req, res) => {
    try {
        const { full_name, email, password, role } = req.body;
        if (!full_name || !email || !password || !role) {
            return res.status(400).json({ message: "Vui lòng nhập đầy đủ thông tin" });
        }

        const existingUser = await userModel.findByEmail(email);
        if (existingUser) {
            return res.status(400).json({ message: "Email đã tồn tại" });
        }

        // Hash mật khẩu trước khi lưu
        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
        const userId = await userModel.createUser({ fullName: full_name, email, password: hashedPassword, role });
        res.status(201).json({ message: "Tạo tài khoản thành công", userId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi tạo tài khoản" });
    }
};

exports.updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { full_name, email, role, status, password } = req.body;

        // Nếu có password mới thì hash nó
        let updateData = { full_name, email, role, status };
        if (password) {
            updateData.password = await bcrypt.hash(password, SALT_ROUNDS);
        }

        await userModel.updateUserById(id, updateData);
        res.json({ message: "Cập nhật thành công" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi cập nhật tài khoản" });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        await userModel.deleteUserById(id);
        res.json({ message: "Đã xóa tài khoản" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi xóa tài khoản" });
    }
};
