/* js/course-detail.js */
const API_BASE_URL = 'http://localhost:3000/api';
let currentCourse = null;
let currentLessonId = null;
let isEnrolled = false; // User đã đăng ký/thanh toán khóa học chưa
let isPaidCourse = false; // Khóa học có phí không
let lessonProgress = {}; // Lưu trạng thái hoàn thành của từng bài học

// ==========================================
// 1. Initialization
// ==========================================
(function () {
    document.addEventListener('DOMContentLoaded', async () => {
        const urlParams = new URLSearchParams(window.location.search);
        const courseId = urlParams.get('id');

        if (!courseId) return; // Silent fail

        await fetchCourseDetail(courseId);
        checkTeacherRoleAndShowControls();
    });
})();

function checkTeacherRoleAndShowControls() {
    const check = () => {
        // Kiểm tra từ window.Auth hoặc trực tiếp từ localStorage
        let user = null;
        if (window.Auth && window.Auth.getCurrentUser) {
            user = window.Auth.getCurrentUser();
        }
        if (!user) {
            try {
                user = JSON.parse(localStorage.getItem('user') || 'null');
            } catch (e) { }
        }

        if (user && (['teacher', 'admin'].includes(user.role))) {
            document.querySelectorAll('.teacher-only').forEach(el => {
                el.style.setProperty('display', 'flex', 'important');
                el.classList.remove('hidden');
            });
        }
    };
    // Gọi ngay và gọi lại sau 500ms để đảm bảo
    check();
    setTimeout(check, 500);
}

// ==========================================
// 2. Fetch & Render
// ==========================================
async function fetchCourseDetail(id) {
    try {
        const res = await fetch(`${API_BASE_URL}/courses/${id}/detail`);
        if (!res.ok) throw new Error('Không thể tải chi tiết khóa học.');

        const data = await res.json();
        currentCourse = data;

        // Kiểm tra khóa học có phí không
        isPaidCourse = data.price && data.price > 0;

        // Kiểm tra user đã đăng ký chưa
        await checkEnrollmentStatus(data.id);

        renderCourseInfo(data);
        renderCurriculum(data.lessons || []);

        // Load progress if enrolled
        if (isEnrolled) {
            await loadLessonProgress(data.id);
            // Tự động mở bài học đang học dở
            await loadLastLessonPosition(data.id);
        } else {
            // Nếu chưa đăng ký, mở bài đầu tiên (nếu có)
            if (data.lessons && data.lessons.length > 0) {
                // Tìm bài đầu tiên
                const first = data.lessons[0]; // Đã sort ở server rồi
                playLesson(first.id);
            }
        }

        // Load additional sections
        if (typeof loadQuizzes === 'function') loadQuizzes(data.id);
        if (typeof loadQA === 'function') loadQA(data.id);

    } catch (err) {
        console.error(err);
    }
}

// Lưu vị trí bài học hiện tại (Silent background save)
async function saveLastLesson(courseId, lessonId) {
    if (!isEnrolled) return;
    try {
        const token = localStorage.getItem('token');
        if (!token) return;

        // Fire and forget (không cần await)
        fetch(`${API_BASE_URL}/progress/last-lesson`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ courseId, lessonId })
        }).catch(e => console.error('Error saving progress:', e));
    } catch (e) { }
}

