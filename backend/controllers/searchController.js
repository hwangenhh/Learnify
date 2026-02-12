/**
 * Semantic Search Controller
 * Tìm kiếm ngữ nghĩa sử dụng OpenAI Embeddings
 */

const { pool } = require("../db/connect");
const fs = require("fs");
const path = require("path");

// Import OpenAI từ app.js
let openai = null;
try {
    openai = require("../app");
} catch (e) {
    console.log("OpenAI not available for semantic search");
}

// Đường dẫn file lưu embeddings
const EMBEDDINGS_FILE = path.join(__dirname, "../data/course_embeddings.json");

// Đảm bảo thư mục data tồn tại
const dataDir = path.join(__dirname, "../data");
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

/**
 * Tính Cosine Similarity giữa 2 vector
 */
function cosineSimilarity(vecA, vecB) {
    if (!vecA || !vecB || vecA.length !== vecB.length) return 0;

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }

    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Tạo embedding cho một đoạn text
 */
async function createEmbedding(text) {
    if (!openai) {
        throw new Error("OpenAI not initialized");
    }

    const response = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input: text.substring(0, 8000), // Giới hạn input
    });

    return response.data[0].embedding;
}

/**
 * Đọc embeddings từ file
 */
function loadEmbeddings() {
    try {
        if (fs.existsSync(EMBEDDINGS_FILE)) {
            const data = fs.readFileSync(EMBEDDINGS_FILE, "utf-8");
            return JSON.parse(data);
        }
    } catch (e) {
        console.error("Error loading embeddings:", e.message);
    }
    return {};
}

/**
 * Lưu embeddings vào file
 */
function saveEmbeddings(embeddings) {
    try {
        fs.writeFileSync(EMBEDDINGS_FILE, JSON.stringify(embeddings, null, 2));
    } catch (e) {
        console.error("Error saving embeddings:", e.message);
    }
}

/**
 * API: Tạo/Cập nhật embeddings cho tất cả khóa học
 * POST /api/search/index
 */
