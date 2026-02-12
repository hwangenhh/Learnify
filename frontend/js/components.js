/**
 * Learnify - Shared Components
 * Header và Footer dùng chung cho tất cả các trang
 */

(function () {
  // Get current page to highlight active menu
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';

  // =================== HEADER COMPONENT ===================
  const headerHTML = `
  <header class="navbar" id="mainHeader">
    <div class="container nav-content">
      <a href="index.html" class="logo">
        <img src="/HINH_ANH/logo.png" alt="Learnify" class="logo-icon">
        <span class="logo-text">Learnify</span>
      </a>

      <ul class="nav-menu">
        <li><a href="courses.html" ${currentPage === 'courses.html' ? 'class="active"' : ''}>Khóa học</a></li>
        <li><a href="instructors.html" ${currentPage === 'instructors.html' ? 'class="active"' : ''}>Giảng viên</a></li>
        <li><a href="blog.html" ${currentPage === 'blog.html' ? 'class="active"' : ''}>Blog</a></li>
        <li><a href="about.html" ${currentPage === 'about.html' ? 'class="active"' : ''}>Giới thiệu</a></li>
        <li><a href="contact.html" ${currentPage === 'contact.html' ? 'class="active"' : ''}>Liên hệ</a></li>
        <li id="studentMyCoursesMenu" style="display: none;">
          <a href="my-courses.html" class="student-menu-link ${currentPage === 'my-courses.html' ? 'active' : ''}">
            <span class="student-menu-icon">📚</span> Khóa học của tôi
          </a>
        </li>
      </ul>

      <!-- Dashboard Dropdown - cho role=teacher/admin -->
      <div class="teacher-dropdown" id="teacherMenu" style="display: none;">
        <button class="teacher-dropdown-btn" id="teacherDropdownBtn">
          <span class="dropdown-icon" id="dropdownRoleIcon">🎓</span>
          <span id="dropdownRoleText">Dashboard</span>
          <span class="dropdown-arrow">▼</span>
        </button>
        <div class="teacher-dropdown-panel" id="teacherDropdownPanel">
          <div class="dropdown-header">
            <span class="header-dot"></span>
            <span id="dropdownHeaderText">Dashboard</span>
          </div>
          <a href="teacher-courses.html" class="dropdown-item">
            <span class="item-icon">📚</span>
            <div class="item-content">
              <div class="item-title">Khóa học của tôi</div>
              <div class="item-desc">Danh sách khóa đã tạo, trạng thái</div>
            </div>
          </a>
          <a href="teacher-dashboard.html" class="dropdown-item">
            <span class="item-icon">📊</span>
            <div class="item-content">
              <div class="item-title">Thống kê bán hàng</div>
              <div class="item-desc">Số lượt mua, doanh thu theo khóa</div>
            </div>
          </a>
          <a href="teacher-dashboard.html" class="dropdown-item">
            <span class="item-icon">🏆</span>
            <div class="item-content">
              <div class="item-title">Top khóa học</div>
              <div class="item-desc">Khóa nào nhiều học viên nhất</div>
            </div>
          </a>
          <a href="teacher-dashboard.html" class="dropdown-item">
            <span class="item-icon">💰</span>
            <div class="item-content">
              <div class="item-title">Doanh thu & Biểu đồ</div>
              <div class="item-desc">Xem biểu đồ thống kê doanh thu</div>
            </div>
          </a>
          <a href="teacher-qa.html" class="dropdown-item">
            <span class="item-icon">💬</span>
            <div class="item-content">
              <div class="item-title">Q&A</div>
              <div class="item-desc">Trả lời câu hỏi học viên</div>
            </div>
          </a>
        </div>
      </div>


      <div class="nav-actions">
        <div class="search-box">
          <i class="fi fi-rr-search" style="color:#6b7280;"></i>
          <input type="text" id="headerSearchInput" placeholder="Tìm kiếm khóa học...">
        </div>
        <a href="checkout.html" class="icon-btn" title="Giỏ hàng">
          <i class="fi fi-rr-shopping-cart"></i>
          <span id="cartCount" class="badge">0</span>
        </a>

        <!-- Notifications -->
        <div class="notification-wrapper" id="notificationWidget" style="display: none;">
          <button class="icon-btn" id="notiBtn" title="Thông báo">
            <i class="fi fi-rr-bell"></i>
            <span id="notiCount" class="badge noti-badge" style="display: none;">0</span>
          </button>
          <div class="noti-dropdown" id="notiDropdown">
            <div class="noti-header">
              <span>Thông báo</span>
              <button id="markAllRead" class="btn-text">Đánh dấu tất cả đã đọc</button>
            </div>
            <div class="noti-list" id="notiList">
              <div class="noti-empty">Đang tải thông báo...</div>
            </div>
          </div>
        </div>
        <a href="signin.html" class="btn-signin" id="signinBtn">Đăng nhập</a>
        <div id="userWidget"></div>
      </div>
    </div>
  </header>
  `;

  // =================== FOOTER COMPONENT ===================
  const footerHTML = `
  <footer class="footer" id="mainFooter">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <span class="logo-text">🎓 Learnify</span>
          <p>Nền tảng học trực tuyến hàng đầu với các khóa học chất lượng cao và đội ngũ giảng viên chuyên nghiệp.</p>
        </div>
        <div>
          <h4>Khóa học</h4>
          <ul>
            <li><a href="courses.html">Lập trình Web</a></li>
            <li><a href="courses.html">Khoa học dữ liệu</a></li>
            <li><a href="courses.html">Marketing số</a></li>
            <li><a href="courses.html">Thiết kế UI/UX</a></li>
          </ul>
        </div>
        <div>
          <h4>Công ty</h4>
          <ul>
            <li><a href="about.html">Về chúng tôi</a></li>
            <li><a href="about.html">Tuyển dụng</a></li>
            <li><a href="blog.html">Tin tức</a></li>
            <li><a href="contact.html">Liên hệ</a></li>
          </ul>
        </div>
        <div>
          <h4>Hỗ trợ</h4>
          <ul>
            <li><a href="contact.html">Trung tâm trợ giúp</a></li>
            <li><a href="contact.html">Điều khoản dịch vụ</a></li>
            <li><a href="contact.html">Chính sách bảo mật</a></li>
            <li><a href="contact.html">Khả năng truy cập</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        © ${new Date().getFullYear()} Learnify. Bảo lưu mọi quyền.
      </div>
    </div>
  </footer>
  `;

  // =================== CSS STYLES ===================
  const componentStyles = `
  <style id="componentStyles">
    /* ========== NAVBAR ========== */
    .navbar {
      background: #fff;
      padding: 0.75rem 0;
      border-bottom: 1px solid #e5e7eb;
      position: sticky;
      top: 0;
      z-index: 100;
    }
    .nav-content {
      display: flex;
      align-items: center;
      gap: 2rem;
      flex-wrap: nowrap;
    }
    .logo {
      display: flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      flex-shrink: 0;
    }
    .logo-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      object-fit: contain;
    }
    .logo-text {
      font-weight: 800;
      font-size: 1.25rem;
      color: #0f172a;
    }
    .nav-menu {
      display: flex;
      list-style: none;
      gap: 1.5rem;
      margin: 0;
      padding: 0;
      align-items: center;
      height: 38px;
    }
    .nav-menu li {
      display: flex;
      align-items: center;
      height: 100%;
    }
    .nav-menu a {
      text-decoration: none;
      color: #0f172a;
      font-weight: 600;
      font-size: 0.95rem;
      transition: color 0.2s;
      white-space: nowrap;
      display: flex;
      align-items: center;
      height: 38px;
    }
    .nav-menu a:hover, .nav-menu a.active {
      color: #2575fc;
    }
    /* Student Menu Link */
    .student-menu-link {
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 0 14px;
      height: 38px;
      background: linear-gradient(135deg, #6a11cb, #2575fc);
      color: #fff !important;
      border-radius: 8px;
      font-weight: 600;
      font-size: 0.9rem;
      transition: all 0.2s;
      text-decoration: none;
    }
    .student-menu-link:hover {
      opacity: 0.9;
      transform: translateY(-1px);
      color: #fff !important;
    }
    .student-menu-link.active {
      box-shadow: 0 4px 12px rgba(106, 17, 203, 0.3);
    }
    .student-menu-icon {
      font-size: 1rem;
    }
    .nav-actions {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-left: auto;
      flex-shrink: 0;
      height: 38px;
    }
    .nav-actions > * {
      flex-shrink: 0;
    }
    /* User name link truncation */
    .user-name-link {
      max-width: 200px;
      display: inline-flex;
      align-items: center;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      height: 38px;
    }
    #userWidget {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
      height: 38px;
    }
    /* Teacher Dropdown Styles */
    .teacher-dropdown {
      position: relative;
      margin-left: 12px;
    }
    .teacher-dropdown-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: linear-gradient(135deg, #1e293b, #334155);
      color: #fff;
      border: none;
      border-radius: 10px;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    .teacher-dropdown-btn:hover {
      background: linear-gradient(135deg, #334155, #475569);
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
    .dropdown-icon {
      font-size: 1.1rem;
    }
    .dropdown-arrow {
      font-size: 0.65rem;
      opacity: 0.7;
      transition: transform 0.2s;
    }
    .teacher-dropdown.open .dropdown-arrow {
      transform: rotate(180deg);
    }
    .teacher-dropdown-panel {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      width: 320px;
      background: #1e293b;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.25);
      display: none;
      overflow: hidden;
      z-index: 1000;
    }
    .teacher-dropdown.open .teacher-dropdown-panel {
      display: block;
    }
    .dropdown-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 16px 20px;
      font-weight: 700;
      font-size: 0.9rem;
      color: #fff;
      border-bottom: 1px solid #334155;
    }
    .header-dot {
      width: 10px;
      height: 10px;
      background: #22c55e;
      border-radius: 50%;
    }
    .dropdown-item {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      padding: 14px 20px;
      text-decoration: none;
      border-bottom: 1px solid #334155;
      transition: background 0.2s;
    }
    .dropdown-item:last-child {
      border-bottom: none;
    }
    .dropdown-item:hover {
      background: #334155;
    }
    .item-icon {
      font-size: 1.3rem;
      margin-top: 2px;
    }
    .item-title {
      font-weight: 600;
      font-size: 0.9rem;
      color: #f1f5f9;
      margin-bottom: 2px;
    }
    .item-desc {
      font-size: 0.8rem;
      color: #94a3b8;
    }
    .search-box {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #fff;
      border: 1px solid #e5e7eb;
      border-radius: 10px;
      padding: 0 14px;
      width: 220px;
      height: 38px;
      box-sizing: border-box;
      margin: 0;
    }
    .search-box:focus-within {
      border-color: #6a11cb;
      box-shadow: 0 0 0 3px rgba(106, 17, 203, 0.1);
    }
    .search-box input {
      border: none;
      background: transparent;
      font-size: 0.9rem;
      width: 100%;
      outline: none;
      margin: 0;
      padding: 0;
      height: 100%;
      line-height: normal;
      color: #0f172a;
    }
    .icon-btn {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: grid;
      place-items: center;
      background: #f8fafc;
      color: #0f172a;
      font-size: 1rem;
      text-decoration: none;
      border: 1px solid #e5e7eb;
      position: relative;
    }
    .icon-btn:hover {
      background: #f1f5f9;
    }
    .badge {
      position: absolute;
      top: -6px;
      right: -6px;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      border-radius: 10px;
      background: linear-gradient(135deg, #6a11cb, #2575fc);
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      display: grid;
      place-items: center;
    }
    .btn-signin {
      background: #0f172a;
      color: #fff;
      padding: 10px 20px;
      border-radius: 10px;
      text-decoration: none;
      font-weight: 600;
      font-size: 0.9rem;
      transition: background 0.2s;
    }
    .btn-signin:hover {
      background: #1e293b;
    }

    /* ========== NOTIFICATIONS ========== */
    .notification-wrapper {
      position: relative;
    }
    .noti-dropdown {
      position: absolute;
      top: calc(100% + 12px);
      right: -100px;
      width: 360px;
      background: #fff;
      border-radius: 16px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.15);
      border: 1px solid #e5e7eb;
      display: none;
      z-index: 1001;
      overflow: hidden;
      animation: dropdownFade 0.2s ease-out;
    }
    @keyframes dropdownFade {
      from { opacity: 0; transform: translateY(-10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .noti-dropdown.show {
      display: block;
    }
    .noti-header {
      padding: 16px 20px;
      border-bottom: 1px solid #f1f5f9;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #f8fafc;
    }
    .noti-header span {
      font-weight: 700;
      font-size: 1rem;
      color: #0f172a;
    }
    .btn-text {
      background: none;
      border: none;
      color: #2575fc;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      padding: 4px 8px;
      border-radius: 6px;
    }
    .btn-text:hover {
      background: #eff6ff;
    }
    .noti-list {
      max-height: 400px;
      overflow-y: auto;
    }
    .noti-item {
      padding: 16px 20px;
      border-bottom: 1px solid #f8fafc;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      gap: 12px;
      text-decoration: none;
      color: inherit;
    }
    .noti-item:last-child {
      border-bottom: none;
    }
    .noti-item:hover {
      background: #f8fafc;
    }
    .noti-item.unread {
      background: #f0f7ff;
    }
    .noti-item.unread:hover {
      background: #e5f1ff;
    }
    .noti-dot {
      width: 10px;
      height: 10px;
      background: #2575fc;
      border-radius: 50%;
      flex-shrink: 0;
      margin-top: 6px;
    }
    .noti-content {
      flex: 1;
    }
    .noti-title {
      font-weight: 700;
      font-size: 0.9rem;
      color: #1e293b;
      margin-bottom: 4px;
    }
    .noti-body {
      font-size: 0.85rem;
      color: #64748b;
      line-height: 1.4;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .noti-time {
      font-size: 0.75rem;
      color: #94a3b8;
      margin-top: 8px;
    }
    .noti-empty {
      padding: 40px 20px;
      text-align: center;
      color: #94a3b8;
      font-size: 0.9rem;
    }
    .noti-badge {
      background: #ef4444; /* Red for notifications */
    }
    
    /* ========== FOOTER ========== */
    .footer {
      background: #0f172a;
      color: #94a3b8;
      padding: 4rem 0 2rem;
      margin-top: 4rem;
    }
    .footer-grid {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr 1fr;
      gap: 3rem;
    }
    .footer-brand .logo-text {
      color: #fff;
      margin-bottom: 1rem;
      display: block;
      font-size: 1.5rem;
    }
    .footer-brand p {
      font-size: 0.9rem;
      line-height: 1.7;
    }
    .footer h4 {
      color: #fff;
      font-size: 1rem;
      font-weight: 700;
      margin-bottom: 1.25rem;
    }
    .footer ul {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .footer ul li {
      margin-bottom: 0.75rem;
    }
    .footer ul a {
      color: #94a3b8;
      text-decoration: none;
      font-size: 0.9rem;
      transition: color 0.2s;
    }
    .footer ul a:hover {
      color: #fff;
    }
    .footer-bottom {
      text-align: center;
      padding-top: 2rem;
      margin-top: 2rem;
      border-top: 1px solid #1e293b;
      font-size: 0.9rem;
    }
    
    /* ========== RESPONSIVE ========== */
    @media (max-width: 1024px) {
      .footer-grid {
        grid-template-columns: 1fr 1fr;
      }
    }
    @media (max-width: 768px) {
      .nav-menu {
        display: none;
      }
      .search-box {
        display: none;
      }
      .footer-grid {
        grid-template-columns: 1fr;
      }
    }
  </style>
  `;

  // =================== INJECT FUNCTION ===================
  function injectComponents() {
    // Inject styles if not exists
    if (!document.getElementById('componentStyles')) {
      document.head.insertAdjacentHTML('beforeend', componentStyles);
    }

    // Inject header
    const headerPlaceholder = document.getElementById('header-placeholder');
    if (headerPlaceholder) {
      headerPlaceholder.outerHTML = headerHTML;
    }

    // Inject footer
    const footerPlaceholder = document.getElementById('footer-placeholder');
    if (footerPlaceholder) {
      footerPlaceholder.outerHTML = footerHTML;
    }

    // Setup search
    const searchInput = document.getElementById('headerSearchInput');
    if (searchInput) {
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const q = e.target.value.trim();
          if (q) window.location.href = 'courses.html?q=' + encodeURIComponent(q);
        }
      });
    }

    // Update cart badge
    updateCartBadge();

    // Check user role and show teacher menu
    checkAndShowTeacherMenu();

    // Setup Notifications
    setupNotifications();
  }

  // =================== NOTIFICATIONS LOGIC ===================
  async function setupNotifications() {
    const userWidget = document.getElementById('userWidget');
    const token = localStorage.getItem('token');

    // Chỉ hiện chuông thông báo nếu đã đăng nhập
    if (!token) return;

    const notiWrapper = document.getElementById('notificationWidget');
    if (notiWrapper) notiWrapper.style.display = 'block';

    const btn = document.getElementById('notiBtn');
    const dropdown = document.getElementById('notiDropdown');
    const list = document.getElementById('notiList');
    const countBadge = document.getElementById('notiCount');

    if (!btn || !dropdown) return;

    // Toggle dropdown
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('show');
      if (dropdown.classList.contains('show')) {
        loadNotifications();
      }
    });

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (!notiWrapper.contains(e.target)) {
        dropdown.classList.remove('show');
      }
    });

    // Mark all as read
    const markAllBtn = document.getElementById('markAllRead');
    if (markAllBtn) {
      markAllBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
          const res = await fetch('/api/notifications/read-all', {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            loadNotifications();
            updateUnreadCount();
          }
        } catch (err) { console.error(err); }
      });
    }

    // Initial count
    updateUnreadCount();

    // Polling every 1 minute
    setInterval(updateUnreadCount, 60000);

    async function updateUnreadCount() {
      try {
        const res = await fetch('/api/notifications/unread-count', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const { count } = await res.json();
          if (count > 0) {
            countBadge.textContent = count > 99 ? '99+' : count;
            countBadge.style.display = 'grid';
          } else {
            countBadge.style.display = 'none';
          }
        }
      } catch (err) { }
    }

    async function loadNotifications() {
      try {
        const res = await fetch('/api/notifications/my', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const notifications = await res.json();
          renderNotifications(notifications);
        }
      } catch (err) {
        list.innerHTML = '<div class="noti-empty">Lỗi khi tải thông báo</div>';
      }
    }

    function renderNotifications(notis) {
      if (notis.length === 0) {
        list.innerHTML = '<div class="noti-empty">Không có thông báo nào</div>';
        return;
      }

      list.innerHTML = notis.map(n => {
        const time = new Date(n.created_at).toLocaleString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          day: '2-digit',
          month: '2-digit'
        });
        const isUnread = n.is_read === 0;

        return `
          <div class="noti-item ${isUnread ? 'unread' : ''}" data-id="${n.id}">
            ${isUnread ? '<div class="noti-dot"></div>' : '<div style="width:10px; flex-shrink:0;"></div>'}
            <div class="noti-content">
              <div class="noti-title">${n.title}</div>
              <div class="noti-body">${n.content}</div>
              <div class="noti-time">${time}</div>
            </div>
          </div>
        `;
      }).join('');

      // Add click events for each item
      list.querySelectorAll('.noti-item').forEach(item => {
        item.addEventListener('click', async () => {
          const id = item.dataset.id;
          if (item.classList.contains('unread')) {
            // Mark as read in background
            fetch(`/api/notifications/${id}/read`, {
              method: 'PUT',
              headers: { 'Authorization': `Bearer ${token}` }
            }).then(() => {
              item.classList.remove('unread');
              const dot = item.querySelector('.noti-dot');
              if (dot) dot.remove();
              updateUnreadCount();
            });
          }
          // Opionally redirect to course detail if courseId exists
          // For now just keep dropdown open or close it
        });
      });
    }
  }

  // Check user role and show/hide menu based on role
  function checkAndShowTeacherMenu() {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const teacherMenu = document.getElementById('teacherMenu');
      const studentMenu = document.getElementById('studentMyCoursesMenu');

      // Show Dashboard Menu for teacher/admin
      if (teacherMenu && user.role && ['teacher', 'admin'].includes(user.role)) {
        teacherMenu.style.display = 'block';

        // Update text based on role
        const roleText = document.getElementById('dropdownRoleText');
        const roleIcon = document.getElementById('dropdownRoleIcon');
        const headerText = document.getElementById('dropdownHeaderText');

        if (user.role === 'admin') {
          if (roleText) roleText.textContent = 'Admin Dashboard';
          if (roleIcon) roleIcon.textContent = '👑';
          if (headerText) headerText.textContent = 'ADMIN Dashboard';
        } else {
          if (roleText) roleText.textContent = 'Teacher Dashboard';
          if (roleIcon) roleIcon.textContent = '🎓';
          if (headerText) headerText.textContent = 'TEACHER Dashboard';
        }

        // Setup dropdown toggle
        const btn = document.getElementById('teacherDropdownBtn');
        const panel = document.getElementById('teacherDropdownPanel');

        if (btn && panel) {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            teacherMenu.classList.toggle('open');
          });

          // Close when clicking outside
          document.addEventListener('click', () => {
            teacherMenu.classList.remove('open');
          });

          // Prevent closing when clicking inside panel
          panel.addEventListener('click', (e) => {
            e.stopPropagation();
          });
        }
      }

      // Show "Khóa học của tôi" for students only
      if (studentMenu && user.role === 'student') {
        studentMenu.style.display = 'block';
      }
    } catch (e) {
      console.error('Error checking user role:', e);
    }
  }

  // Update cart badge count
  function updateCartBadge() {
    try {
      const cart = JSON.parse(localStorage.getItem('cart') || '[]');
      const badge = document.getElementById('cartCount');
      if (badge) {
        badge.textContent = cart.length;
        badge.style.display = cart.length > 0 ? 'grid' : 'none';
      }
    } catch (e) {
      console.error('Error updating cart badge:', e);
    }
  }

  // =================== SEMANTIC SEARCH ===================
  function initSemanticSearch() {
    const searchInput = document.getElementById('headerSearchInput');
    if (!searchInput) return;

    let searchTimeout = null;
    let resultsDropdown = null;

    // Tạo dropdown results
    function createResultsDropdown() {
      if (resultsDropdown) return resultsDropdown;

      resultsDropdown = document.createElement('div');
      resultsDropdown.id = 'searchResultsDropdown';
      resultsDropdown.style.cssText = `
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        background: #fff;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.15);
        max-height: 400px;
        overflow-y: auto;
        z-index: 10000;
        display: none;
        margin-top: 8px;
      `;

      const searchBox = searchInput.closest('.search-box');
      if (searchBox) {
        searchBox.style.position = 'relative';
        searchBox.appendChild(resultsDropdown);
      }

      return resultsDropdown;
    }

    // Hiển thị kết quả
    function showResults(data) {
      const dropdown = createResultsDropdown();

      if (!data.results || data.results.length === 0) {
        dropdown.innerHTML = `
          <div style="padding: 20px; text-align: center; color: #6b7280;">
            <i class="fi fi-rr-search" style="font-size: 24px; margin-bottom: 8px; display: block;"></i>
            Không tìm thấy khóa học phù hợp
          </div>
        `;
        dropdown.style.display = 'block';
        return;
      }

      const typeLabel = data.type === 'semantic'
        ? '<span style="background: linear-gradient(135deg, #6a11cb, #2575fc); color: #fff; padding: 2px 8px; border-radius: 4px; font-size: 11px; margin-left: 8px;">🧠 AI</span>'
        : '<span style="background: #f3f4f6; color: #6b7280; padding: 2px 8px; border-radius: 4px; font-size: 11px; margin-left: 8px;">🔤 Từ khóa</span>';

      let html = `
        <div style="padding: 12px 16px; border-bottom: 1px solid #f3f4f6; display: flex; align-items: center; justify-content: space-between;">
          <span style="font-size: 13px; color: #6b7280;">Tìm thấy ${data.results.length} kết quả</span>
          ${typeLabel}
        </div>
      `;

      data.results.slice(0, 6).forEach(course => {
        const price = (!course.price || course.price == 0)
          ? '<span style="color: #10b981;">Miễn phí</span>'
          : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(course.price);

        const similarity = course.similarity_score
          ? `<span style="background: #dbeafe; color: #1d4ed8; padding: 2px 6px; border-radius: 4px; font-size: 11px;">${course.similarity_score}</span>`
          : '';

        html += `
          <a href="course-detail.html?id=${course.id}" style="display: flex; padding: 12px 16px; border-bottom: 1px solid #f9fafb; text-decoration: none; color: inherit; transition: background 0.2s;" 
             onmouseover="this.style.background='#f9fafb'" onmouseout="this.style.background='transparent'">
            <img src="${course.cover_image || 'https://via.placeholder.com/60x40?text=Course'}" 
                 style="width: 60px; height: 40px; object-fit: cover; border-radius: 6px; margin-right: 12px;">
            <div style="flex: 1; min-width: 0;">
              <div style="font-weight: 600; font-size: 14px; color: #1f2937; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                ${course.title} ${similarity}
              </div>
              <div style="font-size: 12px; color: #6b7280; margin-top: 2px;">
                ${course.teacher_name || 'Giảng viên'} • ${price}
              </div>
            </div>
          </a>
        `;
      });

      if (data.results.length > 6) {
        html += `
          <a href="courses.html?search=${encodeURIComponent(data.query)}" 
             style="display: block; padding: 12px 16px; text-align: center; color: #2575fc; font-weight: 600; text-decoration: none;">
            Xem tất cả ${data.results.length} kết quả →
          </a>
        `;
      }

      dropdown.innerHTML = html;
      dropdown.style.display = 'block';
    }

    // Ẩn kết quả
    function hideResults() {
      if (resultsDropdown) {
        resultsDropdown.style.display = 'none';
      }
    }

    // Tìm kiếm
    async function performSearch(query) {
      if (query.length < 2) {
        hideResults();
        return;
      }

      try {
        // Thử semantic search trước
        const res = await fetch(`/api/search/semantic?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        showResults(data);
      } catch (e) {
        console.error('Search error:', e);
        hideResults();
      }
    }

    // Event listeners
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      const query = e.target.value.trim();

      if (query.length < 2) {
        hideResults();
        return;
      }

      // Debounce 300ms
      searchTimeout = setTimeout(() => performSearch(query), 300);
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const query = searchInput.value.trim();
        if (query.length >= 2) {
          window.location.href = `courses.html?search=${encodeURIComponent(query)}`;
        }
      }
    });

    // Click outside to close
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-box')) {
        hideResults();
      }
    });

    // Focus to show results
    searchInput.addEventListener('focus', () => {
      const query = searchInput.value.trim();
      if (query.length >= 2) {
        performSearch(query);
      }
    });
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      injectComponents();
      setTimeout(initSemanticSearch, 100);
    });
  } else {
    injectComponents();
    setTimeout(initSemanticSearch, 100);
  }

  // Expose for manual use
  window.LearnifyComponents = {
    updateCartBadge: updateCartBadge,
    initSemanticSearch: initSemanticSearch
  };
})();