// Tải bài học lần trước đang xem
async function loadLastLessonPosition(courseId) {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const res = await fetch(`${API_BASE_URL}/progress/last-lesson/${courseId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.ok) {
            const data = await res.json();
            if (data.lastLessonId) {
                console.log("Resuming lesson:", data.lessonTitle);
                // Tìm lesson object để render đúng
                playLesson(data.lastLessonId);

                // Scroll tới bài học đó trong danh sách
                setTimeout(() => {
                    const el = document.getElementById(`lesson-${data.lastLessonId}`);
                    if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        // Mở chapter chứa bài học này
                        const details = el.closest('details');
                        if (details) details.open = true;
                    }
                }, 500);
            }
        }
    } catch (e) {
        console.error('Error loading last position', e);
        // Fallback: play first lesson if error
        if (currentCourse?.lessons?.length) playLesson(currentCourse.lessons[0].id);
    }
}

// Load tiến độ bài học (chi tiết bao gồm video % và quiz status)
async function loadLessonProgress(courseId) {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const res = await fetch(`${API_BASE_URL}/progress/course/${courseId}/detailed`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const data = await res.json();
            lessonProgress = {};
            window.detailedProgress = {}; // Lưu chi tiết tiến độ

            (data.lessons || []).forEach(lp => {
                lessonProgress[lp.lesson_id] = lp.completed === 1;
                window.detailedProgress[lp.lesson_id] = {
                    completed: lp.completed === 1,
                    videoProgress: lp.video_progress || 0,
                    quizAttempts: lp.quiz_attempts || 0,
                    quizPassed: lp.quiz_passed || false,
                    quizBestScore: lp.quiz_best_score || 0,
                    status: lp.status
                };
            });

            // Update UI
            updateProgressUI();
        }
    } catch (err) {
        console.error('Error loading progress:', err);
    }
}

function updateProgressUI() {
    Object.keys(lessonProgress).forEach(lessonId => {
        const checkbox = document.getElementById(`progress-check-${lessonId}`);
        const lessonEl = document.getElementById(`lesson-${lessonId}`);
        const detail = window.detailedProgress?.[lessonId];

        if (checkbox) {
            checkbox.checked = lessonProgress[lessonId];
        }

        if (lessonEl) {
            // Cập nhật class completed
            if (lessonProgress[lessonId]) {
                lessonEl.classList.add('completed');
            }

            // Thêm badge hiển thị trạng thái chi tiết
            let existingBadge = lessonEl.querySelector('.progress-badge');
            if (existingBadge) existingBadge.remove();

            if (detail) {
                let badgeHTML = '';

                if (detail.completed) {
                    badgeHTML = '<span class="progress-badge completed-badge">✅ Hoàn thành</span>';
                } else if (detail.quizAttempts > 0) {
                    if (detail.quizPassed) {
                        badgeHTML = `<span class="progress-badge quiz-passed-badge">🏆 Đạt ${detail.quizBestScore}%</span>`;
                    } else {
                        badgeHTML = `<span class="progress-badge quiz-failed-badge">📝 ${detail.quizBestScore}% (chưa đạt)</span>`;
                    }
                } else if (detail.videoProgress > 0 && detail.videoProgress < 90) {
                    badgeHTML = `<span class="progress-badge video-progress-badge">▶️ ${detail.videoProgress}%</span>`;
                }

                if (badgeHTML) {
                    const actionsDiv = lessonEl.querySelector('.lesson-actions') || lessonEl.querySelector('.lesson-info');
                    if (actionsDiv) {
                        actionsDiv.insertAdjacentHTML('beforebegin', badgeHTML);
                    }
                }
            }
        }
    });
}


// Kiểm tra trạng thái đăng ký
async function checkEnrollmentStatus(courseId) {
    try {
        // Kiểm tra role - teacher/admin xem được tất cả
        let userRole = 'student';
        try {
            const user = JSON.parse(localStorage.getItem('user') || 'null');
            if (user && user.role) {
                userRole = user.role;
            }
        } catch (e) { }

        if (userRole === 'teacher' || userRole === 'admin') {
            isEnrolled = true; // Teacher/Admin không bị khóa
            return;
        }

        const userId = localStorage.getItem('user_id');
        if (!userId) {
            isEnrolled = false;
            return;
        }

        const res = await fetch(`${API_BASE_URL}/enrollments/check/${userId}/${courseId}`);
        if (res.ok) {
            const data = await res.json();
            isEnrolled = data.enrolled;
        }
    } catch (err) {
        console.error('Error checking enrollment:', err);
        isEnrolled = false;
    }
}

function renderCourseInfo(course) {
    document.title = `${course.title} | Learnify`;
    const safeText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt || ''; };

    safeText('course-title', course.title);
    safeText('course-subtitle', course.description ? course.description.substring(0, 100) + '...' : '');
    safeText('course-desc', course.description);

    const priceEl = document.getElementById('course-price');
    if (priceEl) priceEl.textContent = (!course.price || course.price == 0) ? 'Miễn phí' : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(course.price);

    const thumbEl = document.getElementById('course-thumb');
    if (thumbEl && course.cover_image) {
        thumbEl.src = course.cover_image;
        thumbEl.style.display = 'block';
    }

    // Stats
    safeText('course-students', course.students || 0);
    safeText('course-duration', (course.duration_hours || 0) + ' giờ');

    // Bind Actions
    const btnAdd = document.getElementById('btn-add');
    if (btnAdd) btnAdd.onclick = addToCartAndCheckout;

    const btnBuy = document.getElementById('btn-buy');
    if (btnBuy) btnBuy.onclick = addToCartAndCheckout;

    const btnContinue = document.getElementById('btn-continue');
    if (btnContinue) btnContinue.onclick = playNextLesson;
}

function renderCurriculum(lessons) {
    const container = document.getElementById('curriculum');
    if (!container) return;
    container.innerHTML = '';

    // Controls: Add Lesson / Add Quiz
    const addBtnHTML = `
        <div class="teacher-only" style="display:none; gap: 10px; margin-bottom: 20px;">
            <button class="btn-soft" onclick="openAddLessonModal()" style="font-weight:600">+ Thêm bài học</button>
        </div>
    `;
    container.insertAdjacentHTML('beforeend', addBtnHTML);

    if (!lessons || lessons.length === 0) {
        container.insertAdjacentHTML('beforeend', '<p class="muted">Chưa có nội dung.</p>');
        return;
    }

    // Grouping by Chapter
    const groups = {};
    let chapterOrder = [];

    lessons.forEach(l => {
        // Fallback chapter title
        const ch = l.chapter_title || 'Chương 1: Mở đầu';
        if (!groups[ch]) {
            groups[ch] = [];
            chapterOrder.push(ch);
        }
        groups[ch].push(l);
    });

    // Custom Sort: Extract numbers to sort "Chương 1" < "Chương 2" < "Chương 10"
    chapterOrder.sort((a, b) => {
        const getNum = s => {
            const m = s.match(/([0-9]+)/);
            return m ? parseInt(m[0], 10) : 9999;
        };
        const nA = getNum(a);
        const nB = getNum(b);
        if (nA !== nB) return nA - nB;
        return a.localeCompare(b);
    });

    // Render Groups
    chapterOrder.forEach((ch, idx) => {
        const isOpen = idx === 0 ? 'open' : ''; // Open first chapter by default
        const listItems = groups[ch].map(l => createLessonItemHTML(l)).join('');

        const html = `
        <details ${isOpen} style="margin-bottom:12px; border:1px solid #eee; border-radius:8px; overflow:hidden;">
            <summary style="font-weight:700; cursor:pointer; padding:12px 16px; background:#f9fafb;">
                ${ch} <span style="font-weight:400; color:#666; font-size:0.9em; margin-left:8px;">(${groups[ch].length} bài)</span>
            </summary>
            <div class="panel" style="background:#fff;">
                ${listItems}
            </div>
        </details>
        `;
        container.insertAdjacentHTML('beforeend', html);
    });

    checkTeacherRoleAndShowControls();
}

function createLessonItemHTML(lesson) {
    const icon = lesson.type === 'quiz' ? 'fi-rr-puzzle-piece' : (lesson.type === 'text' ? 'fi-rr-file' : 'fi-rr-play-circle');
    const color = lesson.type === 'quiz' ? '#f59e0b' : '#666';
    const isQuiz = lesson.type === 'quiz';

    // Kiểm tra xem bài học có bị khóa không
    const isLocked = isPaidCourse && !isEnrolled;
    const lockIcon = isLocked ? '<i class="fi fi-rr-lock" style="color:#9ca3af; margin-left:8px;" title="Cần mua khóa học để xem"></i>' : '';
    const lockedStyle = isLocked ? 'opacity: 0.6;' : '';
    const cursorStyle = isLocked ? 'cursor: not-allowed;' : 'cursor:pointer;';

    // Checkbox hoàn thành (chỉ hiện khi đã enroll)
    const progressCheckbox = isEnrolled && !isLocked ? `
        <input type="checkbox" id="progress-check-${lesson.id}" 
               onclick="event.stopPropagation(); toggleLessonComplete(${lesson.id}, ${currentCourse?.id || 0})" 
               style="width:18px; height:18px; cursor:pointer; accent-color: #22c55e;"
               title="Đánh dấu hoàn thành">
    ` : '';

    return `
    <div class="lesson ${isLocked ? 'locked' : ''}" id="lesson-${lesson.id}" onclick="playLesson(${lesson.id})" 
         style="${cursorStyle} padding:12px 16px; border-top:1px solid #f3f4f6; display:flex; align-items:center; justify-content:space-between; transition:background 0.2s; ${lockedStyle}">
       <div class="lesson-info" style="display: flex; align-items: center; gap: 12px;">
          ${progressCheckbox}
          <i class="fi ${icon}" style="color:${color}; font-size:18px;"></i>
          <span class="lesson-title" style="font-size:14px; font-weight:500; color:#1f2937;">${lesson.title}</span>
          ${isQuiz ? '<span class="teacher-badge" style="background:#fffbeb; color:#d97706;">Quiz</span>' : ''}
          ${lockIcon}
       </div>
       <div class="lesson-actions teacher-only" style="display:none; gap: 8px;" onclick="event.stopPropagation()">
          <button class="btn-icon-small" onclick="openEditLessonModal(${lesson.id})" title="Sửa" style="background:none; border:none; cursor:pointer; color:#6b7280;"><i class="fi fi-rr-edit"></i></button>
          <button class="btn-icon-small" onclick="deleteLesson(${lesson.id})" title="Xóa" style="background:none; border:none; cursor:pointer; color:#ef4444;"><i class="fi fi-rr-trash"></i></button>
       </div>
    </div>
    `;
}

// Toggle hoàn thành bài học
window.toggleLessonComplete = async function (lessonId, courseId) {
    const checkbox = document.getElementById(`progress-check-${lessonId}`);
    const isCompleted = checkbox?.checked;
    const token = localStorage.getItem('token');

    if (!token) {
        alert('Vui lòng đăng nhập để lưu tiến độ');
        if (checkbox) checkbox.checked = !isCompleted;
        return;
    }

    try {
        const endpoint = isCompleted ? '/progress/complete' : '/progress/incomplete';
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ lessonId, courseId })
        });

        if (res.ok) {
            lessonProgress[lessonId] = isCompleted;
            const lessonEl = document.getElementById(`lesson-${lessonId}`);
            if (lessonEl) {
                if (isCompleted) {
                    lessonEl.classList.add('completed');
                    showToast('✅ Đã hoàn thành bài học');
                } else {
                    lessonEl.classList.remove('completed');
                }
            }
        } else {
            if (checkbox) checkbox.checked = !isCompleted;
        }
    } catch (err) {
        console.error('Error toggling progress:', err);
        if (checkbox) checkbox.checked = !isCompleted;
    }
};

// Play Logic
window.playLesson = function (id) {
    if (!currentCourse || !currentCourse.lessons) return;
    const lesson = currentCourse.lessons.find(l => l.id == id);
    if (!lesson) return;

    // Kiểm tra nếu khóa học có phí và chưa đăng ký
    if (isPaidCourse && !isEnrolled) {
        showPurchasePrompt();
        return;
    }

    // Lưu lesson hiện tại
    currentLessonId = id;

    // --- HANDLE DOWNLOAD BUTTON ---
    const btnDownload = document.getElementById('btn-download');
    if (btnDownload) {
        // Check if ANY lesson has materials
        const hasAnyMaterial = currentCourse.lessons && currentCourse.lessons.some(l => l.materials_url);

        if (hasAnyMaterial) {
            btnDownload.onclick = openMaterialModal; // Open modal
            btnDownload.disabled = false;
            btnDownload.title = "Tải tài liệu khóa học";
            btnDownload.style.opacity = '1';
            btnDownload.style.cursor = 'pointer';
        } else {
            btnDownload.onclick = () => showToast('ℹ️ Khóa học chưa có tài liệu nào.', true);
        }
    }

    // Lưu vị trí học lên server (để lần sau vào tiếp tục)
    saveLastLesson(currentCourse.id, id);

    // Highlight UI
    document.querySelectorAll('.lesson').forEach(el => {
        el.style.background = 'transparent';
    });
    const activeEl = document.getElementById(`lesson-${id}`);
    if (activeEl) activeEl.style.background = '#e0f2fe';

    const player = document.getElementById('player');
    player.style.background = '#000'; // Reset background

    // Clear action area
    const actionArea = document.getElementById('lesson-action-area');
    if (actionArea) actionArea.innerHTML = '';

    // Kiểm tra đã hoàn thành chưa
    const isAlreadyCompleted = lessonProgress[id];
    const markButton = isAlreadyCompleted ? '' : `
        <div style="text-align: center;">
            <button class="btn-primary" onclick="markVideoWatched(${id}, ${currentCourse.id})" 
                    style="padding: 10px 24px; font-size: 0.9rem; width:100%">
                ✅ Đánh dấu đã xem xong
            </button>
        </div>
    `;

    if (lesson.type === 'video') {
        const videoUrl = getYouTubeEmbedUrl(lesson.video_url);
        if (videoUrl) {
            player.innerHTML = `
                <iframe width="100%" height="100%" src="${videoUrl}" frameborder="0" allowfullscreen style="border-radius:10px;"></iframe>
            `;
            if (isEnrolled && actionArea) actionArea.innerHTML = markButton;
        } else {
            player.innerHTML = `<div style="padding:40px; text-align:center; color:#fff; height:100%; display:grid; place-items:center;">Video không khả dụng</div>`;
        }
    } else if (lesson.type === 'quiz') {
        player.style.background = '#f8fafc';
        const quizId = lesson.quiz_id || null;
        const quizStatus = window.detailedProgress?.[id];
        const quizStatusHTML = quizStatus?.quizAttempts > 0
            ? `<p style="color: ${quizStatus.quizPassed ? '#22c55e' : '#ef4444'}; margin-bottom: 16px;">
                 ${quizStatus.quizPassed ? '🏆 Đã đạt' : '📝 Chưa đạt'} - Điểm cao nhất: ${quizStatus.quizBestScore}%
               </p>`
            : '';

        player.innerHTML = `
            <div style="padding:40px; text-align:center; height:100%; display:flex; flex-direction:column; justify-content:center; align-items:center; border-radius:8px; color:#1f2937;">
                <h2 style="margin-bottom:10px">${lesson.title}</h2>
                <div style="font-size:48px; margin-bottom:16px;">🧩</div>
                ${quizStatusHTML}
                <p class="muted" style="margin-bottom:24px; max-width:600px;">${lesson.content || 'Bài kiểm tra trắc nghiệm.'}</p>
                <button class="btn-primary" onclick="openQuizFromLesson(${lesson.id})">
                    ${quizStatus?.quizAttempts > 0 ? '🔄 Làm lại' : '▶️ Bắt đầu ngay'}
                </button>
            </div>`;
    } else {
        player.style.background = '#fff';
        player.innerHTML = `
            <div style="padding:32px; height:100%; overflow:auto; color:#374151;">
                <h2 style="margin-top:0">${lesson.title}</h2>
                <div style="line-height:1.6; font-size:16px;">${lesson.content || '(Chưa có nội dung)'}</div>
                ${isEnrolled ? markButton : ''}
            </div>`;
    }
}

// Đánh dấu video đã xem (100%)
window.markVideoWatched = async function (lessonId, courseId) {
    const token = localStorage.getItem('token');
    if (!token) {
        alert('Vui lòng đăng nhập để lưu tiến độ');
        return;
    }

    try {
        const res = await fetch(`${API_BASE_URL}/progress/video-progress`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                lessonId,
                courseId,
                videoProgress: 100,
                videoDuration: 0
            })
        });

        if (res.ok) {
            const data = await res.json();
            lessonProgress[lessonId] = data.autoCompleted;
            showToast('✅ Đã đánh dấu hoàn thành bài học!');

            // Update UI & Reload Progress
            const lessonEl = document.getElementById(`lesson-${lessonId}`);
            if (lessonEl) lessonEl.classList.add('completed');
            if (lessonProgress[lessonId]) {
                // Tự động chuyển bài sau 1s nếu muốn (optional)
                // setTimeout(playNextLesson, 1500);
            }

            // Ẩn nút
            const btn = document.querySelector(`button[onclick*="markVideoWatched(${lessonId}"]`);
            if (btn) btn.parentElement.style.display = 'none';

            // Reload đầy đủ để cập nhật % khóa học
            await loadLessonProgress(courseId);
        }
    } catch (err) {
        console.error('Error marking video watched:', err);
        showToast('❌ Lỗi khi lưu tiến độ', true);
    }
};

// Chuyển sang bài học tiếp theo
window.playNextLesson = function () {
    if (!currentCourse || !currentCourse.lessons || !currentLessonId) {
        if (currentCourse?.lessons?.length > 0) {
            playLesson(currentCourse.lessons[0].id);
        } else {
            showToast('⚠️ Khóa học chưa có nội dung.');
        }
        return;
    }

    const currentIndex = currentCourse.lessons.findIndex(l => l.id == currentLessonId);

    if (currentIndex !== -1 && currentIndex < currentCourse.lessons.length - 1) {
        const nextLesson = currentCourse.lessons[currentIndex + 1];
        playLesson(nextLesson.id);

        setTimeout(() => {
            const el = document.getElementById(`lesson-${nextLesson.id}`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                const details = el.closest('details');
                if (details) details.open = true;
            }
        }, 100);
    } else {
        showToast('🎉 Chúc mừng! Bạn đã hoàn thành tất cả bài học.');
    }
};


// Helper
function getYouTubeEmbedUrl(url) {
    if (!url) return '';
    try {
        if (url.includes('youtube.com') || url.includes('youtu.be')) {
            const m = url.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/);
            if (m && m[1]) return `https://www.youtube.com/embed/${m[1]}`;
        }
    } catch (e) { }
    return url;
}


