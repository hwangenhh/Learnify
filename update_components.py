"""
Script thay thế header/footer bằng placeholder ở tất cả các trang HTML.
Chạy: python update_components.py
"""

import os
import re

FRONTEND_DIR = r"d:\DO_AN_TOT_NGHIEP\Learntify\frontend"

# Các file cần xử lý
HTML_FILES = [
    "about.html",
    "blog.html",
    "checkout.html",
    "contact.html",
    "course-detail.html",
    "courses.html",
    "forgot-password.html",
    "instructors.html",
    "signin.html",
    "signup.html",
    "teacher-qa.html",
]

# Files đặc biệt không cần thay footer (dashboard pages có layout riêng)
SKIP_FOOTER = ["dashboard.html", "teacher-dashboard.html", "auth.html"]
SKIP_ALL = ["index.html"]  # index.html giữ nguyên làm mẫu

# Header placeholder
HEADER_PLACEHOLDER = '<div id="header-placeholder"></div>'

# Footer placeholder  
FOOTER_PLACEHOLDER = '<div id="footer-placeholder"></div>'

# Script include
COMPONENT_SCRIPT = '<script src="js/components.js"></script>'

def update_file(filepath):
    """Cập nhật một file HTML"""
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        original = content
        filename = os.path.basename(filepath)
        
        # Thay thế header: tìm <header...>...</header> và thay bằng placeholder
        # Pattern cho header với navbar class
        header_pattern = r'<header[^>]*class="[^"]*navbar[^"]*"[^>]*>.*?</header>'
        if re.search(header_pattern, content, re.DOTALL | re.IGNORECASE):
            content = re.sub(header_pattern, HEADER_PLACEHOLDER, content, flags=re.DOTALL | re.IGNORECASE)
            print(f"  [+] Replaced header in {filename}")
        
        # Pattern cho header don gian
        header_pattern2 = r'<header[^>]*>.*?</header>'
        if HEADER_PLACEHOLDER not in content and re.search(header_pattern2, content, re.DOTALL | re.IGNORECASE):
            content = re.sub(header_pattern2, HEADER_PLACEHOLDER, content, flags=re.DOTALL | re.IGNORECASE)
            print(f"  [+] Replaced header (alt) in {filename}")
        
        # Thay the footer: tim <footer...>...</footer>
        if filename not in SKIP_FOOTER:
            footer_pattern = r'<footer[^>]*>.*?</footer>'
            if re.search(footer_pattern, content, re.DOTALL | re.IGNORECASE):
                content = re.sub(footer_pattern, FOOTER_PLACEHOLDER, content, flags=re.DOTALL | re.IGNORECASE)
                print(f"  [+] Replaced footer in {filename}")
        
        # Them components.js script neu chua co
        if 'components.js' not in content:
            # Them truoc </body> hoac sau auth.js
            if 'js/auth.js' in content:
                content = content.replace(
                    '<script src="js/auth.js"></script>',
                    f'{COMPONENT_SCRIPT}\n  <script src="js/auth.js"></script>'
                )
            elif '</body>' in content:
                content = content.replace(
                    '</body>',
                    f'  {COMPONENT_SCRIPT}\n</body>'
                )
            print(f"  [+] Added components.js to {filename}")
        
        # Them flaticon CSS neu chua co (cho icons)
        if 'uicons-regular-rounded' not in content and '<head>' in content:
            flaticon_css = '  <link rel="stylesheet" href="https://cdn-uicons.flaticon.com/uicons-regular-rounded/css/uicons-regular-rounded.css">\n'
            content = content.replace('<head>', '<head>\n' + flaticon_css)
            print(f"  [+] Added Flaticon CSS to {filename}")
        
        # Ghi file neu co thay doi
        if content != original:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(content)
            return True
        return False
    except Exception as e:
        print(f"  [!] Error updating {filepath}: {e}")
        return False

def main():
    print("=" * 50)
    print("Updating HTML files with shared components...")
    print("=" * 50 + "\n")
    
    updated = 0
    for filename in HTML_FILES:
        filepath = os.path.join(FRONTEND_DIR, filename)
        if os.path.exists(filepath):
            print(f"Processing: {filename}")
            if update_file(filepath):
                updated += 1
        else:
            print(f"  ✗ File not found: {filename}")
    
    print("\n" + "=" * 50)
    print(f"Done! Updated {updated} files.")
    print("=" * 50)

if __name__ == "__main__":
    main()
