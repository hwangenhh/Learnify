/*
 * course-management.js
 * Logic quản lý khóa học cho giảng viên (Tạo, Sửa, Xóa mềm)
 */

const API_BASE_URL = 'http://localhost:3000/api';

// Store all courses for filtering
let allCourses = [];
let allCategories = [];

// ==========================================
// 1. Initialization
// ==========================================
(function init() {
    document.addEventListener('DOMContentLoaded', () => {
        // 1.1 Check Teacher Role (will be called again after render)
        setTimeout(checkTeacherRoleAndShowControls, 100);

        // 1.2 Load Categories first, then Courses
        loadCategories().then(async () => {
            await fetchAndRenderCourses();

            // Auto-filter if URL has category param
            const urlParams = new URLSearchParams(window.location.search);
            const catId = urlParams.get('category');
            if (catId) {
                const select = document.getElementById('filter-category');
                if (select) {
                    select.value = catId;
                    applyFilters();
                }
            }
        });

        // 1.3 Setup Global Event Listeners (Delegation)
        setupGlobalEventListeners();

        // 1.4 Setup Filter Listeners
        setupFilterListeners();
    });
})();

function checkTeacherRoleAndShowControls() {
    const user = window.Auth && window.Auth.getCurrentUser && window.Auth.getCurrentUser();
    if (user && (['teacher', 'admin'].includes(user.role))) {
        requestAnimationFrame(() => {
            document.querySelectorAll('.teacher-only').forEach(el => {
                el.style.setProperty('display', 'flex', 'important');
            });
        });
    }
}

// ==========================================
// 1.4 LOAD CATEGORIES
// ==========================================
async function loadCategories() {
    try {
        const res = await fetch(`${API_BASE_URL}/categories`);
        if (res.ok) {
            allCategories = await res.json();
            const select = document.getElementById('filter-category');
            if (select) {
                // Keep first option
                allCategories.forEach(cat => {
                    const opt = document.createElement('option');
                    opt.value = cat.id;
                    opt.textContent = cat.name;
                    select.appendChild(opt);
                });
            }
        }
    } catch (e) {
        console.log('Could not load categories:', e);
    }
}

// ==========================================
// 1.5 SETUP FILTER LISTENERS
// ==========================================
function setupFilterListeners() {
    const filterCategory = document.getElementById('filter-category');
    const filterPrice = document.getElementById('filter-price');
    const filterSort = document.getElementById('filter-sort');

    if (filterCategory) filterCategory.addEventListener('change', applyFilters);
    if (filterPrice) filterPrice.addEventListener('change', applyFilters);
    if (filterSort) filterSort.addEventListener('change', applyFilters);
}

function applyFilters() {
    const categoryId = document.getElementById('filter-category')?.value;
    const priceFilter = document.getElementById('filter-price')?.value;
    const sortBy = document.getElementById('filter-sort')?.value;

    let filtered = [...allCourses];

    // Filter by Category
    if (categoryId) {
        filtered = filtered.filter(c => c.category_id == categoryId);
    }

    // Filter by Price
    if (priceFilter === 'free') {
        filtered = filtered.filter(c => !c.price || c.price == 0);
    } else if (priceFilter === 'paid') {
        filtered = filtered.filter(c => c.price && c.price > 0);
    }

    // Sort
    if (sortBy === 'newest') {
        filtered.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    } else if (sortBy === 'price-asc') {
        filtered.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === 'price-desc') {
        filtered.sort((a, b) => (b.price || 0) - (a.price || 0));
    }

    renderCourses(filtered);
}

// ==========================================
// 1.6 FETCH & RENDER COURSES
// ==========================================
async function fetchAndRenderCourses() {
    try {
        console.log('Fetching courses from:', API_BASE_URL + '/courses');
        const token = localStorage.getItem('token');
        const headers = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const res = await fetch(`${API_BASE_URL}/courses`, { headers });
        console.log('Response Status:', res.status);

        if (!res.ok) throw new Error('Failed to fetch courses');

        allCourses = await res.json();
        console.log('Fetched Courses:', allCourses);

        // Check if URL has ?my=true (Teacher's own courses)
        const urlParams = new URLSearchParams(window.location.search);
        const showMyCourses = urlParams.get('my') === 'true';

        if (showMyCourses) {
            // Get current user from localStorage
            const user = JSON.parse(localStorage.getItem('user') || '{}');

            if (user.id && ['teacher', 'admin'].includes(user.role)) {
                console.log('Filtering courses by teacher_id:', user.id);
                allCourses = allCourses.filter(course => course.teacher_id === user.id);

                // Update page title for context
                const heroTitle = document.querySelector('.page-hero h1');
                if (heroTitle) {
                    heroTitle.innerHTML = 'Khóa Học <span>Của Tôi</span>';
                }
                const heroDesc = document.querySelector('.page-hero p');
                if (heroDesc) {
                    heroDesc.textContent = 'Quản lý các khóa học bạn đã tạo';
                }
            }
        }

        renderCourses(allCourses);
    } catch (err) {
        console.error('Lỗi tải khóa học:', err);
        const container = document.querySelector('.courses.container');
        if (container) {
            container.innerHTML = `<p style="padding:20px; color:red;">Không thể tải danh sách khóa học (${err.message}). Vui lòng kiểm tra Server.</p>`;
        }
    }
}

