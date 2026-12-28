Tôi đang muốn tạo 1 web local quản lý các món cho từng mâm trong tiệc ăn uống kiểu theo set (như tiệc cưới, year end party,...)
Tôi hình dung thế này:
- Mở ứng dụng lên sẽ hiện ra list profile các địa chỉ tổ chức, có thể chọn hoặc tạo mới
- Click tạo mới, sẽ hiện ra form điền tên nơi tổ chức
- Click tiếp tục hiện ra ô nhập số bàn
- Click tiếp tục sẽ hiện ra map hình caro để chỉnh sửa lại vị trí các bàn, mỗi bàn có 1 số. Bàn mặc định dọc 1×2 ô và có thể xoay ngang 2×1 ô.
- Click tiếp tục để nhập list các món, chỉ cần 1 trường tên món. Có chức năng chụp / import ảnh rồi dùng AI API để đọc ra các món; khi sửa món sau đó cũng dùng được chức năng này.
- Sau đó sẽ vào giao diện chính là cái map đã dựng. Bấm vào mỗi bàn sẽ hiện ra:
    + Trạng thái: Chọn "Ngừng phục vụ" màu xám, "Sắp phục vụ" màu vàng, "Đang phục vụ" màu đỏ. Quản lý tự tick theo hiện trường
    + List các món theo như đã điền. Mỗi món là 1 check box, khi chạy bàn bê món đó lên bàn, quản lý phải tự tick món đó theo bàn đó vào ứng dụng theo hiện trường.
    + Có chế độ chọn một món rồi bấm lần lượt vào nhiều bàn vừa nhận món đó; mỗi lần bấm ghi nhận món riêng cho bàn tương ứng.
- Mỗi bàn trên map sẽ hiện màu tương ứng với trạng thái bàn
- Ở bên trên giao diện map là 1 khung thông báo, hiện các thông báo kiểu sau:
    + Cảnh báo bàn đỏ nếu thiếu từ 50% số món sau 10 phút; từ 20 phút trở đi, cảnh báo nếu thiếu từ 25%. Thông báo ghi số phút phục vụ và số món còn thiếu/tổng số món.
    + Cảnh báo nếu có món gì mà trên 5 bàn màu đỏ đang thiếu 

Tôi muốn bạn ghi vào PLAN.md. Project này đơn giản thôi bạn đừng overthinking các chức năng.
