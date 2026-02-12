const { pool } = require('../db/connect');

// Lấy danh sách đánh giá của khóa học
exports.getReviewsByCourse = async (req, res) => {
    try {
        const courseId = req.params.courseId;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        // Lấy reviews kèm thông tin user
        const [reviews] = await pool.execute(`
            SELECT 
                r.id,
                r.rating,
                r.comment,
                r.created_at,
                u.id as user_id,
                u.full_name,
                u.email
            FROM reviews r
            JOIN users u ON r.user_id = u.id
            WHERE r.course_id = ?
            ORDER BY r.created_at DESC
            LIMIT ? OFFSET ?
        `, [courseId, limit, offset]);

        // Đếm tổng số reviews
        const [countResult] = await pool.execute(
            'SELECT COUNT(*) as total FROM reviews WHERE course_id = ?',
            [courseId]
        );
        const total = countResult[0].total;

        // Tính rating trung bình
        const [avgResult] = await pool.execute(
            'SELECT AVG(rating) as avg_rating FROM reviews WHERE course_id = ?',
            [courseId]
        );
        const avgRating = avgResult[0].avg_rating || 0;

        // Thống kê theo số sao
        const [statsResult] = await pool.execute(`
            SELECT rating, COUNT(*) as count 
            FROM reviews 
            WHERE course_id = ? 
            GROUP BY rating 
            ORDER BY rating DESC
        `, [courseId]);

        res.json({
            reviews,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            },
            stats: {
                avgRating: parseFloat(avgRating).toFixed(1),
                totalReviews: total,
                byRating: statsResult
            }
        });
    } catch (err) {
        console.error('Error getting reviews:', err);
        res.status(500).json({ message: 'Lỗi server' });
    }
};

// Tạo đánh giá mới
exports.createReview = async (req, res) => {
    try {
        const courseId = req.params.courseId;
        const userId = req.user.sub;
        const { rating, comment } = req.body;

        // Validate
        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ message: 'Rating phải từ 1-5 sao' });
        }

        // Kiểm tra user đã enroll khóa học chưa (chỉ học viên mới được đánh giá)
        const [enrollment] = await pool.execute(
            "SELECT id FROM enrollments WHERE user_id = ? AND course_id = ? AND status IN ('active', 'completed')",
            [userId, courseId]
        );

        if (enrollment.length === 0) {
            return res.status(403).json({ message: 'Bạn cần tham gia khóa học để đánh giá' });
        }

        // Kiểm tra đã đánh giá chưa
        const [existing] = await pool.execute(
            'SELECT id FROM reviews WHERE user_id = ? AND course_id = ?',
            [userId, courseId]
        );

        if (existing.length > 0) {
            // Update review hiện có
            await pool.execute(
                'UPDATE reviews SET rating = ?, comment = ?, updated_at = NOW() WHERE user_id = ? AND course_id = ?',
                [rating, comment || '', userId, courseId]
            );
            return res.json({ message: 'Đã cập nhật đánh giá', updated: true });
        }

        // Tạo review mới
        await pool.execute(
            'INSERT INTO reviews (course_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
            [courseId, userId, rating, comment || '']
        );

        res.status(201).json({ message: 'Đánh giá thành công!', created: true });
    } catch (err) {
        console.error('Error creating review:', err);
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Bạn đã đánh giá khóa học này rồi' });
        }
        res.status(500).json({ message: 'Lỗi server' });
    }
};

// Xóa đánh giá (chỉ user tự xóa của mình hoặc admin)
exports.deleteReview = async (req, res) => {
    try {
        const reviewId = req.params.reviewId;
        const userId = req.user.sub;
        const userRole = req.user.role;

        // Kiểm tra review tồn tại và thuộc về user
        const [review] = await pool.execute(
            'SELECT id, user_id FROM reviews WHERE id = ?',
            [reviewId]
        );

        if (review.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy đánh giá' });
        }

        // Chỉ cho phép xóa nếu là chủ review hoặc admin
        if (review[0].user_id !== userId && userRole !== 'admin') {
            return res.status(403).json({ message: 'Không có quyền xóa đánh giá này' });
        }

        await pool.execute('DELETE FROM reviews WHERE id = ?', [reviewId]);
        res.json({ message: 'Đã xóa đánh giá' });
    } catch (err) {
        console.error('Error deleting review:', err);
        res.status(500).json({ message: 'Lỗi server' });
    }
};

// Lấy đánh giá của user cho 1 khóa học cụ thể
exports.getUserReview = async (req, res) => {
    try {
        const courseId = req.params.courseId;
        const userId = req.user.sub;

        const [review] = await pool.execute(
            'SELECT id, rating, comment, created_at FROM reviews WHERE user_id = ? AND course_id = ?',
            [userId, courseId]
        );

        if (review.length === 0) {
            return res.json({ hasReview: false });
        }

        res.json({ hasReview: true, review: review[0] });
    } catch (err) {
        console.error('Error getting user review:', err);
        res.status(500).json({ message: 'Lỗi server' });
    }
};