function renderCourses(courses) {
    const container = document.querySelector('.courses.container');
    const countEl = document.getElementById('course-count');

    if (countEl) {
        countEl.textContent = `Tìm thấy ${courses.length} khóa học`;
    }

    if (container) {
        container.innerHTML = '';

        if (!courses || courses.length === 0) {
            container.innerHTML = '<p style="width:100%; text-align:center; grid-column: 1/-1; padding: 40px; color: #666;">Không tìm thấy khóa học phù hợp.</p>';
        } else {
            courses.forEach(course => {
                const cardHTML = createCourseCardHTML(course);
                container.insertAdjacentHTML('beforeend', cardHTML);
            });
        }

        checkTeacherRoleAndShowControls();
    }
}

function createCourseCardHTML(course) {
    const formatPrice = (price) => {
        if (!price || price == 0) return 'Miễn phí';
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
    };

    const imageUrl = course.cover_image || 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3';

    const getCategoryName = (id) => {
        const map = {
            1: 'Lập trình Web', 2: 'Khoa học dữ liệu', 3: 'Thiết kế',
            4: 'Marketing', 5: 'Kinh doanh', 6: 'AI/ML'
        };
        return map[id] || 'Tổng hợp';
    };

    // Check if course is draft
    const isDraft = course.status === 'draft';
    const draftBadge = isDraft ? '<span class="tag" style="background:#ff9800; color:#fff; margin-left:6px;">📝 Bản nháp</span>' : '';
    const publishBtn = isDraft ? `<button class="btn-publish" style="width:100%; margin-top:8px; padding:8px; background:#4caf50; color:#fff; border:none; border-radius:6px; cursor:pointer; font-weight:600;" onclick="event.stopPropagation(); publishCourse(${course.id})">🚀 Xuất bản khóa học</button>` : '';

    return `
    <div class="card" data-id="${course.id}" onclick="window.location.href='course-detail.html?id=${course.id}'" style="cursor: pointer; ${isDraft ? 'border: 2px dashed #ff9800;' : ''}">
      <div class="card-actions teacher-only" style="display: none;" onclick="event.stopPropagation()">
        <button class="action-btn edit" title="Sửa"><i class="fi fi-rr-edit"></i></button>
        <button class="action-btn delete" title="Xóa"><i class="fi fi-rr-trash"></i></button>
      </div>
      <img src="${imageUrl}" alt="${course.title}" onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'" style="height: 180px; object-fit: cover;">
      <div class="card-body" style="display: flex; flex-direction: column; flex-grow: 1;">
        <div class="tags">
          <span class="tag blue">${getCategoryName(course.category_id)}</span>
          ${draftBadge}
        </div>
        <h3 style="margin: 10px 0;">${course.title}</h3>
        <p style="flex-grow: 1; margin-bottom: 12px; font-size: 0.95rem; color: #555;">${course.description || 'Chưa có mô tả chi tiết.'}</p>
        <div class="meta" style="margin-bottom: 12px;">
          <span class="students"><i class="fi fi-rr-users-alt"></i> 0 học viên</span>
        </div>
        <div class="price" style="font-weight: 700; color: #d32f2f;">${formatPrice(course.price)}</div>
        <button class="btn-enroll" style="margin-top: auto;" onclick="event.stopPropagation(); window.location.href='course-detail.html?id=${course.id}'">${isDraft ? 'Xem chi tiết' : 'Tham gia ngay'}</button>
        ${publishBtn}
      </div>
    </div>
    `;
}

// ==========================================
// 2. CREATE COURSE
// ==========================================
window.openCreateCourseModal = function () {
    const m = document.getElementById('createCourseModal');
    if (m) m.classList.add('open');
};