exports.indexCourses = async (req, res) => {
    try {
        if (!openai) {
            return res.status(503).json({
                message: "OpenAI API không khả dụng. Vui lòng cấu hình OPENAI_API_KEY."
            });
        }

        // Lấy tất cả khóa học active
        const [courses] = await pool.execute(`
            SELECT id, title, description 
            FROM courses 
            WHERE status != 'deleted' AND status != 'rejected'
        `);

        if (courses.length === 0) {
            return res.json({ message: "Không có khóa học nào để index", indexed: 0 });
        }

        const embeddings = loadEmbeddings();
        let indexed = 0;

        for (const course of courses) {
            // Tạo text để embedding (kết hợp title + description)
            const text = `${course.title}. ${course.description || ''}`.trim();

            try {
                const embedding = await createEmbedding(text);
                embeddings[course.id] = {
                    title: course.title,
                    description: course.description,
                    embedding: embedding,
                    updatedAt: new Date().toISOString()
                };
                indexed++;
                console.log(`✅ Indexed course ${course.id}: ${course.title}`);
            } catch (e) {
                console.error(`❌ Error indexing course ${course.id}:`, e.message);
            }

            // Delay để tránh rate limit
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        saveEmbeddings(embeddings);

        res.json({
            message: `Đã index ${indexed}/${courses.length} khóa học`,
            indexed,
            total: courses.length
        });
    } catch (err) {
        console.error("Index courses error:", err);
        res.status(500).json({ message: "Lỗi index khóa học", error: err.message });
    }
};

/**
 * API: Tìm kiếm ngữ nghĩa
 * GET /api/search/semantic?q=query
 */
exports.semanticSearch = async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || q.trim().length < 2) {
            return res.status(400).json({ message: "Query quá ngắn" });
        }

        if (!openai) {
            // Fallback về tìm kiếm từ khóa thông thường
            console.log("OpenAI not available, falling back to keyword search");
            return exports.keywordSearch(req, res);
        }

        // Load embeddings đã lưu
        const embeddings = loadEmbeddings();
        const courseIds = Object.keys(embeddings);

        if (courseIds.length === 0) {
            console.log("No embeddings found, falling back to keyword search");
            return exports.keywordSearch(req, res);
        }

        // Tạo embedding cho query
        const queryEmbedding = await createEmbedding(q);

        // Tính similarity với tất cả khóa học
        const results = [];
        for (const courseId of courseIds) {
            const courseData = embeddings[courseId];
            const similarity = cosineSimilarity(queryEmbedding, courseData.embedding);

            if (similarity > 0.3) { // Threshold
                results.push({
                    id: parseInt(courseId),
                    title: courseData.title,
                    description: courseData.description,
                    similarity: similarity
                });
            }
        }

        // Sắp xếp theo similarity giảm dần
        results.sort((a, b) => b.similarity - a.similarity);

        // Lấy thêm thông tin từ database cho top results
        const topResults = results.slice(0, 10);

        if (topResults.length > 0) {
            const ids = topResults.map(r => r.id);
            const [courses] = await pool.execute(`
                SELECT c.*, 
                       u.full_name as teacher_name,
                       (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) as student_count
                FROM courses c
                LEFT JOIN users u ON c.teacher_id = u.id
                WHERE c.id IN (${ids.join(',')})
            `);

            // Merge similarity scores
            const courseMap = {};
            courses.forEach(c => courseMap[c.id] = c);

            const finalResults = topResults
                .filter(r => courseMap[r.id])
                .map(r => ({
                    ...courseMap[r.id],
                    similarity_score: (r.similarity * 100).toFixed(1) + '%'
                }));

            return res.json({
                type: 'semantic',
                query: q,
                results: finalResults,
                total: finalResults.length
            });
        }

        // Không có kết quả semantic, fallback về keyword
        return exports.keywordSearch(req, res);

    } catch (err) {
        console.error("Semantic search error:", err);
        // Fallback về keyword search khi có lỗi
        return exports.keywordSearch(req, res);
    }
};

/**
 * API: Tìm kiếm từ khóa (fallback)
 * GET /api/search/keyword?q=query
 */
exports.keywordSearch = async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || q.trim().length < 2) {
            return res.status(400).json({ message: "Query quá ngắn" });
        }

        const searchTerm = `%${q.trim()}%`;

        const [courses] = await pool.execute(`
            SELECT c.*, 
                   u.full_name as teacher_name,
                   (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) as student_count
            FROM courses c
            LEFT JOIN users u ON c.teacher_id = u.id
            WHERE c.status != 'deleted' 
              AND c.status != 'rejected'
              AND (c.title LIKE ? OR c.description LIKE ?)
            ORDER BY 
                CASE 
                    WHEN c.title LIKE ? THEN 1
                    ELSE 2
                END,
                c.created_at DESC
            LIMIT 20
        `, [searchTerm, searchTerm, searchTerm]);

        res.json({
            type: 'keyword',
            query: q,
            results: courses,
            total: courses.length
        });
    } catch (err) {
        console.error("Keyword search error:", err);
        res.status(500).json({ message: "Lỗi tìm kiếm", error: err.message });
    }
};

/**
 * API: Lấy trạng thái index
 * GET /api/search/status
 */
exports.getIndexStatus = async (req, res) => {
    try {
        const embeddings = loadEmbeddings();
        const indexedCount = Object.keys(embeddings).length;

        const [courses] = await pool.execute(`
            SELECT COUNT(*) as total FROM courses 
            WHERE status != 'deleted' AND status != 'rejected'
        `);

        res.json({
            indexed: indexedCount,
            total: courses[0].total,
            lastUpdated: indexedCount > 0
                ? Object.values(embeddings)[0]?.updatedAt
                : null,
            openaiAvailable: !!openai
        });
    } catch (err) {
        res.status(500).json({ message: "Lỗi", error: err.message });
    }
};