// ==========================================
// 3. Lesson Controls (Add/Edit/Delete)
// ==========================================

// --- ADD ---
window.openAddLessonModal = function (mode) {
    const form = document.getElementById('addLessonForm');
    if (form) {
        form.reset();
        if (mode === 'quiz') {
            const typeSel = form.querySelector('[name="type"]');
            if (typeSel) typeSel.value = 'quiz';
        }
    }
    const m = document.getElementById('addLessonModal');
    if (m) m.classList.add('open');
};

window.closeAddLessonModal = function () {
    const m = document.getElementById('addLessonModal');
    if (m) m.classList.remove('open');
};

document.addEventListener('DOMContentLoaded', () => {
    const addForm = document.getElementById('addLessonForm');
    if (addForm) {
        addForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!currentCourse) return;
            const fd = new FormData(addForm);
            const data = Object.fromEntries(fd.entries());
            data.course_id = currentCourse.id;

            try {
                const res = await fetch(`${API_BASE_URL}/courses/lessons`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                if (res.ok) {
                    closeAddLessonModal();
                    fetchCourseDetail(currentCourse.id);
                } else {
                    const err = await res.json();
                    alert('Lỗi: ' + (err.message || 'Failed'));
                }
            } catch (e) { console.error(e); alert('Error'); }
        });
    }
});

