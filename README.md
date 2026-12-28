# Quản lý mâm tiệc

## Chạy local

```powershell
npm start
```

Mở `http://localhost:3000`. SQLite nằm tại `database/app.db`.

## Cấu trúc code

- `database/`: schema, SQLite connection và repository.
- `backend/`: HTTP API, nghiệp vụ profile và AI.
- `frontend/`: giao diện và tương tác map.
- `test/`: kiểm thử logic.

## AI nhận diện món

Sao chép `.env.example` thành `.env`, sau đó điền `OPENAI_API_KEY`. Có thể đổi `OPENAI_BASE_URL` và `OPENAI_MODEL`. Nếu không cấu hình AI, vẫn nhập món thủ công.

## Thao tác map trên điện thoại

Vuốt vùng map để cuộn. Trong chế độ sửa map, chạm giữ rồi kéo nút dấu chấm trên bàn/vùng/cửa để di chuyển; dùng công cụ “Tạo vùng” hoặc “Tạo cửa” để vẽ đối tượng.
