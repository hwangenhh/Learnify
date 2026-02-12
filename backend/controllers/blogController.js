const Blog = require("../models/blogModel");

exports.listPosts = async (req, res) => {
    try {
        const posts = await Blog.getAll();
        res.json(posts);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi lấy danh sách bài viết" });
    }
};

exports.createPost = async (req, res) => {
    try {
        const post = { ...req.body, author_id: req.user.sub };
        await Blog.create(post);
        res.json({ message: "Đã tạo bài viết mới" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi tạo bài viết" });
    }
};

exports.updatePost = async (req, res) => {
    try {
        const { id } = req.body;
        await Blog.update(id, req.body);
        res.json({ message: "Đã cập nhật bài viết" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi cập nhật bài viết" });
    }
};

exports.deletePost = async (req, res) => {
    try {
        const { id } = req.params;
        await Blog.delete(id);
        res.json({ message: "Đã xóa bài viết" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi xóa bài viết" });
    }
};

// Duyệt hoặc ẩn bài viết (Admin)
exports.moderatePost = async (req, res) => {
    try {
        const { id, status } = req.body;

        if (!id || !status) {
            return res.status(400).json({ message: "Thiếu thông tin ID hoặc trạng thái" });
        }

        if (!['published', 'draft'].includes(status)) {
            return res.status(400).json({ message: "Trạng thái không hợp lệ" });
        }

        await Blog.updateStatus(id, status);

        const action = status === 'published' ? 'duyệt' : 'ẩn';
        res.json({ message: `Đã ${action} bài viết thành công` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi cập nhật trạng thái bài viết" });
    }
};