window.closeCreateCourseModal = function () {
    const m = document.getElementById('createCourseModal');
    if (m) m.classList.remove('open');
};

// Handle Create Form Submit
document.addEventListener('DOMContentLoaded', () => {
    const createForm = document.getElementById('createCourseForm');
    if (createForm) {
        // Thêm phần tử hiển thị lỗi nếu chưa có
        let errorDiv = document.getElementById('createCourseError');
        if (!errorDiv) {
            errorDiv = document.createElement('div');
            errorDiv.id = 'createCourseError';
            errorDiv.className = 'alert alert-danger';
            errorDiv.style.display = 'none';
            errorDiv.style.marginBottom = '15px';
            createForm.insertBefore(errorDiv, createForm.firstChild);
        }

        createForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            errorDiv.style.display = 'none'; // Ẩn lỗi cũ

            const fd = new FormData(createForm);
            const data = Object.fromEntries(fd.entries());

            try {
                const res = await fetch(`${API_BASE_URL}/courses`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });

                const json = await res.json();
                if (res.ok) {
                    closeCreateCourseModal();
                    // Reload lại danh sách thay vì reload trang
                    fetchAndRenderCourses();
                } else {
                    // Hiển thị popup lỗi
                    alert(json.message || 'Không thể tạo khóa học');
                }
            } catch (error) {
                console.error(error);
                alert('Lỗi kết nối server.');
            }
        });
    }
});


// ==========================================
// 3. EDIT COURSE
// ==========================================
let currentEditCard = null;

window.closeEditCourseModal = function () {
    const m = document.getElementById('editCourseModal');
    if (m) m.classList.remove('open');
};

// Handle Edit Form Submit
document.addEventListener('DOMContentLoaded', () => {
    const editForm = document.getElementById('editCourseForm');
    if (editForm) {
        // Thêm phần tử hiển thị lỗi nếu chưa có
        let errorDiv = document.getElementById('editCourseError');
        if (!errorDiv) {
            errorDiv = document.createElement('div');
            errorDiv.id = 'editCourseError';
            errorDiv.className = 'alert alert-danger';
            errorDiv.style.display = 'none';
            errorDiv.style.marginBottom = '15px';
            editForm.insertBefore(errorDiv, editForm.firstChild);
        }

        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            errorDiv.style.display = 'none'; // Ẩn lỗi cũ

            const courseId = document.getElementById('edit_course_id').value;
            const title = document.getElementById('edit_title').value;
            const description = document.getElementById('edit_description').value;
            const price = document.getElementById('edit_price').value;
            const category_id = document.getElementById('edit_category_id').value;

            try {
                // Call API PUT to update
                const res = await fetch(`${API_BASE_URL}/courses/${courseId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ title, description, price, category_id })
                });

                if (res.ok) {
                    closeEditCourseModal();
                    fetchAndRenderCourses(); // Refresh list to reflect changes
                } else {
                    const json = await res.json();
                    errorDiv.textContent = json.message || 'Lỗi khi cập nhật khóa học.';
                    errorDiv.style.display = 'block';
                }
            } catch (err) {
                console.error(err);
                errorDiv.textContent = 'Lỗi kết nối server.';
                errorDiv.style.display = 'block';
            }
        });
    }
});


// ==========================================
// 4. DELETE COURSE (Soft Delete for Teacher)
// ==========================================
let cardToDelete = null;

window.closeDeleteCourseModal = function () {
    const m = document.getElementById('deleteCourseModal');
    if (m) m.classList.remove('open');
};

document.addEventListener('DOMContentLoaded', () => {
    const btnConfirm = document.getElementById('btnConfirmDelete');
    const deleteModal = document.getElementById('deleteCourseModal');

    // Thêm phần hiển thị lỗi vào modal xóa
    let deleteErrorDiv = document.getElementById('deleteCourseError');
    if (deleteModal && !deleteErrorDiv) {
        deleteErrorDiv = document.createElement('div');
        deleteErrorDiv.id = 'deleteCourseError';
        deleteErrorDiv.className = 'alert alert-danger';
        deleteErrorDiv.style.display = 'none';
        deleteErrorDiv.style.marginTop = '15px';
        const modalBody = deleteModal.querySelector('.modal-body');
        if (modalBody) modalBody.appendChild(deleteErrorDiv);
    }

    // Cập nhật nội dung modal cho Teacher
    if (deleteModal) {
        const modalBody = deleteModal.querySelector('.modal-body');
        if (modalBody) {
            const existingNote = modalBody.querySelector('.teacher-note');
            if (!existingNote) {
                const note = document.createElement('div');
                note.className = 'teacher-note';
                note.style.cssText = 'background: #fff3cd; border: 1px solid #ffc107; border-radius: 8px; padding: 12px; margin-top: 15px; font-size: 0.9rem;';
                note.innerHTML = `
                    <strong>📌 Lưu ý:</strong> Khóa học sẽ được <strong>ẩn</strong> (không hiển thị với học viên) nhưng vẫn giữ trong hệ thống.
                    <br>Nếu bạn muốn xóa vĩnh viễn, vui lòng liên hệ Admin.
                `;
                modalBody.appendChild(note);
            }
        }
    }

    if (btnConfirm) {
        btnConfirm.addEventListener('click', async () => {
            if (!cardToDelete) return;
            if (deleteErrorDiv) deleteErrorDiv.style.display = 'none';

            // Lấy ID từ data-id (được gán khi render)
            const courseId = cardToDelete.dataset.id;

            try {
                if (courseId) {
                    // Gọi API DELETE với token (Backend sẽ soft delete cho Teacher)
                    const token = localStorage.getItem('token');
                    const res = await fetch(`${API_BASE_URL}/courses/${courseId}`, {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Bearer ${token}`
                        }
                    });

                    const data = await res.json();

                    if (res.ok) {
                        closeDeleteCourseModal();
                        cardToDelete = null;

                        // Hiển thị thông báo thành công
                        alert('✅ ' + (data.message || 'Đã ẩn khóa học thành công'));

                        fetchAndRenderCourses(); // Refresh list
                        return;
                    } else {
                        if (deleteErrorDiv) {
                            deleteErrorDiv.textContent = data.message || 'Không thể xóa khóa học';
                            deleteErrorDiv.style.display = 'block';
                        }
                        return;
                    }
                }

                if (deleteErrorDiv) {
                    deleteErrorDiv.textContent = 'Không tìm thấy ID khóa học.';
                    deleteErrorDiv.style.display = 'block';
                }

            } catch (e) {
                console.error(e);
                if (deleteErrorDiv) {
                    deleteErrorDiv.textContent = 'Lỗi kết nối server.';
                    deleteErrorDiv.style.display = 'block';
                }
            }
        });
    }
});


