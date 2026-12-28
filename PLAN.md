# PLAN - Quản lý mâm tiệc

## Mục tiêu

Xây dựng web local đơn giản để quản lý trạng thái món ăn từng bàn trong tiệc. Phục vụ desktop và smartphone, lưu dữ liệu bằng SQLite qua backend Node.js.

## Quy tắc nghiệp vụ đã chốt

- Mỗi profile đại diện cho một nơi tổ chức và lưu tên, danh sách bàn, map bố trí bàn, danh sách món, các vùng/cửa khác trên map và trạng thái hiện tại của từng bàn.
- Tạo profile theo wizard:
  1. Nhập tên nơi tổ chức.
  2. Nhập số bàn.
  3. Xếp bàn trên map caro mặc định 40 cột × 40 hàng; mỗi bàn mặc định là hình chữ nhật dọc 1 cột × 2 hàng.
  4. Nhập ít nhất 1 tên món; hỗ trợ chụp hoặc import ảnh và gọi AI để gợi ý danh sách món.
- Màn hình chính hiển thị map và khung thông báo ở phía trên.
- Mỗi bàn có 3 trạng thái thủ công:
  - Xám: Ngừng phục vụ.
  - Vàng: Sắp phục vụ.
  - Đỏ: Đang phục vụ.
- Mỗi món trên bàn là một checkbox.
- Có chế độ phục vụ nhiều bàn: chọn một món rồi bấm lần lượt các bàn vừa nhận món đó.
- Khi tất cả món đã được tick, bàn tự động hiển thị màu xanh lá và nhãn "Đã phục vụ xong". Lúc này chỉ có thể bấm nút màu xám để reset về trạng thái ngừng phục vụ.
- Bàn xanh không tham gia cảnh báo thiếu và không chạy timer.
- Timer và trạng thái được lưu persistent. Chuyển sang đỏ bắt đầu hoặc cập nhật một chu kỳ timer mới; chuyển sang xám/vàng reset timer.
- Sau 10 phút ở trạng thái đỏ, cảnh báo nếu số món còn thiếu từ 50% trở lên.
- Sau 20 phút ở trạng thái đỏ, hạ ngưỡng cảnh báo xuống từ 25% trở lên.
- Cảnh báo ghi số phút phục vụ cùng số món còn thiếu trên tổng số món.
- Thêm cảnh báo tổng hợp khi có hơn 5 bàn đỏ cùng thiếu một món; hiển thị tên món và danh sách bàn.

## Map và nhãn

- Khởi tạo bàn theo layout mặc định, cho phép kéo bàn trên lưới caro.
- Map mặc định 40 cột × 40 hàng, có thể mở rộng hoặc thu theo từng 4 ô nếu phần bị cắt không có bàn/vùng/cửa.
- Mỗi bàn mặc định chiếm hai ô vuông dọc; có thể chọn bàn và xoay ngang thành hai ô vuông ngang.
- Không cho xoay bàn nếu kích thước mới vượt khỏi lưới hoặc chồng lên bàn khác.
- Cho phép chuột hoặc chạm bôi đen một hình chữ nhật nhiều ô để tạo vùng, rồi nhập tên.
- Cho phép kéo một đoạn trên lưới để tạo cửa; cửa bám theo vạch caro, có preview hướng/chiều dài và nhãn dễ đọc.
- Cho phép thêm/xóa từng nhóm 4 hàng/cột ở cả bốn mép; khi thêm bên trên/trái, các đối tượng dịch theo để giữ bố cục.
- Vùng và cửa có thể sửa tên/xóa và được lưu trong SQLite.
- Map có thể scale hoặc cuộn để sử dụng tốt trên smartphone.

## Dữ liệu và backend

- Node.js chạy server local và phục vụ frontend.
- SQLite lưu:
  - Profile.
  - Bàn.
  - Vị trí/lưới.
  - Món và trạng thái tick của từng bàn.
  - Trạng thái thủ công và thời điểm bắt đầu trạng thái đỏ.
  - Vùng và cửa.
- REST API cho CRUD profile, CRUD map/bàn/món/vùng/cửa và cập nhật tick/trạng thái.
- Profile có thể sửa tên, số bàn, món và map sau khi tạo.
- Khi sửa món, vẫn có thể chụp/import ảnh thực đơn và dùng AI để gợi ý món như lúc tạo profile.
- Xóa bàn hoặc món sẽ cập nhật lại luồng tick và cảnh báo tương ứng.
- Xóa profile cần xác nhận một lần.
- Không cần tài khoản, cloud hoặc realtime multi-user.

## AI nhận diện món

- AI API dùng giao thức OpenAI-compatible.
- API key được lưu trong biến môi trường server/.env, không expose cho frontend.
- Backend nhận ảnh và trả về danh sách tên món.
- Frontend cho người dùng sửa/xóa/chọn danh sách gợi ý trước khi lưu.
- Luồng chụp/import ảnh và gọi AI được dùng chung khi tạo mới và sửa danh sách món.
- Nếu AI không khả dụng, vẫn cho phép nhập món thủ công.

## Frontend

- Bố cục desktop/tablet/mobile:
  - Danh sách profile ở một màn hình.
  - Wizard tạo profile rõ ràng, từng bước.
  - Map là màn hình chính sau khi chọn profile.
  - Khung thông báo ngắn gọn, đầy đủ và có thứ tự ưu tiên.
  - Modal/panel dùng để xem và sửa một bàn.
- Hiệu ứng và màu sắc rõ ràng trên smartphone.

## Các bước thực hiện

1. Khởi tạo project Node.js, SQLite và cấu trúc module frontend/backend.
2. Xây dựng schema và API CRUD cho profile, bàn, món, map, vùng/cửa.
3. Làm wizard tạo profile và danh sách profile.
4. Làm map caro: bàn, kéo-thả, vùng và cửa.
5. Làm màn hình chính: trạng thái bàn, checkbox món, màu xanh/timer.
6. Làm engine cảnh báo và cập nhật thông báo ngay khi dữ liệu thay đổi.
7. Tích hợp upload ảnh và AI OpenAI-compatible với bước xác nhận kết quả.
8. Làm responsive và kiểm thử desktop/mobile.
9. Bổ sung hướng dẫn chạy local và cấu hình .env.

## Kiểm thử tối thiểu

- Tạo/sửa/xóa profile.
- Tạo bàn đúng hình chữ nhật 2 ô và không trùng vị trí.
- Tạo/sửa/xóa vùng/cửa.
- Tick một món, tick hết món và bỏ một tick.
- Chọn một món rồi ghi nhận lần lượt ở nhiều bàn; kiểm tra không tick nhầm món/bàn.
- Chuyển trạng thái đỏ/xám/vàng và reset timer.
- Các mốc cảnh báo 10 phút và 20 phút.
- Cảnh báo gom món với hơn 5 bàn đỏ.
- Reload app vẫn giữ profile, map, trạng thái và timer.
- Upload ảnh và fallback khi AI/API lỗi.
