/**
 * Instructors Page - Search, Filter, Sort Logic
 */

(async function () {
    const grid = document.getElementById('lecturerGrid');
    const searchInput = document.getElementById('searchInput');
    const specialtyFilter = document.getElementById('specialtyFilter');
    const sortSelect = document.getElementById('sortSelect');

    let allTeachers = [];
    let filteredTeachers = [];
    let allCategories = []; // Store categories

    // Load categories first
    try {
        const catRes = await fetch('/api/categories');
        if (catRes.ok) {
            allCategories = await catRes.json();
        }
    } catch (e) {
        console.log('Could not load categories:', e);
    }

    // Load teachers data
    try {
        const res = await fetch('/api/users/teachers');
        if (!res.ok) throw new Error('Không thể tải danh sách giảng viên');
        allTeachers = await res.json();

        // Process data
        allTeachers = allTeachers.map(t => {
            // Parse courses
            const titles = t.course_titles ? t.course_titles.split('|||') : [];
            const ids = t.course_ids ? t.course_ids.split('|||') : [];
            t.courses = titles.map((title, index) => ({ id: ids[index], title }));

            // Parse category_ids (from API) - ensure string type
            t.categoryIdsArray = t.category_ids
                ? String(t.category_ids).split('|||').map(id => String(id).trim())
                : [];

            // Map category_ids to category names for display (tags)
            t.categoryNames = t.categoryIdsArray.map(catId => {
                const cat = allCategories.find(c => String(c.id) == catId);
                return cat ? cat.name : null;
            }).filter(Boolean);

            return t;
        });

        // Debug log
        console.log('Categories loaded:', allCategories);
        console.log('Teachers with category_ids:', allTeachers.map(t => ({ name: t.full_name, category_ids: t.category_ids, categoryIdsArray: t.categoryIdsArray })));

        // Populate specialty filter with categories
        populateSpecialtyFilter();

        // Update stats
        updateStats(allTeachers);

        // Initial render
        filteredTeachers = [...allTeachers];
        renderTeachers(filteredTeachers);

        // Setup event listeners
        searchInput.addEventListener('input', handleFilters);
        specialtyFilter.addEventListener('change', handleFilters);
        sortSelect.addEventListener('change', handleFilters);

    } catch (e) {
        console.error(e);
        grid.innerHTML = '<p class="muted" style="color:red">Lỗi khi tải dữ liệu.</p>';
    }

    // Populate specialty dropdown with CATEGORIES
    function populateSpecialtyFilter() {
        // Use real categories from API
        allCategories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.id; // Use category ID
            option.textContent = cat.name;
            specialtyFilter.appendChild(option);
        });
    }

    // Update stats summary
    function updateStats(teachers) {
        const totalTeachers = teachers.length;
        const totalCourses = teachers.reduce((sum, t) => sum + parseInt(t.total_courses || 0), 0);

        document.getElementById('totalTeachers').textContent = totalTeachers;
        document.getElementById('totalCourses').textContent = totalCourses;

        // Rating stat is hidden, check if element exists
        const avgRatingEl = document.getElementById('avgRating');
        if (avgRatingEl) {
            const avgRating = teachers.length > 0
                ? (teachers.reduce((sum, t) => sum + parseFloat(t.rating || 0), 0) / teachers.length).toFixed(1)
                : 0;
            avgRatingEl.textContent = avgRating + ' ⭐';
        }
    }

    // Handle filters
    function handleFilters() {
        const searchTerm = searchInput.value.toLowerCase().trim();
        const selectedSpecialty = specialtyFilter.value;
        const sortMethod = sortSelect.value;

        // Debug
        console.log('Filter selected:', selectedSpecialty, 'Type:', typeof selectedSpecialty);

        // Filter
        filteredTeachers = allTeachers.filter(t => {
            // Search filter
            const matchesSearch = !searchTerm || t.full_name.toLowerCase().includes(searchTerm);

            // Category filter (by category ID) - ensure string comparison
            const matchesSpecialty = !selectedSpecialty || t.categoryIdsArray.includes(String(selectedSpecialty));

            // Debug each teacher
            if (selectedSpecialty) {
                console.log(`Teacher: ${t.full_name}, categoryIdsArray:`, t.categoryIdsArray, 'matches:', matchesSpecialty);
            }

            return matchesSearch && matchesSpecialty;
        });

        // Sort
        if (sortMethod === 'name') {
            filteredTeachers.sort((a, b) => a.full_name.localeCompare(b.full_name, 'vi'));
        } else if (sortMethod === 'rating') {
            filteredTeachers.sort((a, b) => parseFloat(b.rating) - parseFloat(a.rating));
        } else if (sortMethod === 'courses') {
            filteredTeachers.sort((a, b) => parseInt(b.total_courses) - parseInt(a.total_courses));
        }

        renderTeachers(filteredTeachers);
    }

    // Render teachers cards
    function renderTeachers(teachers) {
        if (teachers.length === 0) {
            grid.innerHTML = `
                <div class="no-results" style="grid-column: 1 / -1;">
                    <i class="fi fi-rr-search"></i>
                    <p style="font-size: 1.1rem; font-weight: 600;">Không tìm thấy giảng viên</p>
                    <p style="color: #9ca3af;">Hãy thử tìm kiếm với từ khóa khác</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = teachers.map(t => {
            const avatarUrl = t.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(t.full_name) + '&background=random';

            // Generate star rating
            const rating = parseFloat(t.rating || 0);
            const fullStars = Math.floor(rating);
            const hasHalfStar = rating % 1 >= 0.5;
            let starsHtml = '';
            for (let i = 0; i < 5; i++) {
                if (i < fullStars) {
                    starsHtml += '<span class="star">★</span>';
                } else if (i === fullStars && hasHalfStar) {
                    starsHtml += '<span class="star">★</span>';
                } else {
                    starsHtml += '<span class="star" style="color:#d1d5db">★</span>';
                }
            }

            // Generate tags (category names)
            const tagsHtml = t.categoryNames.length > 0
                ? t.categoryNames.map(name => `<span class="tag">${name}</span>`).join('')
                : '<span class="tag" style="background:#f3f4f6; color:#6b7280;">Chưa có danh mục</span>';

            // Generate courses list
            let coursesHtml = '<p class="empty-courses">Chưa có khóa học nào</p>';
            if (t.courses && t.courses.length > 0) {
                coursesHtml = `
                    <ul class="course-list">
                        ${t.courses.map(c => `
                            <li><a href="course-detail.html?id=${c.id}">📚 ${c.title}</a></li>
                        `).join('')}
                    </ul>
                `;
            }

            return `
                <div class="lecturer-card">
                    <div class="lecturer-header">
                        <img src="${avatarUrl}" alt="${t.full_name}" class="lecturer-avatar">
                        <h3 class="lecturer-name">${t.full_name}</h3>
                        
                        <div class="tags">
                            ${tagsHtml}
                        </div>
                        
                        <p class="lecturer-bio">${t.bio || 'Giảng viên tại Learnify'}</p>
                    </div>
                    
                    <div class="lecturer-stats">
                        <div class="stat">
                            <div class="stat-value">${t.total_courses || 0}</div>
                            <div class="stat-title">Khóa học</div>
                        </div>
                        <div class="stat">
                            <div class="stat-value">${t.total_students || 0}</div>
                            <div class="stat-title">Học viên</div>
                        </div>
                    </div>
                    
                    <div class="lecturer-courses">
                        <h4>📚 Khóa học phụ trách</h4>
                        ${coursesHtml}
                    </div>
                </div>
            `;
        }).join('');
    }
})();