// --- EDIT ---
window.openEditLessonModal = function (lessonId) {
    if (!currentCourse || !currentCourse.lessons) return;
    const lesson = currentCourse.lessons.find(l => l.id == lessonId);
    if (!lesson) return;

    // 1. Hiển thị nội dung bài học lên Player
    playLesson(lessonId);

    // 2. Cuộn màn hình lên đầu để xem Player
    window.scrollTo({ top: 0, behavior: 'smooth' });

    currentLessonId = lessonId;

    const form = document.getElementById('editLessonForm');
    if (form) {
        document.getElementById('edit_lesson_title').value = lesson.title;
        document.getElementById('edit_lesson_video').value = lesson.video_url || '';
        document.getElementById('edit_lesson_content').value = lesson.content || '';
        document.getElementById('edit_lesson_type').value = lesson.type || 'video';

        const ch = document.getElementById('edit_lesson_chapter');
        if (ch) ch.value = lesson.chapter_title || '';
    }
    const m = document.getElementById('editLessonModal');
    if (m) m.classList.add('open');
};

window.closeEditLessonModal = function () {
    const m = document.getElementById('editLessonModal');
    if (m) m.classList.remove('open');
    currentLessonId = null;
};

document.addEventListener('DOMContentLoaded', () => {
    const editForm = document.getElementById('editLessonForm');
    if (editForm) {
        editForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!currentLessonId) return;

            // Hiển thị modal xác nhận lưu
            const modal = document.getElementById('confirmSaveLessonModal');
            if (modal) modal.classList.add('open');
        });
    }
});

// Hàm đóng modal xác nhận lưu
window.closeConfirmSaveLessonModal = function () {
    const modal = document.getElementById('confirmSaveLessonModal');
    if (modal) modal.classList.remove('open');
};

