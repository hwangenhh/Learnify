const API_BASE = "http://localhost:3000"; // chỉnh URL backend
let currentPage = 1;
let currentCategory = "";
let searchKeyword = "";

// 🚀 Token giả định: bạn cần lấy từ localStorage sau khi login
const token = localStorage.getItem("token"); 

document.addEventListener("DOMContentLoaded", () => {
  loadCategories();
  loadCourses();

  document.getElementById("searchBtn").addEventListener("click", () => {
    searchKeyword = document.getElementById("searchInput").value.trim();
    currentPage = 1;
    loadCourses();
  });

  document.getElementById("categoryFilter").addEventListener("change", (e) => {
    currentCategory = e.target.value;
    currentPage = 1;
    loadCourses();
  });
});

async function loadCategories() {
  const res = await fetch(`${API_BASE}/categories`);
  const cats = await res.json();
  const select = document.getElementById("categoryFilter");
  cats.forEach(c => {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = c.name;
    select.appendChild(opt);
  });
}

async function loadCourses() {
  let url = `${API_BASE}/courses?page=${currentPage}&pageSize=6&status=published`;
  if (currentCategory) url += `&categoryId=${currentCategory}`;
  const res = await fetch(url);
  const data = await res.json();

  const grid = document.getElementById("coursesGrid");
  grid.innerHTML = "";
  data.items.forEach(course => {
    if (searchKeyword && !course.title.toLowerCase().includes(searchKeyword.toLowerCase())) {
      return;
    }

    // Kiểm tra free hay paid
    const isFree = !course.price || course.price === 0;

    const card = document.createElement("div");
    card.className = "col-md-4";
    card.innerHTML = `
      <div class="card h-100 shadow-sm">
        <img src="${course.cover_image || 'assets/img/default-course.jpg'}" class="card-img-top" alt="${course.title}">
        <div class="card-body d-flex flex-column">
          <span class="badge bg-primary">${course.category_name || "General"}</span>
          <h5 class="fw-bold mt-2">${course.title}</h5>
          <p class="flex-grow-1">${course.description || ""}</p>
          <button class="btn btn-outline-primary mt-2 enroll-btn" 
                  data-id="${course.id}" 
                  data-free="${isFree}">${isFree ? "Enroll Now" : `Buy Now - $${course.price}`}</button>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
  document.querySelectorAll(".enroll-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const courseId = btn.getAttribute("data-id");
      const isFree = btn.getAttribute("data-free") === "true";
      enrollCourse(courseId, isFree);
    });
  });

  renderPagination(data.pages);
}

  // gắn event cho tất cả nút Enroll
  document.querySelectorAll(".enroll-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const courseId = btn.getAttribute("data-id");
      enrollCourse(courseId);
    });
  });

  renderPagination(data.pages);


function renderPagination(totalPages) {
  const pag = document.getElementById("pagination");
  pag.innerHTML = "";

  for (let i = 1; i <= totalPages; i++) {
    pag.innerHTML += `
      <li class="page-item ${i === currentPage ? "active" : ""}">
        <a class="page-link" href="#">${i}</a>
      </li>
    `;
  }

  pag.querySelectorAll("a").forEach((a, idx) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      currentPage = idx + 1;
      loadCourses();
    });
  });
}

// ============================
// 🚀 Enroll API call
// ============================
async function enrollCourse(courseId, isFree) {
  if (!token) {
    alert("⚠️ Please login first!");
    return;
  }

  if (isFree) {
    // Gọi API enroll, sau đó chuyển sang trang chi tiết
    try {
      const res = await fetch(`${API_BASE}/enrollments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ courseId: parseInt(courseId) })
      });

      const data = await res.json();

      if (res.ok) {
        // ✅ Chuyển sang trang chi tiết khóa học
        window.location.href = `course-detail.html?id=${courseId}`;
      } else {
        alert("❌ Failed to enroll: " + (data.message || "Unknown error"));
      }
    } catch (err) {
      console.error(err);
      alert("❌ Error enrolling course!");
    }
  } else {
    // Khóa học có phí → điều hướng sang trang thanh toán
    window.location.href = `checkout.html?courseId=${courseId}`;
  }
}
