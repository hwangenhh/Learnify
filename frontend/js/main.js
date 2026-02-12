// frontend/js/main.js

// =======================
// 🔹 Helpers
// =======================

// Toggle hiển thị mật khẩu (nút 👁️)
function togglePwd(id, btn) {
  const input = document.getElementById(id);
  if (!input) return;
  if (input.type === "password") {
    input.type = "text";
    if (btn) btn.textContent = "🙈";
  } else {
    input.type = "password";
    if (btn) btn.textContent = "👁️";
  }
}

// Alert nho nhỏ trên đầu trang (Bootstrap)
function showAlert(message, type = "danger") {
  const box = document.createElement("div");
  box.className = `alert alert-${type} position-fixed top-0 start-50 translate-middle-x mt-3 shadow`;
  box.style.zIndex = 2000;
  box.textContent = message;
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 2500);
}

// Alias cho thống nhất với code cũ
function notify(msg, type = "danger") {
  showAlert(msg, type);
}

// =======================
// 🔹 Đăng ký (Sign up)
// =======================
async function register(ev) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const data = Object.fromEntries(fd.entries());

  if (!data.fullName && (data.firstName || data.lastName)) {
    data.fullName = `${data.firstName || ""} ${data.lastName || ""}`.trim();
  }

  try {
    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      credentials: "include",
    });

    const json = await res.json();

    if (res.ok) {
      notify(json.message || "Đăng ký tài khoản thành công!", "success");
      // chuyển sang trang đăng nhập
      setTimeout(() => (window.location.href = "/signin"), 700);
    } else {
      notify(
        json.message || (json.errors || []).map((e) => e.msg).join("\n") || "Đăng ký thất bại",
        "danger"
      );
    }
  } catch (e) {
    notify("Lỗi kết nối server!", "danger");
  }
}

// =======================
// 🔹 Đăng nhập (Sign in)
// =======================
async function login(ev) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const data = Object.fromEntries(fd.entries());
  data.remember = fd.get("remember") === "on";

  try {
    const res = await fetch("/api/signin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      credentials: "include",
    });

    const json = await res.json();

    if (res.ok) {
      notify(json.message || "Đăng nhập thành công!", "success");

      // điều hướng theo role
      const role = (json.user?.role || "student").toLowerCase();
      setTimeout(() => {
        if (role === "admin")       window.location.href = "/admin";
        else if (role === "teacher")window.location.href = "/teacher";
        else                        window.location.href = "/dashboard";
      }, 600);
    } else {
      notify(
        json.message || (json.errors || []).map((e) => e.msg).join("\n") || "Đăng nhập thất bại",
        "danger"
      );
    }
  } catch (e) {
    notify("Lỗi kết nối server!", "danger");
  }
}

// =======================
// 🔹 Lấy thông tin user hiện tại
// =======================
async function getCurrentUser() {
  try {
    const res = await fetch("/api/me", { credentials: "include" });
    if (res.ok) {
      const user = await res.json();
      console.log("Current user:", user);
      return user;
    }
    return null;
  } catch (err) {
    console.error("getCurrentUser error:", err);
    return null;
  }
}

// =======================
// 🔹 Đăng xuất
// =======================
async function logout() {
  try {
    await fetch("/api/logout", { method: "POST", credentials: "include" });
    window.location.href = "/signin";
  } catch (err) {
    console.error("Logout error:", err);
  }
}

// =======================
// 🔹 Auto-bind (chỉ bind nếu KHÔNG có inline onsubmit)
// =======================
document.addEventListener("DOMContentLoaded", () => {
  // Ưu tiên form có id
  let signUpForm = document.getElementById("signupForm");
  let signInForm = document.getElementById("signinForm");

  // Nếu không có id và cũng không có inline onsubmit thì mới auto-bind
  if (!signUpForm) {
    const f = document.querySelector("form[action*='signup'], form[data-bind='signup']");
    if (f && !f.getAttribute("onsubmit")) signUpForm = f;
  }
  if (!signInForm) {
    const f = document.querySelector("form[action*='signin'], form[data-bind='signin']");
    if (f && !f.getAttribute("onsubmit")) signInForm = f;
  }

  if (signUpForm) signUpForm.addEventListener("submit", register);
  if (signInForm) signInForm.addEventListener("submit", login);

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) logoutBtn.addEventListener("click", logout);
});

// =======================
// 🔹 Export cho inline handler
// =======================
window.togglePwd = togglePwd;
window.register  = register;
window.login     = login;
window.logout    = logout;