// Hàm thực hiện lưu bài học
window.confirmSaveLesson = async function () {
    if (!currentLessonId) return;

    const editForm = document.getElementById('editLessonForm');
    const fd = new FormData(editForm);
    const data = Object.fromEntries(fd.entries());

    try {
        const res = await fetch(`${API_BASE_URL}/courses/lessons/${currentLessonId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (res.ok) {
            closeConfirmSaveLessonModal();
            closeEditLessonModal();
            fetchCourseDetail(currentCourse.id);
        } else {
            alert('Lỗi cập nhật bài học');
        }
    } catch (e) {
        console.error(e);
        alert('Lỗi kết nối server');
    }
};

// --- DELETE ---
let lessonToDeleteId = null;

window.deleteLesson = function (lessonId) {
    lessonToDeleteId = lessonId;

    // Tìm tên bài học
    let lessonTitle = 'bài học này';
    if (currentCourse && currentCourse.lessons) {
        const lesson = currentCourse.lessons.find(l => l.id == lessonId);
        if (lesson) lessonTitle = lesson.title;
    }

    // Hiển thị modal xác nhận
    const modal = document.getElementById('deleteLessonModal');
    const titleEl = document.getElementById('delete_lesson_title');
    if (titleEl) titleEl.textContent = lessonTitle;
    if (modal) modal.classList.add('open');
};

window.closeDeleteLessonModal = function () {
    const modal = document.getElementById('deleteLessonModal');
    if (modal) modal.classList.remove('open');
    lessonToDeleteId = null;
};

window.confirmDeleteLesson = async function () {
    if (!lessonToDeleteId) return;

    try {
        const res = await fetch(`${API_BASE_URL}/courses/lessons/${lessonToDeleteId}`, { method: 'DELETE' });
        if (res.ok) {
            closeDeleteLessonModal();
            fetchCourseDetail(currentCourse.id);
        } else {
            alert('Lỗi xóa bài học');
        }
    } catch (e) {
        console.error(e);
        alert('Lỗi kết nối server');
    }
};

// Utils
window.onclick = function (event) {
    if (event.target.classList.contains('modal-overlay')) {
        event.target.classList.remove('open');
    }
}

// ==========================================
// 4. Q&A Logic
// ==========================================
window.loadQA = async function (courseId) {
    const qaList = document.getElementById('qaList');
    if (!qaList) return;

    // Lấy thông tin user
    let currentUser = null;
    let userRole = 'guest';
    try {
        currentUser = JSON.parse(localStorage.getItem('user') || 'null');
        if (currentUser && currentUser.role) {
            userRole = currentUser.role;
        }
    } catch (e) { }

    try {
        const res = await fetch(`${API_BASE_URL}/qa/course/${courseId}`);
        if (!res.ok) throw new Error('Không thể tải Q&A');

        const questions = await res.json();

        let html = '';

        // Form đặt câu hỏi (nếu đã đăng nhập)
        if (currentUser) {
            html += `
                <div class="qa-form" style="margin-bottom: 24px; padding: 16px; background: #f9fafb; border-radius: 12px;">
                    <h4 style="margin: 0 0 12px; font-size: 14px; color: #374151;">💬 Đặt câu hỏi</h4>
                    <textarea id="newQuestionContent" placeholder="Nhập câu hỏi của bạn..."
                        style="width: 100%; padding: 12px; border: 1px solid #e5e7eb; border-radius: 8px; resize: vertical; min-height: 80px; font-family: inherit;"></textarea>
                    <button onclick="submitQuestion(${courseId})" 
                        style="margin-top: 8px; padding: 10px 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #fff; border: none; border-radius: 8px; cursor: pointer; font-weight: 600;">
                        Gửi câu hỏi
                    </button>
                </div>
            `;
        } else {
            html += `<p style="margin-bottom: 16px; color: #6b7280; font-size: 14px;">
                <a href="/signin.html" style="color: #667eea;">Đăng nhập</a> để đặt câu hỏi.
            </p>`;
        }

        // Danh sách câu hỏi
        if (questions.length === 0) {
            html += '<p class="muted">Chưa có câu hỏi nào. Hãy là người đầu tiên đặt câu hỏi!</p>';
        } else {
            questions.forEach(q => {
                const timeAgo = formatTimeAgo(q.created_at);

                html += `
                <div class="qa-item" style="padding: 16px; border: 1px solid #e5e7eb; border-radius: 12px; margin-bottom: 16px;">
                    <div style="display: flex; gap: 12px; margin-bottom: 12px;">
                        <div style="width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 600;">
                            ${(q.full_name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div style="flex: 1;">
                            <div style="font-weight: 600; color: #1f2937;">${q.full_name || 'Học viên'}</div>
                            <div style="font-size: 12px; color: #9ca3af;">${timeAgo}</div>
                        </div>
                    </div>
                    <div style="color: #374151; line-height: 1.6; margin-bottom: 16px;">${q.content}</div>
                    
                    <!-- Câu trả lời -->
                    <div class="qa-answers" style="margin-left: 20px; padding-left: 20px; border-left: 2px solid #e5e7eb;">
                        ${(q.answers || []).map(a => `
                            <div style="padding: 12px 0; border-bottom: 1px solid #f3f4f6;">
                                <div style="display: flex; gap: 8px; margin-bottom: 8px;">
                                    <div style="width: 32px; height: 32px; border-radius: 50%; background: ${a.role === 'teacher' ? '#10b981' : '#6b7280'}; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 12px; font-weight: 600;">
                                        ${a.role === 'teacher' ? '👨‍🏫' : (a.full_name || 'U').charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <div style="font-weight: 600; font-size: 13px; color: #1f2937;">
                                            ${a.full_name || 'User'}
                                            ${a.role === 'teacher' ? '<span style="background: #d1fae5; color: #059669; padding: 2px 8px; border-radius: 4px; font-size: 11px; margin-left: 6px;">Giảng viên</span>' : ''}
                                        </div>
                                        <div style="font-size: 11px; color: #9ca3af;">${formatTimeAgo(a.created_at)}</div>
                                    </div>
                                </div>
                                <div style="color: #374151; font-size: 14px; line-height: 1.5;">${a.content}</div>
                            </div>
                        `).join('')}
                        
                        <!-- Form trả lời cho teacher -->
                        ${(userRole === 'teacher' || userRole === 'admin') ? `
                            <div style="margin-top: 12px;">
                                <textarea id="replyContent-${q.id}" placeholder="Trả lời câu hỏi này..." 
                                    style="width: 100%; padding: 10px; border: 1px solid #e5e7eb; border-radius: 8px; resize: vertical; min-height: 60px; font-size: 13px; font-family: inherit;"></textarea>
                                <button onclick="submitReply(${q.id})" 
                                    style="margin-top: 6px; padding: 8px 16px; background: #10b981; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 600;">
                                    Trả lời
                                </button>
                            </div>
                        ` : ''}
                    </div>
                </div>
                `;
            });
        }

        qaList.innerHTML = html;

    } catch (err) {
        console.error('Error loading Q&A:', err);
        qaList.innerHTML = '<p class="muted">Không thể tải phần Hỏi đáp.</p>';
    }
};

// Helper: Format time ago
function formatTimeAgo(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);

    if (diff < 60) return 'Vừa xong';
    if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
    if (diff < 604800) return `${Math.floor(diff / 86400)} ngày trước`;
    return date.toLocaleDateString('vi-VN');
}

// Gửi câu hỏi mới
window.submitQuestion = async function (courseId) {
    const content = document.getElementById('newQuestionContent')?.value?.trim();
    if (!content) {
        alert('Vui lòng nhập nội dung câu hỏi.');
        return;
    }

    const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
    if (!token) {
        alert('Vui lòng đăng nhập để đặt câu hỏi.');
        return;
    }

    try {
        const res = await fetch(`${API_BASE_URL}/qa/questions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ courseId, content })
        });

        const data = await res.json();
        if (res.ok) {
            document.getElementById('newQuestionContent').value = '';
            loadQA(courseId); // Reload Q&A
            alert('✅ Đã gửi câu hỏi thành công!');
        } else {
            alert(data.error || 'Không thể gửi câu hỏi.');
        }
    } catch (err) {
        console.error('Submit question error:', err);
        alert('Có lỗi xảy ra. Vui lòng thử lại.');
    }
};

// Trả lời câu hỏi (Teacher only)
window.submitReply = async function (questionId) {
    const content = document.getElementById(`replyContent-${questionId}`)?.value?.trim();
    if (!content) {
        alert('Vui lòng nhập nội dung trả lời.');
        return;
    }

    const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
    if (!token) {
        alert('Vui lòng đăng nhập.');
        return;
    }

    try {
        const res = await fetch(`${API_BASE_URL}/qa/reply`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ questionId, content })
        });

        const data = await res.json();
        if (res.ok) {
            document.getElementById(`replyContent-${questionId}`).value = '';
            loadQA(currentCourse?.id); // Reload Q&A
            alert('✅ Đã trả lời câu hỏi!');
        } else {
            alert(data.error || 'Không thể gửi trả lời.');
        }
    } catch (err) {
        console.error('Submit reply error:', err);
        alert('Có lỗi xảy ra. Vui lòng thử lại.');
    }
};
window.loadQuizzes = async function (courseId) {
    const quizList = document.getElementById('quizList');
    if (!quizList) return;

    try {
        const res = await fetch(`${API_BASE_URL}/quizzes/course/${courseId}`);
        if (!res.ok) throw new Error('Không thể tải danh sách quiz');

        const quizzes = await res.json();

        if (!quizzes || quizzes.length === 0) {
            quizList.innerHTML = '<p class="muted">Chưa có bài kiểm tra nào cho khóa học này.</p>';
            return;
        }

        quizList.innerHTML = quizzes.map(quiz => `
      <div class="quiz-item" data-quiz-id="${quiz.id}">
        <div class="quiz-info">
          <h4>📝 ${quiz.title}</h4>
          <p>${quiz.description || 'Bài kiểm tra trắc nghiệm'}</p>
          ${quiz.time_limit ? `<small style="color:#f59e0b;">⏱️ ${quiz.time_limit} phút</small>` : ''}
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
           <button class="btn-quiz teacher-only" onclick="triggerImport(${quiz.id})" style="background:#8b5cf6; display:none;" title="Upload câu hỏi (JSON/CSV)">
             <i class="fi fi-rr-upload"></i> Upload
           </button>
           <button class="btn-quiz" onclick="openQuizModal(${quiz.id})">Bắt đầu</button>
        </div>
      </div>
    `).join('');

        if (typeof checkTeacherRoleAndShowControls === 'function') checkTeacherRoleAndShowControls();

    } catch (err) {
        console.error('Error loading quizzes:', err);
        quizList.innerHTML = '<p class="muted">Không thể tải danh sách quiz.</p>';
    }
};

