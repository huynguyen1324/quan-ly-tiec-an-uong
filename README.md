# Quản lý mâm tiệc

## Chạy local

```powershell
npm start
```

Mở `http://localhost:3000`.

SQLite được lưu tại `database/app.db`.

## Cấu trúc code

- `database/`: schema SQLite, khởi tạo kết nối và repository truy vấn dữ liệu.
- `backend/`: HTTP server, API routes, nghiệp vụ profile và tích hợp AI.
- `frontend/`: HTML/CSS/JS giao diện trình duyệt.
- `test/`: kiểm thử logic.

`npm start` khởi chạy `backend/server.js`; file dữ liệu SQLite nằm cạnh code khởi tạo trong `database/app.db`.

## AI nhận diện món

Sao chép `.env.example` thành `.env`, sau đó điền `OPENAI_API_KEY`. Có thể đổi `OPENAI_BASE_URL` và `OPENAI_MODEL`. Nếu không cấu hình AI, vẫn nhập món thủ công.
