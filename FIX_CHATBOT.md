# ⚠️ VẤN ĐỀ: API KEY KHÔNG HỢP LỆ

## Lỗi hiện tại:
```
[404 Not Found] models/gemini-1.5-flash is not found for API version v1beta
```

## Nguyên nhân:
API key `AIzaSyDeDK...` không có quyền truy cập Gemini API.

## ✅ GIẢI PHÁP BỔ SUNG:

### Bước 1: KiểmTra kỹ khi tạo API key
1. Truy cập: https://aistudio.google.com/apikey
2. **QUAN TRỌNG**: Khi tạo API key, đảm bảo:
   - Chọn **"Enable Generative Language API"** 
   - Hoặc chọn project đã bật **"Generative Language API"**

### Bước 2: Bật API trong Google Cloud Console (NẾU CHƯA)
1. Truy cập: https://console.cloud.google.com/apis/library/generativelanguage.googleapis.com
2. Chọn project của bạn
3. Click "ENABLE" để bật **Generative Language API**
4. Đợi vài giây để API được kích hoạt

### Bước 3: Tạo lại API key
1. Quay lại: https://aistudio.google.com/apikey
2. Xóa key cũ
3. Tạo key mới
4. Copy key mới (dạng: AIza...)

### Bước 4: Cập nhật .env
```bash
# backend/.env
GEMINI_API_KEY=<KEY_MỚI_VỪA_TẠO>
```

### Bước 5: Test lại
```bash
node test_gemini_key.js
```

## 🎯 GIẢI PHÁP DỰ PHÒNG: Dùng OpenAI thay vì Gemini

Nếu Gemini vẫn không hoạt động, bạn có thể dùng OpenAI:

### 1. Lấy OpenAI key:
- Truy cập: https://platform.openai.com/api-keys
- Tạo key mới
- Copy key

### 2. Cập nhật .env:
```bash
OPENAI_API_KEY=<YOUR_OPENAI_KEY>
```

### 3. Thay đổi chatController.js:
Tôi có thể giúp bạn chuyển sang OpenAI nếu cần!

## 🆘 HỖ TRỢ:
Nếu vẫn lỗi, gửi cho tôi:
1. Screenshot trang tạo API key
2. Email Google Cloud bạn dùng
3. Code lỗi đầy đủ