// ==========================================
// 5. Quiz Taking Functions
// ==========================================

let currentQuiz = null;
let currentAttemptId = null;
let quizTimer = null;

// Mở quiz từ lesson (tìm quiz theo lesson_id)
window.openQuizFromLesson = async function (lessonId) {
    try {
        const res = await fetch(`${API_BASE_URL}/quizzes/lesson/${lessonId}`);
        if (!res.ok) throw new Error('Không tìm thấy quiz');

        const quizzes = await res.json();
        if (quizzes && quizzes.length > 0) {
            openQuizModal(quizzes[0].id);
        } else {
            alert('Chưa có bài kiểm tra cho bài học này.');
        }
    } catch (err) {
        console.error('Error finding quiz:', err);
        alert('Không thể tải bài kiểm tra. Vui lòng thử lại.');
    }
};

window.openQuizModal = async function (quizId) {
    const modal = document.getElementById('quizModal');
    const titleEl = document.getElementById('quizModalTitle');
    const questionsEl = document.getElementById('quizQuestions');
    const resultEl = document.getElementById('quizResult');

    if (!modal || !questionsEl) return;

    // Reset UI
    questionsEl.innerHTML = '<p class="muted">Đang tải câu hỏi...</p>';
    resultEl.style.display = 'none';
    resultEl.innerHTML = '';

    modal.classList.add('open');

    try {
        // Lấy chi tiết quiz
        const res = await fetch(`${API_BASE_URL}/quizzes/${quizId}`);
        if (!res.ok) throw new Error('Không thể tải quiz');

        const data = await res.json();
        currentQuiz = data;

        if (titleEl) titleEl.textContent = data.quiz?.title || 'Bài kiểm tra';

        if (!data.questions || data.questions.length === 0) {
            questionsEl.innerHTML = '<p class="muted">Quiz này chưa có câu hỏi.</p>';
            return;
        }

        // Bắt đầu attempt
        const userId = localStorage.getItem('user_id');
        if (userId) {
            try {
                const startRes = await fetch(`${API_BASE_URL}/quizzes/start`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ quizId, userId })
                });
                const startData = await startRes.json();
                currentAttemptId = startData.attemptId;
            } catch (e) {
                console.warn('Could not start attempt:', e);
            }
        }

        // Render câu hỏi
        renderQuizQuestions(data.questions);

        // Timer nếu có giới hạn thời gian
        if (data.quiz?.time_limit) {
            startQuizTimer(data.quiz.time_limit);
        }

    } catch (err) {
        console.error('Error opening quiz:', err);
        questionsEl.innerHTML = '<p style="color:#ef4444">Có lỗi xảy ra. Vui lòng thử lại.</p>';
    }
};

function renderQuizQuestions(questions) {
    const questionsEl = document.getElementById('quizQuestions');
    if (!questionsEl) return;

    questionsEl.innerHTML = questions.map((q, index) => `
    <div class="quiz-question" data-question-id="${q.id}">
      <h4>Câu ${index + 1}: ${q.question_text}</h4>
      <div class="quiz-options">
        ${(q.options || []).map(opt => `
          <label>
            <input type="radio" name="question_${q.id}" value="${opt.id}" data-is-correct="${opt.is_correct}">
            ${opt.option_text}
          </label>
        `).join('')}
      </div>
    </div>
  `).join('');
}

function startQuizTimer(minutes) {
    let seconds = minutes * 60;
    const timerDisplay = document.createElement('div');
    timerDisplay.id = 'quizTimer';
    timerDisplay.style.cssText = 'position:fixed; top:20px; right:20px; background:#ef4444; color:#fff; padding:10px 16px; border-radius:8px; font-weight:700; z-index:10001;';
    document.body.appendChild(timerDisplay);

    quizTimer = setInterval(() => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        timerDisplay.textContent = `⏱️ ${mins}:${secs.toString().padStart(2, '0')}`;

        if (seconds <= 0) {
            clearInterval(quizTimer);
            submitQuizAnswers();
        }
        seconds--;
    }, 1000);
}

function stopQuizTimer() {
    if (quizTimer) {
        clearInterval(quizTimer);
        quizTimer = null;
    }
    const timerEl = document.getElementById('quizTimer');
    if (timerEl) timerEl.remove();
}

