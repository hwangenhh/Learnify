import os
import re

# List of HTML files to add chatbot (excluding ones that already have it)
files_to_update = [
    'course-detail.html',
    'checkout.html',
    'signin.html',
    'signup.html',
    'forgot-password.html',
    'instructors.html',
    'teacher-qa.html',
    'dashboard.html'
]

chatbot_injection = '''  <link rel="stylesheet" href="css/chatbot.css">
  <script src="js/chatbot.js"></script>
</body>'''

frontend_dir = r'd:\DO_AN_TOT_NGHIEP\Learntify\frontend'

for filename in files_to_update:
    filepath = os.path.join(frontend_dir, filename)
    
    if not os.path.exists(filepath):
        print(f"⚠️ Bỏ qua: {filename} (không tồn tại)")
        continue
    
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Check if chatbot already exists
    if 'chatbot.js' in content or 'chatbot.css' in content:
        print(f"✅ Đã có chatbot: {filename}")
        continue
    
    # Replace </body> with chatbot injection
    if '</body>' in content:
        new_content = content.replace('</body>', chatbot_injection)
        
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        
        print(f"✅ Đã thêm chatbot vào: {filename}")
    else:
        print(f"❌ Không tìm thấy </body> trong: {filename}")

print("\n🎉 Hoàn tất!")
