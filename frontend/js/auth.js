(function () {
    function getCurrentUser() {
        try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch (e) { return null; }
    }

    function logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        localStorage.removeItem('user_id');
        location.reload();
    }

    function applyHeaderAuth() {
        try {
            const signIn = document.querySelector('.btn-signin');
            const widget = document.getElementById('userWidget');
            const user = getCurrentUser();

            if (widget) {
                if (user) {
                    const name = user.fullName || user.full_name || user.username || user.email || 'Người dùng';

                    widget.innerHTML = '';
                    // Căn chỉnh thẳng hàng với flexbox
                    widget.style.display = 'flex';
                    widget.style.alignItems = 'center';
                    widget.style.gap = '12px';

                    const profileLink = document.createElement('a');
                    profileLink.href = 'profile.html';
                    profileLink.className = 'user-name-link';
                    profileLink.textContent = `Xin chào, ${name}`;
                    profileLink.style.fontWeight = '600';
                    profileLink.style.textDecoration = 'none';
                    profileLink.style.color = 'inherit';
                    profileLink.style.cursor = 'pointer';
                    // Truncate long names with ellipsis
                    profileLink.style.maxWidth = '200px';
                    profileLink.style.overflow = 'hidden';
                    profileLink.style.textOverflow = 'ellipsis';
                    profileLink.style.whiteSpace = 'nowrap';
                    profileLink.style.lineHeight = '1';

                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.id = 'site-logout';
                    btn.textContent = 'Đăng xuất';
                    btn.className = 'btn-logout';
                    btn.style.border = '1px solid #e5e7eb';
                    btn.style.background = '#fff';
                    btn.style.padding = '6px 12px';
                    btn.style.borderRadius = '6px';
                    btn.style.cursor = 'pointer';
                    btn.style.fontSize = '13px';
                    btn.style.fontWeight = '500';
                    btn.style.lineHeight = '1';

                    btn.addEventListener('click', logout);

                    widget.appendChild(profileLink);
                    widget.appendChild(btn);

                    if (signIn) signIn.style.display = 'none';
                } else {
                    widget.innerHTML = '';
                    if (signIn) signIn.style.display = '';
                }
            }
        } catch (e) { console.error('applyHeaderAuth', e); }
    }

    function applyLoggedInUI() {
        try {
            const user = getCurrentUser();
            if (!user) return;

            const right = document.querySelector('.auth-right');
            const form = document.getElementById('signinForm');
            if (form) form.remove();

            const social = document.querySelector('.social-btn');
            if (social) social.remove();

            const greeting = document.createElement('div');
            greeting.className = 'text-center';
            const name = user.firstname || user.full_name || user.username || user.email || 'Người dùng';
            greeting.innerHTML = `\n        <h4 class="fw-bold">Xin chào, ${name}</h4>\n        <p class="text-muted">Bạn đã đăng nhập thành công.</p>\n        <button id="btn-logout" class="btn btn-outline-secondary">Đăng xuất</button>\n      `;

            if (right) right.appendChild(greeting);

            const logoutBtn = document.getElementById('btn-logout');
            if (logoutBtn) logoutBtn.addEventListener('click', logout);
        } catch (e) { console.error('applyLoggedInUI', e); }
    }

    function updateCartBadge() {
        try {
            const cart = JSON.parse(localStorage.getItem('cart') || '[]');
            const count = Array.isArray(cart) ? cart.reduce((s, i) => s + (i.qty || 1), 0) : 0;
            const badge = document.getElementById('cartCount');
            if (badge) {
                badge.textContent = count;
                badge.style.display = count > 0 ? 'grid' : 'none';
            }
        } catch (e) { console.error('updateCartBadge', e); }
    }

    document.addEventListener('DOMContentLoaded', () => {
        applyHeaderAuth();
        updateCartBadge();
    });

    // Listen for storage changes (sync tabs)
    window.addEventListener('storage', (e) => {
        if (e.key === 'cart') updateCartBadge();
    });

    window.Auth = { getCurrentUser, applyHeaderAuth, applyLoggedInUI, logout, updateCartBadge };
    window.updateCartBadge = updateCartBadge; // Expose globally for other scripts
})();