window.submitQuizAnswers = async function () {
    stopQuizTimer();

    const questionsEl = document.getElementById('quizQuestions');
    const resultEl = document.getElementById('quizResult');
    const submitBtn = document.getElementById('btnSubmitQuiz');

    if (!questionsEl || !currentQuiz?.questions) return;

    // Thu thập câu trả lời
    const answers = [];
    currentQuiz.questions.forEach(q => {
        const selected = document.querySelector(`input[name="question_${q.id}"]:checked`);
        if (selected) {
            answers.push({
                questionId: q.id,
                optionId: parseInt(selected.value),
                isCorrect: selected.dataset.isCorrect === '1'
            });
        } else {
            answers.push({
                questionId: q.id,
                optionId: null,
                isCorrect: false
            });
        }
    });

    // Disable submit
    if (submitBtn) submitBtn.disabled = true;

    // Nộp bài
    if (currentAttemptId) {
        try {
            const res = await fetch(`${API_BASE_URL}/quizzes/submit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ attemptId: currentAttemptId, answers })
            });
            const result = await res.json();

            // Hiển thị kết quả từ server
            showQuizResult(result.score, result.correctCount, result.totalQuestions);
        } catch (e) {
            console.error('Error submitting quiz:', e);
            // Fallback: tính điểm local
            const correct = answers.filter(a => a.isCorrect).length;
            const total = answers.length;
            const score = Math.round((correct / total) * 100);
            showQuizResult(score, correct, total);
        }
    } else {
        // Không có attemptId, tính local
        const correct = answers.filter(a => a.isCorrect).length;
        const total = answers.length;
        const score = Math.round((correct / total) * 100);
        showQuizResult(score, correct, total);
    }

    // Highlight đáp án đúng/sai
    highlightAnswers();
};

function showQuizResult(score, correct, total) {
    const resultEl = document.getElementById('quizResult');
    if (!resultEl) return;

    const passScore = currentQuiz?.quiz?.pass_score || 60;
    const passed = score >= passScore;

    resultEl.style.display = 'block';
    resultEl.innerHTML = `
    <div style="text-align:center; padding:20px; background:${passed ? '#ecfdf5' : '#fef2f2'}; border-radius:12px; margin-top:16px;">
      <div style="font-size:48px; margin-bottom:12px;">${passed ? '🎉' : '😔'}</div>
      <h3 style="color:${passed ? '#059669' : '#dc2626'}; margin:0 0 8px;">
        ${passed ? 'Chúc mừng! Bạn đã đạt!' : 'Chưa đạt yêu cầu'}
      </h3>
      <div style="font-size:32px; font-weight:800; color:${passed ? '#059669' : '#dc2626'}; margin-bottom:8px;">
        ${score}%
      </div>
      <p style="color:#6b7280; margin:0;">
        Trả lời đúng ${correct}/${total} câu hỏi
      </p>
      <p style="color:#9ca3af; font-size:13px; margin-top:8px;">
        Điểm yêu cầu: ${passScore}%
      </p>
    </div>
  `;
}

function highlightAnswers() {
    if (!currentQuiz?.questions) return;

    currentQuiz.questions.forEach(q => {
        const options = document.querySelectorAll(`input[name="question_${q.id}"]`);
        options.forEach(opt => {
            const label = opt.parentElement;
            const isCorrect = opt.dataset.isCorrect === '1';
            const isSelected = opt.checked;

            if (isCorrect) {
                label.style.background = '#dcfce7';
                label.style.borderColor = '#22c55e';
            } else if (isSelected && !isCorrect) {
                label.style.background = '#fee2e2';
                label.style.borderColor = '#ef4444';
            }

            opt.disabled = true;
        });
    });
}

window.closeQuizModal = function () {
    stopQuizTimer();
    const modal = document.getElementById('quizModal');
    if (modal) modal.classList.remove('open');

    // Reset state
    currentQuiz = null;
    currentAttemptId = null;

    // Re-enable submit button
    const submitBtn = document.getElementById('btnSubmitQuiz');
    if (submitBtn) submitBtn.disabled = false;
};

// Event listeners cho Quiz Modal
document.addEventListener('DOMContentLoaded', () => {
    const submitBtn = document.getElementById('btnSubmitQuiz');
    const closeBtn = document.getElementById('btnCloseQuiz');

    if (submitBtn) {
        submitBtn.addEventListener('click', submitQuizAnswers);
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', closeQuizModal);
    }

    // Close modal on backdrop click
    const quizModal = document.getElementById('quizModal');
    if (quizModal) {
        quizModal.addEventListener('click', (e) => {
            if (e.target === quizModal) {
                closeQuizModal();
            }
        });
    }
});

// ==========================================
// 6. Purchase Course Functions
// ==========================================

function showPurchasePrompt() {
    if (!currentCourse) return;

    const priceFormatted = new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(currentCourse.price);

    // Tạo modal overlay
    const modalHTML = `
        <div id="purchaseModal" style="
            position: fixed; top:0; left:0; right:0; bottom:0;
            background: rgba(0,0,0,0.6);
            display: flex; justify-content: center; align-items: center;
            z-index: 10000;
        ">
            <div style="
                background: #fff;
                padding: 32px;
                border-radius: 16px;
                max-width: 420px;
                width: 90%;
                text-align: center;
                box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
            ">
                <div style="font-size: 48px; margin-bottom: 16px;">🔒</div>
                <h3 style="margin: 0 0 8px; color: #1f2937;">Khóa học có phí</h3>
                <p style="color: #6b7280; margin-bottom: 24px;">
                    Bạn cần mua khóa học này để xem nội dung.
                </p>
                <div style="
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: #fff;
                    padding: 16px;
                    border-radius: 12px;
                    margin-bottom: 24px;
                ">
                    <div style="font-size: 14px; opacity: 0.9;">Giá khóa học</div>
                    <div style="font-size: 28px; font-weight: 700;">${priceFormatted}</div>
                </div>
                <div style="display: flex; gap: 12px; justify-content: center;">
                    <button onclick="closePurchaseModal()" style="
                        padding: 12px 24px;
                        border: 1px solid #d1d5db;
                        background: #fff;
                        border-radius: 8px;
                        cursor: pointer;
                        font-weight: 600;
                        color: #374151;
                    ">Để sau</button>
                    <button onclick="addToCartAndCheckout()" style="
                        padding: 12px 24px;
                        border: none;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: #fff;
                        border-radius: 8px;
                        cursor: pointer;
                        font-weight: 600;
                    ">🛒 Thêm vào giỏ hàng</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

window.closePurchaseModal = function () {
    const modal = document.getElementById('purchaseModal');
    if (modal) modal.remove();
};

// Thêm khóa học vào giỏ hàng
window.addToCartAndCheckout = function () {
    if (!currentCourse) return;

    // Sử dụng cart từ localStorage
    let cart = [];
    try {
        cart = JSON.parse(localStorage.getItem('cart') || '[]');
    } catch {
        cart = [];
    }

    // Kiểm tra đã có trong giỏ chưa
    const exists = cart.find(item => item.id === currentCourse.id);
    if (!exists) {
        cart.push({
            id: currentCourse.id,
            title: currentCourse.title,
            price: currentCourse.price,
            cover_image: currentCourse.cover_image,
            qty: 1
        });
        localStorage.setItem('cart', JSON.stringify(cart));
    }

    // Cập nhật badge giỏ hàng
    if (typeof updateCartBadge === 'function') {
        updateCartBadge();
    } else if (window.LearnifyComponents && window.LearnifyComponents.updateCartBadge) {
        window.LearnifyComponents.updateCartBadge();
    } else {
        const badge = document.getElementById('cartCount');
        if (badge) {
            const count = cart.reduce((s, i) => s + (i.qty || 1), 0);
            badge.textContent = count;
            badge.style.display = count > 0 ? 'grid' : 'none';
        }
    }

    // Tự động đóng modal nếu đang mở từ prompt mua hàng
    closePurchaseModal();

    // Thông báo thành công và cập nhật UI ngay lập tức
    if (typeof toast === 'function') {
        toast('🛒 Đã thêm vào giỏ hàng thành công!');
    } else {
        alert('🛒 Đã thêm vào giỏ hàng!');
    }
};

// Legacy function - redirect to add to cart
window.purchaseCourse = window.addToCartAndCheckout;

// --- Xử lý 2 nút chức năng phụ ---
(function () {
    function initExtraButtons() {
        const btnContinue = document.getElementById('btn-continue');
        const btnDownload = document.getElementById('btn-download');

        if (btnContinue) {
            btnContinue.addEventListener('click', () => {
                const player = document.getElementById('player');
                if (player) {
                    player.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    // Hiệu ứng focus vào player
                    player.style.transition = 'box-shadow 0.3s, transform 0.3s';
                    player.style.boxShadow = '0 0 25px rgba(37, 117, 252, 0.4)';
                    player.style.transform = 'scale(1.01)';
                    setTimeout(() => {
                        player.style.boxShadow = 'none';
                        player.style.transform = 'scale(1)';
                    }, 1000);
                }
            });
        }

        if (btnDownload) {
            btnDownload.addEventListener('click', () => {
                console.log('📥 Download button clicked');
                console.log('currentCourse:', currentCourse);
                console.log('currentLessonId:', currentLessonId);

                // Kiểm tra đã load khóa học chưa
                if (!currentCourse || !currentCourse.lessons || currentCourse.lessons.length === 0) {
                    showToast('⚠️ Chưa có dữ liệu bài học.');
                    return;
                }

                // Nếu chưa chọn bài học, lấy bài học đầu tiên
                let lessonToDownload = null;
                if (currentLessonId) {
                    lessonToDownload = currentCourse.lessons.find(l => l.id == currentLessonId);
                }

                // Fallback: Nếu chưa chọn bài, tìm bài đầu tiên có tài liệu
                if (!lessonToDownload) {
                    lessonToDownload = currentCourse.lessons.find(l => l.materials_url);
                    if (lessonToDownload) {
                        showToast('📥 Đang tải tài liệu từ bài: ' + lessonToDownload.title);
                    }
                }

                console.log('lessonToDownload:', lessonToDownload);

                if (lessonToDownload && lessonToDownload.materials_url) {
                    showToast('⬇️ Đang mở tài liệu...');
                    // Mở link tài liệu
                    setTimeout(() => {
                        window.open(lessonToDownload.materials_url, '_blank');
                    }, 300);
                } else {
                    // Thông báo chưa có tài liệu
                    showToast('📁 Khóa học này chưa có tài liệu đính kèm. Giảng viên sẽ cập nhật sau!');
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initExtraButtons);
    } else {
        setTimeout(initExtraButtons, 500); // Delay nhẹ để đảm bảo DOM render xong
    }
})();

// ==========================================
// 7. Question Import Logic
// ==========================================
window.triggerImport = function (quizId) {
    let input = document.getElementById('importInput');
    if (!input) {
        input = document.createElement('input');
        input.type = 'file';
        input.id = 'importInput';
        input.accept = '.json,.csv';
        input.style.display = 'none';
        document.body.appendChild(input);

        input.addEventListener('change', function (e) {
            if (this.files && this.files[0]) {
                processImportFile(this.files[0], this.dataset.quizId);
            }
            this.value = ''; // Reset
        });
    }
    input.dataset.quizId = quizId;
    input.click();
};

window.processImportFile = async function (file, quizId) {
    if (!file || !quizId) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
        const content = e.target.result;
        let questions = [];

        try {
            if (file.name.endsWith('.json')) {
                questions = JSON.parse(content);
            } else if (file.name.endsWith('.csv')) {
                questions = parseCSV(content);
            } else {
                alert('Chỉ hỗ trợ file JSON hoặc CSV');
                return;
            }

            if (!Array.isArray(questions) || questions.length === 0) {
                alert('File không có dữ liệu hợp lệ.');
                return;
            }

            if (!confirm(`Bạn có chắc muốn import ${questions.length} câu hỏi vào quiz này?`)) return;

            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE_URL}/quizzes/${quizId}/import`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ questions })
            });

            const data = await res.json();
            if (res.ok) {
                alert(data.message || 'Import thành công!');
                // Reload quiz list or questions if needed
            } else {
                alert('Lỗi: ' + (data.error || 'Failed'));
            }

        } catch (err) {
            console.error(err);
            alert('Lỗi xử lý file (Kiểm tra định dạng JSON/CSV).');
        }
    };

    reader.readAsText(file);
};

function parseCSV(text) {
    // Format: Question, OptionA, OptionB, OptionC, OptionD, Answer(A/B/C/D or 1/2/3/4)
    const lines = text.split('\n').map(l => l.trim()).filter(l => l);
    const questions = [];

    // Skip header if it contains 'Question' or 'Câu hỏi'
    let startIdx = 0;
    if (lines[0] && (lines[0].toLowerCase().includes('question') || lines[0].toLowerCase().includes('câu hỏi'))) {
        startIdx = 1;
    }

    for (let i = startIdx; i < lines.length; i++) {
        // Handle quoted CSV? Simplifying: split by comma
        // Better: use regex for basic split handling quotes
        const parts = lines[i].split(',').map(p => p.trim());
        if (parts.length < 6) continue;

        const qText = parts[0];
        const optA = parts[1];
        const optB = parts[2];
        const optC = parts[3];
        const optD = parts[4];
        const correct = parts[5].toUpperCase().replace(/[^A-D1-4]/g, '');

        let opts = [
            { text: optA, is_correct: correct === 'A' || correct === '1' },
            { text: optB, is_correct: correct === 'B' || correct === '2' },
            { text: optC, is_correct: correct === 'C' || correct === '3' },
            { text: optD, is_correct: correct === 'D' || correct === '4' }
        ];

        // Clean up
        opts = opts.map(o => ({ text: o.text, correct: o.is_correct }));

        questions.push({
            text: qText,
            type: 'single',
            points: 1,
            options: opts
        });
    }
    return questions;
}

// --- Material Modal Logic ---
window.openMaterialModal = function () {
    const modal = document.getElementById('materialModal');
    const container = document.getElementById('materialList');

    if (!currentCourse || !currentCourse.lessons) return;

    const materials = currentCourse.lessons.filter(l => l.materials_url);

    if (materials.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:20px; color:#666;">Khóa học này chưa có tài liệu nào.</div>';
    } else {
        container.innerHTML = materials.map(lesson => `
            <div style="display:flex; align-items:center; justify-content:space-between; padding:12px; border:1px solid #eee; border-radius:8px; background:#f9fafb;">
                <div style="flex:1; padding-right:12px;">
                    <div style="font-weight:600; font-size:14px; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
                        <i class="fi fi-rr-document" style="color:#6366f1;"></i> ${lesson.title}
                    </div>
                    <div style="font-size:12px; color:#666; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:350px;">
                        🔗 ${lesson.materials_url}
                    </div>
                </div>
                <a href="${lesson.materials_url}" target="_blank" class="btn-primary" style="padding:8px 14px; font-size:13px; text-decoration:none; flex-shrink:0;">
                    <i class="fi fi-rr-download" style="margin-right:4px;"></i> Tải về
                </a>
            </div>
        `).join('');
    }

    modal.classList.add('open');
};

window.closeMaterialModal = function () {
    document.getElementById('materialModal').classList.remove('open');
};

// Global Helper for Toast
window.showToast = function (msg, isError = false) {
    // Ưu tiên dùng hàm toast có sẵn trong HTML
    if (typeof window.toast === 'function') {
        window.toast(msg);
        return;
    }

    // Fallback
    const t = document.getElementById('toast');
    if (t) {
        t.innerText = msg;
        if (isError) t.style.backgroundColor = '#ef4444';
        else t.style.backgroundColor = '#111827';

        t.classList.add('show');
        clearTimeout(window._toastTimeout);
        window._toastTimeout = setTimeout(() => {
            t.classList.remove('show');
            t.style.backgroundColor = ''; // Reset
        }, 3000);
    } else {
        console.log('Toast:', msg);
    }
};