// ==========================================
// 5. GLOBAL EVENT DELEGATION
// ==========================================
function setupGlobalEventListeners() {
    document.addEventListener('click', (e) => {
        // Click Edit
        const editBtn = e.target.closest('.action-btn.edit');
        if (editBtn) {
            const card = editBtn.closest('.card');
            currentEditCard = card;

            // Populate form
            const h3 = card.querySelector('h3');
            const p = card.querySelector('p');
            const id = card.data.id || card.getAttribute('data-id'); // use getAttribute for safe
            // Price parsing is complex from UI, better fetch detail. But for simple demo:

            if (h3) document.getElementById('edit_title').value = h3.textContent.trim();
            if (p) document.getElementById('edit_description').value = p.textContent.trim();
            if (id) document.getElementById('edit_course_id').value = id;

            document.getElementById('editCourseModal').classList.add('open');
            return;
        }

        // Click Delete
        const deleteBtn = e.target.closest('.action-btn.delete');
        if (deleteBtn) {
            const card = deleteBtn.closest('.card');
            cardToDelete = card;

            const h3 = card.querySelector('h3');
            const title = h3 ? h3.textContent.trim() : 'Khóa học';
            const id = card.getAttribute('data-id');

            document.getElementById('delete_course_title').textContent = title;
            document.getElementById('deleteCourseModal').classList.add('open');
            return;
        }

        // Click Outside Modal
        if (e.target.classList.contains('modal-overlay')) {
            e.target.classList.remove('open');
        }
    });
}

// ==========================================
// PUBLISH COURSE (draft -> published)
// ==========================================
window.publishCourse = async function (courseId) {
    if (!confirm('Bạn có chắc chắn muốn xuất bản khóa học này?\n\nSau khi xuất bản, học viên sẽ có thể xem và đăng ký khóa học.')) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_BASE_URL}/courses/${courseId}/publish`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await res.json();

        if (res.ok) {
            alert('🎉 ' + data.message);
            window.location.reload(); // Reload to update UI
        } else {
            alert('Lỗi: ' + (data.message || 'Không thể xuất bản khóa học'));
        }
    } catch (err) {
        console.error(err);
        alert('Lỗi kết nối server');
    }
};
