Cách vận hành luồng này:
- Request đẩy lên AuthController -> Validate bằng RegisterRequest.
- Đóng gói vào RegisterUserDTO rồi ném sang RegisterUserService.
- RegisterUserService dùng UserRepositoryInterface để kiểm tra email và gọi EloquentUserRepository lưu xuống bảng users trong MySQL.
- Trả kết quả bọc qua UserResource và ApiResponse Trait vô cùng sạch sẽ.

Khởi tạo tài khoản quản trị:
- Đặt `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` trong file `.env` của backend.
- Chạy `php artisan migrate` để thêm role `type` cho tài khoản.
- Chạy `php artisan db:seed --class=UserSeeder` để tạo hoặc cập nhật tài khoản admin.
- Tài khoản đăng ký mới luôn được tạo với role `user`; admin có thể quản lý các tài khoản này tại `/users`.
